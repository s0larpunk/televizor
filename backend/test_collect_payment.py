import json
import sqlite3
import subprocess
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from urllib.parse import quote

from collect_payment import CollectPayment, MARKETS, units


class Payments(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.users = Mock()
        self.user = SimpleNamespace(
            tier="free", stripe_subscription_id=None, pending_downgrade_tier=None
        )
        self.users.get_user_by_phone.return_value = self.user
        self.users.upgrade_to_premium.side_effect = self.grant
        self.result = dict(status="paid", paid=True, paymentObserved=True,
                           received=str(7 + units("3.10")))
        self.empty = dict(status="pending", paid=False, paymentObserved=False, received="7")
        self.treasury = "0x" + "1" * 40
        self.pay = CollectPayment(self.db, self.users, "bsc", self.treasury, self.call)

    def grant(self, phone, **kwargs):
        self.user.last_processed_payment_id = kwargs["payment_id"]

    def call(self, network, treasury, operation, data):
        self.assertNotIn("private-phone", str(data))
        if operation == "createOrder":
            chain, symbol, token = MARKETS[network]
            return dict(
                data,
                treasury=treasury,
                network=network,
                address="destination",
                chainId=chain,
                symbol=symbol,
                token=token,
                baseline="7",
                decimals=18,
                due=str(units(data["amount"])),
                expiresAt=4102444800000,
            )
        self.assertEqual(operation, "checkOrder")
        return self.result

    def create(self):
        return self.pay.create("private-phone", "3.10")["ref"]

    def test_grants_once_even_after_another_payment(self):
        ref = self.create()
        self.assertEqual(self.pay.settle(ref), "granted")
        self.user.last_processed_payment_id = "other"
        self.assertEqual(self.pay.settle(ref), "granted")
        self.users.upgrade_to_premium.assert_called_once_with(
            "private-phone",
            payment_method="collect",
            tier="premium_advanced",
            duration_days=30,
            payment_id="collect:" + ref,
        )

    def test_no_grant_on_unconfirmed_receipts(self):
        for status in ("pending", "expired", "review", "paid"):
            ref = self.pay.create("account-" + status, "3.10")["ref"]
            self.result = dict(self.empty, status=status)
            self.assertNotEqual(self.pay.settle(ref), "granted")
        self.users.upgrade_to_premium.assert_not_called()

    def test_testnet(self):
        self.pay.network = "sp-testnet"
        self.assertEqual(self.pay.settle(self.create()), "review")
        self.users.upgrade_to_premium.assert_not_called()

    def test_revalidate_before_grant(self):
        ref = self.create()
        self.user.stripe_subscription_id = "active"
        self.assertEqual(self.pay.settle(ref), "review")
        self.users.upgrade_to_premium.assert_not_called()

    def test_no_automatic_retry_after_ambiguous_commit(self):
        ref = self.create()
        self.users.upgrade_to_premium.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            self.pay.settle(ref)
        self.assertEqual(self.pay.settle(ref), "granting")
        self.users.upgrade_to_premium.assert_called_once()

    def test_reject_wrong_terms(self):
        ref = self.create()
        self.db.execute("UPDATE invoices SET amount='1'")
        with self.assertRaises(ValueError):
            self.pay.settle(ref)
        self.users.upgrade_to_premium.assert_not_called()

    def test_invalid_price(self):
        for price in ("", "0", "-1", "1.234", "NaN", "0.00", "1e2"):
            with self.assertRaises(ValueError):
                self.pay.create("private-phone", price)

    def test_no_basic_upgrade(self):
        self.user.tier = "premium_basic"
        with self.assertRaises(ValueError):
            self.create()

    def test_overlapping_checks(self):
        ref = self.create()

        def competing(*args):
            self.pay.call = self.call
            self.assertEqual(self.pay.settle(ref), "granted")
            return self.result

        self.pay.call = competing
        self.assertEqual(self.pay.settle(ref), "already claimed")
        self.users.upgrade_to_premium.assert_called_once()

    def test_pending_and_partial_block_second_invoice_until_exact_settlement(self):
        ref = self.create()
        with self.assertRaisesRegex(ValueError, ref):
            self.pay.create("private-phone", "4.10")
        paid = self.result
        self.result = dict(self.empty, received="8")
        self.assertEqual(self.pay.settle(ref), "confirming")
        self.result = self.empty
        restarted = CollectPayment(self.db, self.users, "bsc", self.treasury, self.call)
        self.assertEqual(restarted.settle(ref), "confirming")
        with self.assertRaisesRegex(ValueError, ref):
            restarted.create("private-phone", "3.10")
        self.users.upgrade_to_premium.assert_not_called()
        self.result = paid
        self.assertEqual(restarted.settle(ref), "granted")
        self.assertNotEqual(self.create(), ref)
        self.users.upgrade_to_premium.assert_called_once()

    def test_competing_creation_and_ambiguous_failure(self):
        def issuing(*args):
            self.pay.call = self.call
            with self.assertRaisesRegex(ValueError, "creating"):
                self.create()
            raise TimeoutError

        self.pay.call = issuing
        with self.assertRaises(TimeoutError):
            self.create()
        with self.assertRaisesRegex(ValueError, "creating"):
            self.create()

    def test_concurrent_zero_cannot_reverse_an_observation(self):
        ref = self.create()

        def stale(*args):
            self.pay.call = self.call
            self.result = dict(self.empty, paymentObserved=True)
            self.assertEqual(self.pay.settle(ref), "confirming")
            return self.empty

        self.pay.call = stale
        self.assertEqual(self.pay.settle(ref), "confirming")
        self.result = dict(self.empty, status="expired")
        with patch("collect_payment.time.time", return_value=4102444800):
            self.assertEqual(self.pay.settle(ref), "review")
        with self.assertRaisesRegex(ValueError, "review"):
            self.create()
        self.users.upgrade_to_premium.assert_not_called()

    def test_verified_empty_expiry_allows_replacement(self):
        ref = self.create()
        self.result = dict(self.empty, status="expired")
        with patch("collect_payment.time.time", return_value=4102444800):
            self.assertEqual(self.pay.settle(ref), "expired")
        self.assertNotEqual(self.create(), ref)

    def test_wrong_receipt_or_late_paid_cannot_grant(self):
        paid = self.result
        for offset in (-1, 1):
            self.result = dict(paid, received=str(int(paid["received"]) + offset))
            ref = self.pay.create(str(offset), "3.10")["ref"]
            self.assertEqual(self.pay.settle(ref), "review")
        self.result = paid
        ref = self.create()
        with patch("collect_payment.time.time", return_value=4102444800):
            self.assertEqual(self.pay.settle(ref), "review")
        self.users.upgrade_to_premium.assert_not_called()

    def test_legacy_invoice_checks_treasury_and_network_before_grant(self):
        ref = self.create()
        for network, treasury in [("sp-testnet", self.treasury), ("bsc", "other")]:
            with self.assertRaises(ValueError):
                CollectPayment(self.db, self.users, network, treasury, self.call).settle(ref)
        self.users.upgrade_to_premium.assert_not_called()

    def test_sdk_bridge_preserves_host_observation_on_rpc_failure(self):
        self.pay.network = "sp-testnet"
        ref = self.create()
        bridge = Path(__file__).with_name("collect") / "bridge.mjs"
        mock = """globalThis.fetch = async url => {
          if (!url.includes('api.stapleport.com')) throw new Error('RPC unavailable')
          return Response.json({ success: true, order: { live_received: '8' } })
        }"""

        def offline(network, treasury, operation, data):
            data.update(hub="0xC8E7104416d30Bd58782D373EC59B4D4066fc8f1", id="demo")
            payload = dict(network=network, treasury=treasury, operation=operation, data=data)
            return json.loads(subprocess.check_output(
                ["node", "--import=data:text/javascript," + quote(mock), str(bridge)],
                input=json.dumps(payload), text=True,
            ))

        self.pay.call = offline
        self.assertEqual(self.pay.settle(ref), "confirming")
        with self.assertRaisesRegex(ValueError, "confirming"):
            self.create()
        self.users.upgrade_to_premium.assert_not_called()
