# Onchain Wire for G2

A glanceable, verified-news reader for the **Even Realities G2** smart
glasses, with a two-way Telegram integration.

**Track:** Messaging & News - Even Realities Hackathon ("Heads Up").
The news comes from **Onchain Wire**, the entrant's own verified-news
pipeline for the X account [@xdropseeker](https://x.com/xdropseeker)
(5 editions a day; major stories only; every core fact checked against at
least two trusted sources). The glasses show the current edition's digest;
one tap opens a story; the next tap sends the **full** story to your
Telegram through the project's bot, **@onchainwirebot**.

No mock data anywhere: the app renders the real current edition, and the
bot delivers real stories with real `message_id`s from the Telegram Bot
API. See [REUSE.md](REUSE.md) for the feed's asset declaration.

## The three screens

1. **Digest** - "ONCHAIN WIRE / Morning Edition - 28 Nov 2026" plus the
   edition's story list. List rows respect the firmware's 63-byte row cap
   (the feed carries a dedicated `rowTitle` per story).
2. **Story** - full title, full summary, and the source line
   ("Source: Reuters, ... - 27 Nov 2026"), kept inside the firmware's
   999-byte text-container cap.
3. **Send to my Telegram** - if no chat is paired yet, the glasses show a
   fresh 6-digit pairing code (valid 10 minutes) to send to the bot as
   `/pair 123456`. Once paired, one tap sends the story; the bot delivers
   the full title and summary (an earlier build truncated these in
   X-teaser style - fixed in this build).

Bot commands: `/start` (pairing instructions), `/pair <code>`, `/latest`
(the current digest), `/stop` (unpair). The backend also exposes
`POST /api/broadcast` to push the digest to every paired chat.

## Layout

```
app/        Vite + TypeScript glasses app (@evenrealities/even_hub_sdk 0.0.16)
backend/    Dependency-free Node backend: digest API, pairing codes,
            Telegram bot poller, story send + digest broadcast
feed/       The bundled real edition (feed.json) + the edition text
scripts/    Simulator smoke + navigation test (official automation API)
docs/       Simulator screenshots from the test run
REUSE.md    Asset declaration for the reused news feed
```

## Setup

Prerequisites: Node.js 20+, the official Even Hub tooling
(`npm install -g @evenrealities/evenhub-cli @evenrealities/evenhub-simulator`),
and - for the Telegram half - the bot token for @onchainwirebot
(BotFather -> /mybots -> @onchainwirebot -> API Token).

```bash
# 1. Backend (digest API + bot) on http://127.0.0.1:8787
cd backend
cp /path/to/token .bot-token   # or: BOT_TOKEN=... npm start
npm start

# 2. Glasses app dev server on http://127.0.0.1:5173
cd ../app
npm install
npm run dev

# 3. Official simulator (restart it after every app edit - hot reload
#    does not swap the glasses page)
evenhub-simulator http://127.0.0.1:5173
```

## Tests

```bash
cd backend && npm test
# 22/22 bot-logic checks: pairing lifecycle (issue, expiry, redeem,
# single-use), command handling, full-text story formatting, digest
# formatting, persistent pairing state, feed integrity.

# Simulator end-to-end (backend + dev server running):
evenhub-simulator http://127.0.0.1:5173 --automation-port 9898 &
python3 scripts/smoke-test.py
# Drives taps through the official automation API and verifies the
# digest renders in the 576x288 frame, taps register as events, the
# story and send screens open, and back-navigation returns to the list.
# Screenshots land in docs/simulator/.
```

## Packaging (optional .ehpk)

```bash
cd app && npm run build
evenhub pack app.json dist
```

## Notes for reviewers

- **Pairing state persists** in `backend/state.json`, so a paired chat
  stays paired across backend restarts.
- **Sending is recorded**: every story/digest delivery is logged with its
  Telegram `message_id` (`GET /api/log`).
- The glasses app talks to the backend at `http://127.0.0.1:8787`
  (declared in `app.json`'s network permission whitelist); point
  `BACKEND` in `app/src/main.ts` elsewhere for a hosted deployment.
