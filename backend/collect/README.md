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

The price is an example in token units, independent of the Coinbase EUR price. No wallet key is needed. The bridge installs the external [Collect SDK](https://github.com/ZWJKFLC/collect-downloads/releases/download/2026-12-20/stapleport-collect-0.1.0.tgz) (0.1.0, marked UNLICENSED). Review its terms before use or redistribution. The SDK contacts Collect and the network RPC. Only a random channel and amount are sent for invoice creation along with public payment configuration. The account phone stays out of the bridge.

## Operator steps

1. Confirm the customer account and enter its phone at the hidden prompt. Use existing free, trial or Advanced accounts only. Basic upgrades, scheduled downgrades and accounts with a Stripe subscription ID are excluded. Avoid simultaneous purchases or plan edits for the same account.
2. Keep the returned ref locally. Show the customer the exact amount, address, token, symbol, chain ID and expiry (Unix milliseconds). Test with USDSP on chain 78756 first. Test payments always require review and never grant access.
3. Run `python collect_payment.py --settle REF` using the saved ref. Check promptly, before expiry. Retry a pending check on the same invoice. Never ask for a second payment on a timeout. Review expired, late, partial or excess transfers manually. There is no background polling or automatic refund.
4. For real BSC USDT (chain 56) explicitly set `COLLECT_NETWORK=bsc`, a separate ledger path, receiving address and USDT price. Only a verified paid result can grant access. Keep the network and treasury stable for outstanding invoices.

Use one persistent private local ledger per deployment. It stores phone numbers and invoices. Protect its directory, backups and backend logs. Each invoice is claimed before calling UserManager. The ledger and application database have separate commits. If interrupted in `granting`, inspect account expiry, payment ID (`collect:` plus the ref) and audit records before manual recovery. Do not reset or replay a claim blindly. An interrupted creation may leave a `creating` record with no invoice shown. Reconcile it before issuing another invoice.

Need help with setup or a test payment? Use `/ask` in [Collect support on Discord](https://discord.gg/R2mCNM9GgT). Keep keys, checkout links and customer details private.
