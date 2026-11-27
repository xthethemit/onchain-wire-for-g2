# REUSE.md - asset declaration

Everything in this project was written for this hackathon entry, except the
news feed data described below.

## Reused asset: the Onchain Wire news feed

- **What:** `feed/feed.json` - the digest the glasses app displays: story
  titles, row titles, summaries, sources, and dates.
- **Origin:** The Onchain Wire news pipeline run for the X account
  **@xdropseeker** ("Onchain Wire"), the entrant's own news account. The
  pipeline produces verified news editions (major stories only, each fact
  checked against at least two trusted sources - Reuters, AP, AFP, BBC,
  Al Jazeera, CNN, The Guardian, DW, France 24, NHK World, Bloomberg,
  Financial Times, CoinDesk, The Block, Decrypt, Cointelegraph) with source
  credit carried inside the copy.
- **Why it is here:** The original build copied the then-current feed
  editions into the project folder. That folder was lost in the
  2026-11-25 workspace restore, so for this rebuild the edition of
  28 Nov 2026 was produced fresh with the same pipeline and the same
  verification standard (see `feed/edisi-2026-11-28-pagi.txt`). The data
  is real, current, and fully attributed - no mock or placeholder news is
  used anywhere in the app, per the hackathon's technical-execution
  criterion.
- **Rights:** The feed is the entrant's own editorial product (own words,
  facts attributed to the credited outlets). No third-party articles,
  photos, or media are reproduced.

## Open-source components

- `@evenrealities/even_hub_sdk` 0.0.16 (official Even Realities SDK, npm) -
  the glasses bridge used by the app.
- Vite 5 + TypeScript 5 (dev tooling only).
- The backend uses only the Node.js standard library (no dependencies).
- Tooling used in development: `@evenrealities/evenhub-cli` and
  `@evenrealities/evenhub-simulator` (official).
