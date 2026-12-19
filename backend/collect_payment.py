import argparse
import getpass
import json
import os
import re
import secrets
import sqlite3
import subprocess
from contextlib import closing
from pathlib import Path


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
        if network not in ("bsc", "sp-testnet") or not treasury:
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

    def eligible(self, phone):
        user = self.users.get_user_by_phone(phone)
        return bool(
            user
            and user.tier in ("free", "trial", "premium_advanced")
            and not user.stripe_subscription_id
            and not user.pending_downgrade_tier
        )

    def create(self, phone, amount):
        if not self.eligible(phone):
            raise ValueError("Ineligible account")
        if not re.fullmatch(
            r"(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,2})?", amount
        ) or not int(amount.replace(".", "")):
            raise ValueError(
                "Expected a positive price with at most two decimal places"
            )
        ref = secrets.token_hex(16)
        with self.db:
            self.db.execute(
                "INSERT INTO invoices VALUES (?, ?, ?, NULL, 'creating')",
                (ref, phone, amount),
            )
        invoice = self.call(
            self.network,
            self.treasury,
            "createOrder",
            {"channel": ref, "amount": amount},
        )
        if (invoice["channel"], invoice["amount"], invoice["network"]) != (
            ref,
            amount,
            self.network,
        ):
            raise ValueError("Unexpected invoice")
        with self.db:
            self.db.execute(
                "UPDATE invoices SET invoice=?, state='pending' WHERE ref=?",
                (json.dumps(invoice), ref),
            )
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
        if state != "pending":
            return state
        invoice = json.loads(saved)
        if (invoice["channel"], invoice["amount"], invoice["network"]) != (
            ref,
            amount,
            self.network,
        ):
            raise ValueError("Invoice mismatch")
        check = self.call(self.network, self.treasury, "checkOrder", invoice)
        if check["status"] != "paid":
            return check["status"]
        if (
            self.network != "bsc"
            or check["paid"] is not True
            or not self.eligible(phone)
        ):
            return "review"
        with self.db:
            claimed = self.db.execute(
                "UPDATE invoices SET state='granting' WHERE ref=? AND state='pending'",
                (ref,),
            ).rowcount
        if not claimed:
            return "already claimed"
        payment_id = "collect:" + ref
        self.users.upgrade_to_premium(
            phone,
            payment_method="collect",
            tier="premium_advanced",
            duration_days=30,
            payment_id=payment_id,
        )
        user = self.users.get_user_by_phone(phone)
        if not user or user.last_processed_payment_id != payment_id:
            return "granting"
        with self.db:
            self.db.execute("UPDATE invoices SET state='granted' WHERE ref=?", (ref,))
        return "granted"


def main():
    parser = argparse.ArgumentParser()
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--create", action="store_true")
    action.add_argument("--settle", metavar="REF")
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
            phone = getpass.getpass("Account phone: ")
            print(
                json.dumps(payments.create(phone, os.environ["COLLECT_ADVANCED_PRICE"]))
            )
        else:
            print(payments.settle(args.settle))


if __name__ == "__main__":
    main()
