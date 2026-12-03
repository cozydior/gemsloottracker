# Gems Loot Tracker

A money tracker for Gemsloot offers. You log what you spend (a purchase, like a $10 Bingo Pass) and what Gemsloot sends you (a transfer, like $13). For every transfer, the app works out how much to keep in the bank to cover your card and how much to send to your TFSA. Everything is stored in your own Supabase project, so it is the same on every device.

## How the split works

Entries are processed in date order (purchases before transfers on the same day), carrying an "owed" balance:

- Purchase: `owed += amount`
- Transfer: `keep = min(transfer, owed)`, `toTFSA = transfer - keep`, `owed -= keep`

Spending that a transfer does not cover carries over to the next transfer. Totals are always recalculated from the raw entries, so editing or deleting an entry fixes every split after it. Amounts are stored as integer cents.

Each transfer has a "Mark as moved" button so the dashboard can show how much is still waiting to be moved to your TFSA. Purchases (not transfers) can be tagged with a game, and the "Spending by game" panel shows how much you have spent on each one. Each game can have its own logo: upload an image or pick an emote in Manage games. Logos are stored on the game row, so run `supabase/migrations/20260102000000_category_icons.sql` in the Supabase SQL editor once to enable them.

The profit chart plots one point per day (entries on the same day are grouped). It shows the last 30 days by default, with 60, 90, 120, 360 days and all-time as options.

Celebrations: logging a transfer or marking money as moved to your TFSA triggers confetti, a rain of emotes and a banner. They respect the "reduce motion" setting. Emotes come from a hand-picked subset of the [7TV set](https://7tv.app/emote-sets/612bbd809d60d44d5240b3dc) and load from the 7TV CDN. To change the subset, edit the names in `scripts/sync-emotes.mjs`, run `node scripts/sync-emotes.mjs`, and adjust the mood lists in `lib/emotes.ts`.

## Gemsloot balance and cash-outs

The top card, "In your Gemsloot account", is a balance you update by hand (CAD, stored exactly as typed).

"Cash out" starts a pending transfer. The amount can't exceed your balance. The app takes the live SOL/CAD price (CoinGecko, falling back to Coinbase) and an editable network fee (default 0.000000713 SOL) to show roughly what should land. Pending cash-outs don't touch your splits or solid profit. When the money actually lands, click "Confirm final amount" on the row and enter what you really received (this covers the exchange spread). Only then does it become a normal money-in transfer with its keep/TFSA split. Cancelling a pending cash-out puts the amount back on your balance.

The profit chart has two tabs: "Current" (cashed-out profit plus your Gemsloot balance and anything in flight) and "Cashed out" (confirmed transfers only). To enable balances and cash-outs, run `supabase/migrations/20260103000000_gemsloot_balance_and_cashouts.sql` in the Supabase SQL editor once. The app shows a "Copy the SQL" banner until it is applied.

The "Keep this in your bank" card has a "Kept" button. Click it once you have left that money in your bank and the card goes back to zero. It needs `supabase/migrations/20260104000000_kept_flag.sql` (one column) run in the Supabase SQL editor.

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
