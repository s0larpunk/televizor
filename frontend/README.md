# Televizor Frontend

Next.js (App Router) with Tailwind CSS v4, OKLCH color system, and i18n support (EN/RU/FA/PT).

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API URL (e.g. `http://localhost:8000`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL for SEO (e.g. `https://televizor.click`) |

## Structure

```
app/[lang]/          # i18n dynamic route
  page.tsx           # Landing page
  dashboard/         # Feed management
  subscription/      # Pricing & payment
components/          # Shared components
contexts/            # React contexts (locale)
locales/             # Translation JSON files
lib/api.ts           # API client
```

## Adding a Locale

1. Add locale code to `i18n-config.ts`
2. Copy `locales/en.json` → `locales/<code>.json` and translate
3. Run `node sync-locales.js` to verify key parity
