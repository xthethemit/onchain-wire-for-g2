# Demo video — Onchain Wire for G2 (≤ 3 minutes)
Prepared 29 Nov 2026 ~07:45 WIB for the Even Realities submission.
Deadline: 30 Nov 2026 02:59 WIB (29 Nov 23:59 Dubai). Target internal: 29 Nov 20:00 WIB.
Status: SCRIPT READY — footage not yet recorded. This is a shooting script, not a submitted video.

## Format
- Length target: ~2:30 (hard cap 3:00). Narration in English, one voice.
- Footage route A (preferred): reinstall the official simulator
  (`npm install -g @evenrealities/evenhub-cli @evenrealities/evenhub-simulator`),
  run backend + app dev server, drive taps via `scripts/smoke-test.py`,
  screen-record the simulator window. Pairing is already live
  (pairedChats: 1, live test story delivered 29 Nov 00:08 WIB, messageId 8),
  so the send step can be shown for real — do NOT show the stale pairing
  code from screenshot 03 (expired); if the pair screen is shown, issue a
  fresh code and pair live.
- Footage route B (fallback if the simulator cannot be installed in time):
  slideshow of the four verified simulator screenshots in
  `docs/simulator/` (01-digest, 02-story, 03-send-pairing, 04-back-to-digest)
  plus a screen capture of the Telegram delivery on the paired chat,
  assembled with ffmpeg (available on this VM). Same narration, same timings.

## Shot list (narration timed to ~150 wpm)

| # | Time | Visual | Narration (say exactly this) |
|---|------|--------|------------------------------|
| 1 | 0:00–0:20 | Title card: "Onchain Wire for G2 — verified news on smart glasses". Then simulator digest screen (docs/simulator/01-digest.png): "ONCHAIN WIRE / Morning Edition — 28 Nov 2026" + story list. | "Important news breaks all day, but checking your phone is slow and distracting. Onchain Wire for G2 puts a verified news digest on your Even Realities glasses — glanceable, real stories, no mock data." |
| 2 | 0:20–0:50 | Tap first story → story screen (02-story.png): full title, summary, "Source: Reuters, … — 27 Nov 2026". | "One tap opens a story. Every core fact is checked against at least two trusted sources — Reuters, the Financial Times, Bloomberg — and the source line travels with the story." |
| 3 | 0:50–1:25 | Tap send → send screen (03-send-pairing.png) → cut to Telegram: the full story arrives in @onchainwirebot as a normal message (live delivery already proven 29 Nov 00:08 WIB, messageId 8). | "One more tap sends the full story — no truncation — to your Telegram through our bot, where you can read it, search it, and forward it. Pairing is a six-digit code shown on the glasses; the chat stays paired across restarts." |
| 4 | 1:25–1:55 | Back navigation (04-back-to-digest.png) → digest again; quick overlay of bot commands: /start /pair /latest /stop. | "Back on the glasses, you're straight back to the digest. The bot also answers /latest for the current edition, and the backend logs every delivery with its Telegram message ID." |
| 5 | 1:55–2:30 | Closing card: stack — "Vite + TypeScript · Even Hub SDK 0.0.16 · dependency-free Node backend · real feed, 5 editions a day". End card: repo link + "Onchain Wire for G2 — Messaging & News". | "Under the hood: a Vite and TypeScript glasses app inside the firmware's real layout limits, and a dependency-free Node backend serving the digest and the bot. Real news, on your glasses, in your Telegram. Thank you." |

## Checks before recording
- [ ] Backend running (port 8787) + bot verified as @onchainwirebot via getMe.
- [ ] Paired chat still linked (backend/state.json pairedChats: 1); re-pair live if not.
- [ ] Feed shown is the bundled real edition (feed.json, 28 Nov 2026 edition).
- [ ] Final file ≤ 3:00, then host it (DoraHacks takes a YouTube/Vimeo link —
  hosting route still needs imam's decision; the Find Pump YouTube channel
  sits under the abandoned old Google account, so it cannot be the default).

## Still missing for submit (from SUBMISSION-PREP.md)
- Public repo link (REQUIRED): repo is local-only, no git remote;
  `gh` is not logged into any host. Needs imam's call on the login route
  for GitHub @xthethemit.
- Demo video link (REQUIRED): this script; footage + hosting pending.
- DoraHacks form as @xthethemit (account ready, email-code login).
