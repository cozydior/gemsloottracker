# Gemsloot Ledger

A small money tracker for Gemsloot offers. You log what you spend (a purchase, like a $10 Bingo Pass) and what Gemsloot sends you (a transfer, like $13). The app works out, for every transfer, how much to keep in the bank to cover your card and how much to send to your TFSA.

## How the split works

Entries are processed in date order (purchases before transfers on the same day), carrying an "owed" balance:

- Purchase: `owed += amount`
- Transfer: `keep = min(transfer, owed)`, `toTFSA = transfer - keep`, `owed -= keep`

Spend that a transfer does not cover carries over to the next transfer. Totals are always recalculated from the raw entries, so editing or deleting an entry fixes everything after it. Amounts are stored as integer cents.

## Run locally

```bash
npm install
npm run dev      # http://127.0.0.1:4817
npm test         # allocation logic tests
```

With no environment variables set, data is saved in this browser's local storage.

## Use it on your laptop and PC (sync)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/20260101000000_create_entries.sql` in the SQL editor. It creates the `entries` table with row-level security, so each account only sees its own rows.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key (Project Settings > API).
4. Start the app, create your account on the sign-in screen, then in Supabase go to Authentication > Providers > Email and turn off "Allow new users to sign up" so nobody else can register.
5. If you already entered data in local mode, a banner offers to move it into your account.

## Deploy so any device can open it

Import this repo into [Vercel](https://vercel.com), add the same two `NEXT_PUBLIC_SUPABASE_*` variables, and deploy. Then add the Vercel URL under Supabase Authentication > URL Configuration.

## Backup

The download button exports a CSV with every split. The upload button imports a JSON list of entries (`type`, `amountCents`, `date`, `note`).
