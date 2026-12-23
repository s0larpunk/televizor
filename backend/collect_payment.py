import argparse
import getpass
import json
import os
import re
import secrets
import sqlite3
import subprocess
import time
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path


MARKETS = {
    "bsc": (56, "USDT", "0x55d398326f99059ff775485246999027b3197955"),
    "sp-testnet": (78756, "USDSP", "0x" + "0" * 40),
}


def units(amount):
    if not re.fullmatch(r"(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,2})?", amount):
        raise ValueError("Expected a price with at most two decimal places")
    whole, _, fraction = amount.partition(".")
    value = int(whole + fraction.ljust(18, "0"))
    if value <= 0:
        raise ValueError("Expected a positive price")
    return value


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def eligible(user):
    return bool(
        user
        and user.tier in ("free", "trial", "premium_advanced")
        and not user.stripe_subscription_id
        and not user.pending_downgrade_tier
    )


def account_state(user):
    return json.dumps([
        user.tier,
        user.payment_method,
        user.last_processed_payment_id,
        user.expiry_date.isoformat() if user.expiry_date else None,
    ])


def sdk(network, treasury, operation, data):
    bridge = Path(__file__).with_name("collect") / "bridge.mjs"
    result = subprocess.run(
        ["node", str(bridge)],
        input=json.dumps(
            {
                "network": network,
                "treasury": treasury,
                "operation": operation,
                "data": data,
            }
        ),
        text=True,
        capture_output=True,
        check=True,
        timeout=45,
        env={"PATH": os.environ["PATH"]},
    )
    return json.loads(result.stdout)


class CollectPayment:
    def __init__(self, db, users, network, treasury, call=sdk):
        if network not in MARKETS or not treasury:
            raise ValueError("Set a network and treasury")
        self.db = db
        self.users = users
        self.network = network
        self.treasury = treasury
        self.call = call
        db.execute("""CREATE TABLE IF NOT EXISTS invoices (
            ref TEXT PRIMARY KEY, phone TEXT NOT NULL, amount TEXT NOT NULL,
            invoice TEXT, state TEXT NOT NULL
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS collect_grants (
            ref TEXT PRIMARY KEY REFERENCES invoices(ref), account_before TEXT NOT NULL,
            claimed_at TEXT NOT NULL, expected_expiry TEXT, completed_at TEXT
        )""")

    def eligible(self, phone):
        return eligible(self.users.get_user_by_phone(phone))

    def pending_grants(self):
        return [
            {"ref": ref, "claimed_at": claimed, "phase": phase}
            for ref, claimed, phase in self.db.execute("""
                SELECT i.ref, g.claimed_at,
                    CASE WHEN g.ref IS NULL THEN 'legacy'
                         WHEN g.expected_expiry IS NULL THEN 'prepared'
                         ELSE 'dispatched' END
                FROM invoices i LEFT JOIN collect_grants g ON g.ref=i.ref
                WHERE i.state='granting' ORDER BY g.claimed_at, i.ref""")
        ]

    def validate(self, ref, amount, invoice):
        market = invoice["chainId"], invoice["symbol"], invoice["token"].lower()
        if not (
            market == MARKETS[self.network]
            and invoice["network"] == self.network
            and invoice["treasury"].lower() == self.treasury.lower()
            and invoice["channel"] == ref
            and invoice["amount"] == amount
            and invoice["decimals"] == 18
            and invoice["due"] == str(units(amount))
            and re.fullmatch(r"0|[1-9][0-9]{0,77}", invoice["baseline"])
        ):
            raise ValueError("Invoice mismatch")

    def create(self, phone, amount):
        if not self.eligible(phone):
            raise ValueError("Ineligible account")
        units(amount)
        ref = secrets.token_hex(16)
        with self.db:
            inserted = self.db.execute(
                """INSERT INTO invoices SELECT ?, ?, ?, NULL, 'creating'
                   WHERE NOT EXISTS (SELECT 1 FROM invoices WHERE phone=?
                     AND state NOT IN ('granted','expired'))""",
                (ref, phone, amount, phone),
            )
            if not inserted.rowcount:
                existing, state = self.db.execute(
                    """SELECT ref, state FROM invoices WHERE phone=?
                       AND state NOT IN ('granted','expired') LIMIT 1""", (phone,)
                ).fetchone()
                raise ValueError(
                    f"Existing Collect invoice {existing} ({state}). "
                    "Check it before issuing another payment request."
                )
        invoice = self.call(
            self.network,
            self.treasury,
            "createOrder",
            {"channel": ref, "amount": amount},
        )
        self.validate(ref, amount, invoice)
        with self.db:
            self.db.execute(
                "UPDATE invoices SET invoice=?, state='pending' WHERE ref=?",
                (json.dumps(invoice), ref),
            )
        if invoice["expiresAt"] <= time.time() * 1000:
            raise ValueError(f"Invoice {ref} expired. Check it before retrying.")
        return {
            "ref": ref,
            **{
                key: invoice[key]
                for key in (
                    "address",
                    "amount",
                    "symbol",
                    "chainId",
                    "token",
                    "expiresAt",
                )
            },
        }

    def settle(self, ref):
        row = self.db.execute(
            "SELECT phone, amount, invoice, state FROM invoices WHERE ref=?", (ref,)
        ).fetchone()
        if not row:
            raise ValueError("Unknown reference")
        phone, amount, saved, state = row
        if state not in ("pending", "confirming", "granting"):
            return state
        invoice = json.loads(saved)
        self.validate(ref, amount, invoice)
        if state == "granting":
            return self.resume_grant(ref, phone)
        check = self.call(self.network, self.treasury, "checkOrder", invoice)
        status = check["status"]
        late = invoice["expiresAt"] <= time.time() * 1000
        empty = (
            check.get("paymentObserved") is False
            and check.get("received") == invoice["baseline"]
            and check["paid"] is False
        )
        if (
            not late
            and status == "paid"
            and check["paid"] is True
            and check.get("paymentObserved") is True
            and check.get("received") == str(int(invoice["baseline"]) + units(amount))
            and self.network == "bsc"
        ):
            user = self.users.get_user_by_phone(phone)
            target = "granting" if eligible(user) else "review"
        elif late or status == "expired":
            target = "expired" if late and empty and status == "expired" else "review"
        elif status in ("pending", "confirming") and check["paid"] is False:
            target = "pending" if empty and status == "pending" else "confirming"
        else:
            target = "review"
        with self.db:
            if not self.db.in_transaction:
                self.db.execute("BEGIN IMMEDIATE")
            if target == "granting" and self.db.execute(
                "SELECT 1 FROM invoices WHERE phone=? AND ref<>? AND state='granting'",
                (phone, ref),
            ).fetchone():
                target = "review"
            claimed = self.db.execute(
                """UPDATE invoices SET state=CASE
                       WHEN state='confirming' AND ?='expired' THEN 'review'
                       WHEN state='confirming' AND ?='pending' THEN 'confirming'
                       ELSE ? END
                   WHERE ref=? AND state IN ('pending','confirming')""",
                (target, target, target, ref),
            ).rowcount
            if target != "granting":
                return self.db.execute(
                    "SELECT state FROM invoices WHERE ref=?", (ref,)
                ).fetchone()[0]
            if not claimed:
                return "already claimed"
            self.db.execute(
                "INSERT INTO collect_grants(ref, account_before, claimed_at) VALUES(?,?,?)",
                (ref, account_state(user), utc_now().isoformat()),
            )
        return self.resume_grant(ref, phone)

    def resume_grant(self, ref, phone):
        if self.network != "bsc":
            raise ValueError("Test invoices cannot grant access")
        task = self.db.execute(
            "SELECT account_before, expected_expiry FROM collect_grants WHERE ref=?", (ref,)
        ).fetchone()
        payment_id = "collect:" + ref
        user = self.users.get_user_by_phone(phone)
        if task and task[1] is None:
            if (not eligible(user) or account_state(user) != task[0]
                    or user.last_processed_payment_id == payment_id):
                return "granting"
            now = utc_now()
            expected = max(user.expiry_date or now, now) + timedelta(days=30)
            with self.db:
                claimed = self.db.execute(
                    """UPDATE collect_grants SET expected_expiry=?
                       WHERE ref=? AND expected_expiry IS NULL
                         AND EXISTS (SELECT 1 FROM invoices
                                     WHERE ref=? AND phone=? AND state='granting')""",
                    (expected.isoformat(), ref, ref, phone),
                ).rowcount
            if not claimed:
                return "already claimed"
            self.users.upgrade_to_premium(
                phone,
                payment_method="collect",
                tier="premium_advanced",
                duration_days=30,
                payment_id=payment_id,
            )
            user = self.users.get_user_by_phone(phone)
        else:
            expected = datetime.fromisoformat(task[1]) if task else utc_now()
        if not (
            user and user.last_processed_payment_id == payment_id
            and user.payment_method == "collect" and user.tier == "premium_advanced"
            and user.expiry_date and user.expiry_date >= expected
        ):
            return "granting"
        with self.db:
            if not self.db.in_transaction:
                self.db.execute("BEGIN IMMEDIATE")
            changed = self.db.execute(
                """UPDATE invoices SET state='granted'
                   WHERE ref=? AND phone=? AND state='granting'""", (ref, phone)
            )
            if changed.rowcount:
                self.db.execute(
                    "UPDATE collect_grants SET completed_at=? WHERE ref=?",
                    (utc_now().isoformat(), ref),
                )
            return self.db.execute(
                "SELECT state FROM invoices WHERE ref=?", (ref,)
            ).fetchone()[0]


def main():
    parser = argparse.ArgumentParser()
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--create", action="store_true")
    action.add_argument("--settle", metavar="REF")
    action.add_argument("--pending-grants", action="store_true")
    args = parser.parse_args()
    from user_manager import UserManager

    os.umask(0o077)
    ledger = Path(os.environ["COLLECT_LEDGER"])
    if not ledger.is_absolute():
        parser.error("Use an absolute path to a persistent ledger")
    with closing(sqlite3.connect(ledger)) as db:
        payments = CollectPayment(
            db,
            UserManager(),
            os.environ["COLLECT_NETWORK"],
            os.environ["COLLECT_TREASURY"],
        )
        if args.create:
            from utils import hash_phone

            phone = getpass.getpass("Account phone or stored account ID: ").replace(" ", "")
            if re.fullmatch(r"\+[0-9]+", phone):
                phone = hash_phone(phone)
            print(
                json.dumps(payments.create(phone, os.environ["COLLECT_ADVANCED_PRICE"]))
            )
        elif args.pending_grants:
            print(json.dumps(payments.pending_grants()))
        else:
            print(payments.settle(args.settle))


if __name__ == "__main__":
    main()
