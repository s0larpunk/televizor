import sqlite3
import unittest
from types import SimpleNamespace
from unittest.mock import Mock

from collect_payment import CollectPayment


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
        self.result = {"status": "paid", "paid": True}
        self.pay = CollectPayment(self.db, self.users, "bsc", "treasury", self.call)

    def grant(self, phone, **kwargs):
        self.user.last_processed_payment_id = kwargs["payment_id"]

    def call(self, network, treasury, operation, data):
        self.assertNotIn("private-phone", str(data))
        if operation == "createOrder":
            return dict(
                data,
                network=network,
                address="destination",
                chainId=56,
                symbol="USDT",
                token="contract",
                expiresAt=42,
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
        ref = self.create()
        for status in ("pending", "expired", "review", "paid"):
            self.result = {"status": status, "paid": False}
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
