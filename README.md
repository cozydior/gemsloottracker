# Gems Loot Tracker

A money tracker for Gemsloot offers. You log what you spend (a purchase, like a $10 Bingo Pass) and what Gemsloot sends you (a transfer, like $13). For every transfer, the app works out how much to keep in the bank to cover your card and how much to send to your TFSA. Everything is stored in your own Supabase project, so it is the same on every device.

## How the split works

Entries are processed in date order (purchases before transfers on the same day), carrying an "owed" balance:

- Purchase: `owed += amount`
- Transfer: `keep = min(transfer, owed)`, `toTFSA = transfer - keep`, `owed -= keep`

Spending that a transfer does not cover carries over to the next transfer. Totals are always recalculated from the raw entries, so editing or deleting an entry fixes every split after it. Amounts are stored as integer cents.

Each transfer has a "Mark as moved" button so the dashboard can show how much is still waiting to be moved to your TFSA. Purchases and transfers can be tagged with a game, and the "By game" panel shows spent, received and profit per game.

## Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/20260101000000_create_entries.sql`. It creates the `categories` and `entries` tables with row-level security, so each account only sees its own rows.
3. Copy `.env.example` to `.env.local` and fill in the Project URL and publishable key (Project Settings, API Keys). Use the publishable key, never the secret key.
4. Run the app, then create your account on the sign-in screen.
5. In Supabase, go to Authentication, Providers, Email and turn off "Allow new users to sign up" so nobody else can register.

Without the environment variables, the app shows a setup screen instead of the dashboard.

## Run locally

```bash
npm install
npm run dev      # http://127.0.0.1:4817
npm test         # allocation logic tests
```

## Deploy

Import this repo into [Vercel](https://vercel.com), add the same two `NEXT_PUBLIC_SUPABASE_*` variables (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), and deploy. Then add the Vercel URL under Supabase Authentication, URL Configuration.

## Branding

`public/brand/logo.png` is the header and sign-in logo. `app/icon.png` is the favicon. Replace either file to change them.
