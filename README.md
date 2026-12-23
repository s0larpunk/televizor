# Televizor

Open-source Telegram feed aggregator. Combines multiple Telegram channels into a single chronological feed.

**Live:** [televizor.click](https://televizor.click)

## What It Does

You pick source channels, create or pick a destination channel, and Televizor forwards messages in real-time. No algorithms, no message storage, no tracking. Your feed, your rules.

## Features

- **Chronological feed** from any number of Telegram channels
- **Keyword filters** — include or exclude messages matching specific terms
- **Media filters** — control which message types get forwarded (text, images, video, documents)
- **Rate limiting** — cap high-volume channels to N messages per hour/day
- **Multi-language UI** — English, Russian, Farsi (RTL), Portuguese
- **Self-hostable** — run it on your own hardware
- **Referral program** — gift a friend 1 week of Premium, get 1 week free yourself

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐
│   Next.js   │────▶│   FastAPI    │────▶│ PostgreSQL │
│  Frontend   │◀────│   Backend    │◀────│            │
└─────────────┘     └──────┬───────┘     └────────────┘
                           │
                    ┌──────┴───────┐     ┌────────────┐
                    │ Feed Worker  │────▶│   Redis    │
                    │  (Telethon)  │     │            │
                    └──────────────┘     └────────────┘
```

- **Frontend:** Next.js (App Router), Tailwind CSS v4, OKLCH color system
- **Backend:** FastAPI (Python), async
- **Database:** PostgreSQL
- **Cache/Queue:** Redis
- **Telegram:** Telethon (MTProto user client protocol)

### Why Telethon (MTProto) Instead of Bot API

Bot API can only access channels where the bot is an admin. Telethon uses the same protocol as the Telegram app itself, so it can read any channel you're subscribed to. This is the key architectural decision.

### Feed Worker

- Event-driven via `events.NewMessage` (not polling)
- Album debouncing with `grouped_id` (2-second timer)
- `SELECT FOR UPDATE` for race condition prevention
- Atomic SQL increments for referral counts

## Pricing

| Tier | Price | What You Get |
|------|-------|--------------|
| Free | €0 | 1 feed, no filters |
| Premium Basic | €2/mo (₽200 / ⭐150) | Unlimited feeds |
| Premium Advanced | €3/mo (₽300 / ⭐250) | Unlimited feeds + all filters + rate limiting |

Yearly plans available at 20% discount. 3-day free trial, no card required.

**Payment methods:** Stripe, T-Bank, Telegram Stars, Crypto (Coinbase).

Self-hosters can also use the optional [operator checkout for Premium Advanced](backend/collect/README.md) for one-time BSC USDT payments.

## Self-Hosting

Runs on any machine with Docker and Docker Compose v2 (Linux server, macOS, Windows/WSL). Compose starts four containers: PostgreSQL, Redis, the FastAPI backend, and the Next.js frontend.

### 1. Get Telegram API credentials

1. Go to [my.telegram.org](https://my.telegram.org)
2. Log in → "API development tools" → Create application
3. Note your `api_id` and `api_hash`

### 2. Configure

```bash
git clone https://github.com/s0larpunk/televizor.git
cd televizor
cp .env.selfhost.example .env
```

Fill in the four required values in `.env`:

| Variable | How to get it |
|----------|---------------|
| `TELEGRAM_API_ID`, `TELEGRAM_API_HASH` | Step 1 |
| `SESSION_ENCRYPTION_KEY` | `docker run --rm python:3.11-slim sh -c "pip -q install cryptography && python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'"` |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` |

Everything else (bot token, payment providers, admin notifications) is optional and documented in the file.

### 3. Start

```bash
docker compose up -d --build
```

The first build takes a few minutes. Open [http://localhost:3000](http://localhost:3000) and log in with your Telegram account.

```bash
docker compose ps              # all four services should be "healthy"
docker compose logs -f backend # follow backend logs
docker compose down            # stop (data is kept in Docker volumes)
docker compose down -v         # stop and delete all data
```

Updating: `git pull && docker compose up -d --build`.

### Notes

- Only the frontend is published (port 3000, change with `FRONTEND_PORT`). It proxies `/api/*` to the backend over the internal Docker network.
- Running on a public domain: set `FRONTEND_URL=https://your.domain` and put a TLS reverse proxy (Caddy, nginx, Traefik) in front of port 3000. With a non-localhost `FRONTEND_URL` the backend sets `Secure` cookies, so plain HTTP login will not work. `FRONTEND_URL` is baked into the frontend build; rebuild after changing it.
- Data lives in the `postgres-data`, `redis-data` and `backend-sessions` volumes. Back up Postgres with `docker compose exec postgres pg_dump -U televizor televizor > backup.sql`.

## Database Migrations

No Alembic migrations are set up. The app uses `create_all` on startup, which creates new tables but won't add columns to existing ones.

For schema changes on an existing database, run ALTER TABLE statements directly:

```sql
-- Example: columns added for payment idempotency and downgrade scheduling
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_processed_payment_id VARCHAR;
ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_downgrade_tier VARCHAR;
```

## Project Structure

```
televizor/
├── backend/
│   ├── main.py                # FastAPI app + all API routes
│   ├── feed_worker.py         # Background message forwarding (Telethon)
│   ├── feed_manager.py        # Feed CRUD operations
│   ├── user_manager.py        # Subscription/auth/referral logic
│   ├── sql_models.py          # SQLAlchemy models
│   ├── models.py              # Pydantic schemas
│   ├── config.py              # Environment config
│   ├── database.py            # DB engine/session
│   ├── redis_client.py        # Redis connection
│   ├── telegram_client.py     # Telethon client manager
│   ├── stripe_payment.py      # Stripe integration
│   ├── tbank_payment.py       # T-Bank integration
│   ├── telegram_payment.py    # Telegram Stars integration
│   ├── coinbase_payment.py    # Coinbase integration
│   └── requirements.txt
│
└── frontend/
    ├── app/
    │   ├── [lang]/             # i18n dynamic route (en/ru/fa/pt)
    │   │   ├── page.tsx        # Landing page
    │   │   ├── dashboard/      # Feed management
    │   │   ├── subscription/   # Pricing & payment
    │   │   ├── how-to/         # Getting started guide
    │   │   ├── contact/        # Contact page
    │   │   ├── privacy/        # Privacy policy
    │   │   └── terms/          # Terms of service
    │   ├── globals.css         # Design tokens + animations
    │   ├── sitemap.ts          # Dynamic sitemap
    │   └── robots.ts           # Dynamic robots.txt
    ├── components/             # Reusable components
    ├── contexts/               # React contexts (locale, etc.)
    ├── locales/                # Translation files (en/ru/fa/pt)
    ├── lib/                    # API client, utilities
    └── public/
        ├── llms.txt            # AI discoverability
        └── robots.txt          # Static robots fallback
```

## API Endpoints

### Auth
- `POST /api/auth/send-code` — Send verification code
- `POST /api/auth/verify-code` — Verify code + login
- `POST /api/auth/verify-password` — 2FA password
- `GET /api/auth/status` — Check auth status
- `POST /api/auth/logout` — Logout

### Channels
- `GET /api/channels/list` — List your channels
- `POST /api/channels/create` — Create new channel

### Feeds
- `GET /api/feeds/list` — List feeds
- `POST /api/feeds/create` — Create feed
- `PUT /api/feeds/{id}` — Update feed
- `DELETE /api/feeds/{id}` — Delete feed
- `POST /api/feeds/{id}/toggle` — Start/stop feed

### Subscription
- `GET /api/subscription/status` — Current plan
- `POST /api/subscription/activate-trial` — Start 3-day trial
- `POST /api/payment/stripe-checkout` — Stripe checkout session
- `POST /api/payment/tbank-init` — T-Bank payment
- `POST /api/payment/stars-invoice` — Telegram Stars invoice
- `POST /api/payment/coinbase-charge` — Coinbase charge

### Referral
- `GET /api/referral/info` — Referral link + stats

## Privacy

- **Zero message storage** — messages forwarded in real-time, never persisted
- **Session-based auth** — phone authenticates directly with Telegram via MTProto
- **No content analytics** — we don't read, log, or analyze message content
- **Full source audit** — every line is public
- **Self-host option** — run on your own infra if you trust nobody

## Security Notes

- Session files in `backend/sessions/` — never commit these
- `.env` contains secrets — never commit
- Cookies are HTTP-only with SameSite protection
- Redis used for session storage in production

## Contributing

Contributions welcome. Areas where help is needed:

- Additional locale translations (Hindi, Urdu, Arabic)
- Additional filter types
- Test coverage

## License

[GNU General Public License v3.0](LICENSE)
