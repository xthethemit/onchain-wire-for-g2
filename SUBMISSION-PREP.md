# DoraHacks Submission Prep — Onchain Wire for G2
Prepared 29 Nov 2026 ~00:15 WIB. Status: READY except the items in the
checklist at the bottom. DO NOT treat this file as the submission — it is
the copy-paste package for whoever fills the DoraHacks form.

Hackathon: Heads Up — Even Realities Hackathon (TVM Ventures & Daos Hub)
DoraHacks page: https://dorahacks.io/hackathon/even-realities/detail
Track: **Messaging & News** (also fits the Best Telegram Integration
special prize). Deadline: 29 Nov 23:59 Dubai (GMT+4) = **30 Nov 02:59 WIB**.
Submitter account: DoraHacks **@xthethemit** (email-code login).

## Project name
Onchain Wire for G2

## Short description (ready to paste)
Onchain Wire for G2 is a glanceable, verified-news reader for the Even
Realities G2 smart glasses with a two-way Telegram integration.

Problem: important news breaks all day, but checking a phone is slow,
distracting, and impossible hands-busy. Most "news on glasses" demos also
run on mock data, so nothing about them is trustworthy.

What it does: the glasses show the current edition of Onchain Wire — a
real news pipeline (5 editions a day, major stories only, every core fact
checked against at least two trusted sources such as Reuters, the
Financial Times, and Bloomberg, with source credit carried in the copy).
One tap opens a story; the next tap sends the FULL story — no truncation —
to your Telegram through the project's bot, @onchainwirebot, where it
arrives as a normal message you can read, search, and forward.

How it works: a Vite + TypeScript glasses app (Even Hub SDK 0.0.16)
renders the digest inside the firmware's real constraints (63-byte list
rows, 999-byte text containers). A dependency-free Node backend serves
the digest, issues 6-digit pairing codes shown on the glasses (send
`/pair 123456` to the bot to link a chat), polls the Telegram Bot API,
and delivers stories and digest broadcasts to paired chats, logging every
delivery's Telegram message_id. Bot commands: /start, /pair, /latest,
/stop. No mock data anywhere: the app renders the real current edition
and the bot delivers real stories.

## Assets ready to attach / link
1. Packaged build: `onchain-wire-for-g2.ehpk` (36,937 bytes, SDK 0.0.16) —
   optional attachment, ready.
2. Screenshots: `docs/simulator/01-digest.png`, `02-story.png`,
   `03-send-pairing.png`, `04-back-to-digest.png` — ready.
3. README with setup: repo root `README.md`; asset declaration in
   `REUSE.md` — ready, but see the repo item in the checklist.
4. Live proof: backend running locally, bot verified as @onchainwirebot
   via Telegram getMe (29 Nov ~00:07 WIB); bot logic tests 22/22;
   simulator end-to-end 11/11 (28 Nov, code unchanged since).

## Feature requests for the APIs used (up to 5 — ready to paste)
1. Even Hub SDK: expose the rendered byte size of text containers and
   list rows (or a safe auto-fit helper). We hand-managed the 63-byte row
   cap and 999-byte text cap; a layout-time measurement API would remove
   a whole class of overflow bugs.
2. Even Hub Simulator: make the glasses-frame screenshot endpoint return
   the real framebuffer in headless/Xvfb environments — in our CI-style
   setup it returned a plain green frame, and we had to fall back to X
   screen capture to verify rendering.
3. Even Hub Simulator: hot-swap the app page on rebuild. Hot reload does
   not replace the glasses page, so every edit needs a full simulator
   restart, which slows iteration.
4. Even Hub SDK: a companion handoff channel (deep link / QR) so a
   glasses app can open a chat app on the user's phone at a specific bot
   or conversation. Our /pair 6-digit code flow works, but a one-tap
   handoff would be far better UX for pairing-style flows.
5. Even Hub app manifest: allow the backend endpoint to be set at runtime
   (or via a user setting) instead of only the build-time network
   whitelist, so a packaged app can move from a local backend
   (127.0.0.1) to a hosted one without a repack.

## STILL MISSING before final submit (checklist)
- [ ] **Public repository link (REQUIRED).** The project repo is
      local-only (no git remote). It must be published (e.g. GitHub
      @xthethemit) and the URL pasted into the form. README already
      contains setup instructions; REUSE.md covers the "what existed
      before" declaration.
- [ ] **Demo video ≤ 3 minutes (REQUIRED).** No video file exists in the
      project. Needs: record the flow (simulator digest → story → send
      screen with pairing code → Telegram delivery on the paired chat),
      then host it where the form accepts (DoraHacks typically takes a
      YouTube/Vimeo link). NOTE: the pairing binding was lost in the
      25 Nov restore — re-pair first (backend is running; see operator
      notes) so the Telegram delivery can be shown live.
- [ ] **DoraHacks form itself (browser step).** Sign in as @xthethemit
      (email code), join the hackathon if not already joined, create the
      BUIDL, paste the description above, pick the Messaging & News
      track, add the repo link + video link, upload the .ehpk if the
      form offers a build attachment, paste the feature requests.
      Final submit click stays with the owner/parent.
