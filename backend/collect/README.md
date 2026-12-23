# Optional operator checkout for Premium Advanced

For self-hosters who handle occasional subscription requests directly. An operator creates a one-time invoice and checks it before expiry. The existing UserManager applies 30 days of Premium Advanced. This does not add an HTTP endpoint, change the storefront or enable recurring charges.

## Setup

Use the same Python environment, backend working directory and database configuration as the app. Install Node 22+ on the operator host. From `backend/`:

```sh
npm ci --prefix collect --ignore-scripts
python -m unittest test_collect_payment
export COLLECT_NETWORK=sp-testnet
export COLLECT_TREASURY='replace-with-your-public-receiving-address'
export COLLECT_LEDGER="$HOME/televizor-test.db"
export COLLECT_ADVANCED_PRICE=3.50
python collect_payment.py --create
```

The price is an example in token units, independent of the Coinbase EUR price. No wallet key is needed. The bridge installs the external [Collect SDK](https://github.com/ZWJKFLC/collect-downloads/releases/download/2026-12-23/stapleport-collect-0.1.3.tgz) (0.1.3, marked UNLICENSED). Review its terms before use or redistribution. The SDK contacts Collect and the network RPC. Only a random channel and amount are sent for invoice creation along with public payment configuration. The account phone stays out of the bridge.

## Upgrading an existing installation

Pause invoice creation while upgrading all operator hosts. Back up the private ledger and keep its existing path, network and treasury. From `backend/`, run `npm ci --prefix collect --ignore-scripts` to install the locked SDK 0.1.3, then run `python -m unittest test_collect_payment`. The tests use simulated network replies. The tool creates a `collect_grants` table alongside the existing invoices on first use. The application database schema stays unchanged. Do not mix old and new copies of the operator tool on a shared ledger.

Earlier versions did not save partial payment observations and could create several invoices for the same account. Reconcile any outstanding references with the customer and payment records before offering another invoice. A later zero reading cannot establish that a previously reported transfer failed.

## Operator steps

1. Confirm the customer account and enter its phone with the international `+` prefix at the hidden prompt. The tool uses the same account hash as login. Operators who already have the stored account ID can enter it directly. Use existing free, trial or Advanced accounts only. Basic upgrades, scheduled downgrades and accounts with a Stripe subscription ID are excluded. Avoid simultaneous purchases or plan edits for the same account.
2. Keep the returned ref locally. Show the customer the exact amount, address, token, symbol, chain ID and expiry (Unix milliseconds). Test with USDSP on chain 78756 first. Test payments always require review and never grant access.
3. Run `python collect_payment.py --settle REF` using the saved ref. Check promptly, before expiry. Retry checks for `pending`, `confirming` or an error on the same invoice. A receipt seen by either source, including a partial transfer, keeps the invoice on hold even if the other source fails or a later read returns zero. Never request another transfer while checking. There is no background polling or automatic refund.
4. If `--create` reports an existing invoice, use its reference for verification. Only `granted` or a verified empty `expired` invoice allows another purchase. For `review`, reconcile the account and transaction manually. Test payments, late or excess receipts and unresolved partial payments at expiry require review. Do not switch ledgers or clear a pending claim to bypass this check.
5. For real BSC USDT (chain 56) explicitly set `COLLECT_NETWORK=bsc`, a separate ledger path, receiving address and USDT price. Only a verified, exact increase over the saved baseline before expiry can grant access. Keep the network and treasury stable for outstanding invoices.

## Recover an interrupted upgrade

Use one private local ledger per deployment. It contains account identifiers, payment references and expiry dates. Protect its directory, backups and backend logs. The operator ledger and application database commit separately.

Run `python collect_payment.py --pending-grants` after a restart and check the listed references with `python collect_payment.py --settle REF`. The command uses the original verified payment. It does not charge the customer again.

| Phase of a `granting` invoice | What settlement can do |
| --- | --- |
| `prepared` | Payment was verified and the grant was saved before dispatch. One worker may apply the upgrade if the original account details and eligibility still match. |
| `dispatched` | The application may already have received the request. Settlement checks the payment ID, payment method, Advanced tier and expected expiry. It can finish the ledger entry without renewing again. |
| `legacy` | An older version started the upgrade. Settlement checks for the matching payment ID, Collect method and active Advanced membership. It never sends a new upgrade request. |

If the state remains `granting`, pause further purchases on this account. Compare `collect:REF` with the payment ID and check subscription history, expiry and audit records. The app may commit the upgrade before recording the audit entry. A later payment may replace the last payment ID. Neither situation proves that a renewal is missing. Resolve uncertain cases manually without deleting claims or replaying payments. A `creating` invoice also needs manual reconciliation if creation was interrupted.

Need help with setup or a test payment? Use `/ask` in [Collect support on Discord](https://discord.gg/R2mCNM9GgT). Keep keys, checkout links and customer details private.
