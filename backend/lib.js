// Onchain Wire backend - pure logic (no I/O): pairing codes, bot commands,
// message formatting. Kept dependency-free and unit-testable.
//
// Rebuilt 2026-11-28 to the verified day-3 specification of the original
// build (lost in the 2026-11-25 restore). One deliberate fix vs. the
// original: Telegram messages carry the FULL story title and summary -
// the original build truncated them in X-teaser style ("..."), which was
// recorded as the day-4 cosmetic defect.

export const PAIRING_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes, as specified

export function generatePairingCode(rng = Math.random) {
  // 6-digit code, zero-padded, as issued by the original backend.
  return String(Math.floor(rng() * 1000000)).padStart(6, '0');
}

export class PairingStore {
  constructor(now = () => Date.now()) {
    this.now = now;
    this.codes = new Map(); // code -> { expiresAt, chatId|null }
    this.chats = new Map(); // chatId -> { pairedAt, active }
  }

  issueCode(rng = Math.random) {
    const code = generatePairingCode(rng);
    this.codes.set(code, { expiresAt: this.now() + PAIRING_CODE_TTL_MS, chatId: null });
    return code;
  }

  codeStatus(code) {
    const rec = this.codes.get(code);
    if (!rec) return 'unknown';
    if (this.now() > rec.expiresAt) return 'expired';
    if (rec.chatId !== null) return 'paired';
    return 'pending';
  }

  // Returns 'paired' | 'unknown' | 'expired' | 'already-used'
  redeemCode(code, chatId) {
    const rec = this.codes.get(code);
    if (!rec) return 'unknown';
    if (this.now() > rec.expiresAt) return 'expired';
    if (rec.chatId !== null) return 'already-used';
    rec.chatId = chatId;
    this.chats.set(chatId, { pairedAt: this.now(), active: true });
    return 'paired';
  }

  isPaired(chatId) {
    const c = this.chats.get(chatId);
    return Boolean(c && c.active);
  }

  anyPaired() {
    for (const c of this.chats.values()) if (c.active) return true;
    return false;
  }

  activeChatIds() {
    const out = [];
    for (const [chatId, c] of this.chats.entries()) if (c.active) out.push(chatId);
    return out;
  }

  unpair(chatId) {
    const c = this.chats.get(chatId);
    if (!c) return false;
    c.active = false;
    return true;
  }

  toJSON() {
    return {
      codes: [...this.codes.entries()],
      chats: [...this.chats.entries()],
    };
  }

  static fromJSON(data, now) {
    const store = new PairingStore(now);
    if (data) {
      store.codes = new Map(data.codes || []);
      store.chats = new Map(data.chats || []);
    }
    return store;
  }
}

// FULL title + summary - no truncation anywhere (the day-4 fix).
export function formatStoryMessage(story) {
  return [
    story.title,
    '',
    story.summary,
    '',
    `Source: ${story.source} - ${story.publishedAt}`,
    'Via Onchain Wire for G2',
  ].join('\n');
}

export function formatDigestMessage(feed) {
  const lines = [
    `Onchain Wire - ${feed.edition}, ${feed.editionDate}`,
    '',
  ];
  feed.stories.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}`);
  });
  lines.push('', 'Send from your glasses to read a full story here.');
  return lines.join('\n');
}

export const TEXTS = {
  start:
    'Welcome to Onchain Wire.\n\n' +
    'Pair this chat with your glasses: open Onchain Wire on your G2, ' +
    'choose "Send to my Telegram" on a story, then send the 6-digit code ' +
    'shown on the glasses here as:\n/pair 123456\n\n' +
    'Commands: /pair <code>, /latest, /stop',
  pairedOk: 'Paired. Stories you send from your glasses will arrive in this chat.',
  pairUnknown: 'That code is not recognized. Check the code on your glasses and try again.',
  pairExpired: 'That code has expired. Ask your glasses for a fresh code and try again.',
  pairUsed: 'That code was already used. Ask your glasses for a fresh code.',
  pairUsage: 'Usage: /pair 123456 - use the 6-digit code shown on your glasses.',
  latestHeader: 'Latest digest:',
  stopped: 'Stopped. You will no longer receive stories or digests from your glasses. Send /start to pair again.',
  unknownCommand: 'Unknown command. Commands: /pair <code>, /latest, /stop',
};

// Handles one incoming bot message. Pure: returns the reply text (or null).
export function handleBotMessage(store, feed, chatId, text) {
  const trimmed = (text || '').trim();
  const [cmdRaw, ...rest] = trimmed.split(/\s+/);
  const cmd = (cmdRaw || '').split('@')[0].toLowerCase();
  const arg = rest.join(' ').trim();

  switch (cmd) {
    case '/start':
      return TEXTS.start;
    case '/pair': {
      if (!/^\d{6}$/.test(arg)) return TEXTS.pairUsage;
      const res = store.redeemCode(arg, chatId);
      if (res === 'paired') return TEXTS.pairedOk;
      if (res === 'expired') return TEXTS.pairExpired;
      if (res === 'already-used') return TEXTS.pairUsed;
      return TEXTS.pairUnknown;
    }
    case '/latest':
      return formatDigestMessage(feed);
    case '/stop':
      store.unpair(chatId);
      return TEXTS.stopped;
    default:
      return TEXTS.unknownCommand;
  }
}
