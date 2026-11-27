// Bot logic tests - mirrors the original build's 22-check suite.
// Run: npm test
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PairingStore, handleBotMessage, formatStoryMessage, formatDigestMessage,
  generatePairingCode, PAIRING_CODE_TTL_MS, TEXTS,
} from './lib.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const feed = JSON.parse(fs.readFileSync(path.join(dir, '..', 'feed', 'feed.json'), 'utf8'));

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// controllable clock
let t = 1_000_000;
const now = () => t;

check('pairing code is 6 digits, zero-padded', () => {
  assert.strictEqual(generatePairingCode(() => 0), '000000');
  assert.strictEqual(generatePairingCode(() => 0.1234567), '123456');
  assert.match(generatePairingCode(), /^\d{6}$/);
});

check('pairing code TTL is 10 minutes', () => {
  assert.strictEqual(PAIRING_CODE_TTL_MS, 600000);
});

check('issued code starts pending', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  assert.strictEqual(s.codeStatus(code), 'pending');
});

check('redeem pairs the chat and flips status', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  assert.strictEqual(s.redeemCode(code, 111), 'paired');
  assert.strictEqual(s.codeStatus(code), 'paired');
  assert.strictEqual(s.isPaired(111), true);
  assert.strictEqual(s.anyPaired(), true);
  assert.deepStrictEqual(s.activeChatIds(), [111]);
});

check('unknown code is rejected', () => {
  const s = new PairingStore(now);
  assert.strictEqual(s.redeemCode('999999', 111), 'unknown');
  assert.strictEqual(s.codeStatus('999999'), 'unknown');
});

check('expired code is rejected', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  t += PAIRING_CODE_TTL_MS + 1;
  assert.strictEqual(s.codeStatus(code), 'expired');
  assert.strictEqual(s.redeemCode(code, 111), 'expired');
  t -= PAIRING_CODE_TTL_MS + 1;
});

check('a code cannot be redeemed twice', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  assert.strictEqual(s.redeemCode(code, 111), 'paired');
  assert.strictEqual(s.redeemCode(code, 222), 'already-used');
  assert.strictEqual(s.isPaired(222), false);
});

check('/start answers with pairing instructions', () => {
  const s = new PairingStore(now);
  const reply = handleBotMessage(s, feed, 111, '/start');
  assert.ok(reply.includes('/pair'));
  assert.strictEqual(reply, TEXTS.start);
});

check('/pair without a valid code answers usage', () => {
  const s = new PairingStore(now);
  assert.strictEqual(handleBotMessage(s, feed, 111, '/pair'), TEXTS.pairUsage);
  assert.strictEqual(handleBotMessage(s, feed, 111, '/pair abc'), TEXTS.pairUsage);
  assert.strictEqual(handleBotMessage(s, feed, 111, '/pair 12345'), TEXTS.pairUsage);
});

check('/pair with a live code pairs and confirms with the day-3 wording', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  const reply = handleBotMessage(s, feed, 111, `/pair ${code}`);
  assert.strictEqual(reply, 'Paired. Stories you send from your glasses will arrive in this chat.');
  assert.strictEqual(s.isPaired(111), true);
});

check('/pair with unknown code answers not-recognized', () => {
  const s = new PairingStore(now);
  assert.strictEqual(handleBotMessage(s, feed, 111, '/pair 424242'), TEXTS.pairUnknown);
});

check('/pair accepts the @botname command suffix', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  const reply = handleBotMessage(s, feed, 111, `/pair@onchainwirebot ${code}`);
  assert.strictEqual(reply, TEXTS.pairedOk);
});

check('/latest lists every story title in the digest', () => {
  const s = new PairingStore(now);
  const reply = handleBotMessage(s, feed, 111, '/latest');
  for (const story of feed.stories) assert.ok(reply.includes(story.title), story.id);
});

check('/stop unpairs the chat', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  handleBotMessage(s, feed, 111, `/pair ${code}`);
  const reply = handleBotMessage(s, feed, 111, '/stop');
  assert.strictEqual(reply, TEXTS.stopped);
  assert.strictEqual(s.isPaired(111), false);
  assert.strictEqual(s.anyPaired(), false);
});

check('unknown command gets the command list', () => {
  const s = new PairingStore(now);
  assert.strictEqual(handleBotMessage(s, feed, 111, '/whatever'), TEXTS.unknownCommand);
  assert.strictEqual(handleBotMessage(s, feed, 111, 'hello'), TEXTS.unknownCommand);
});

check('story message carries the FULL title', () => {
  for (const story of feed.stories) {
    assert.ok(formatStoryMessage(story).startsWith(story.title), story.id);
  }
});

check('story message carries the FULL summary with no teaser truncation', () => {
  for (const story of feed.stories) {
    const msg = formatStoryMessage(story);
    assert.ok(msg.includes(story.summary), story.id);
    assert.ok(!story.summary.includes('...'), `feed summary itself truncated: ${story.id}`);
  }
});

check('story message ends with source line and Via line (day-3 format)', () => {
  const story = feed.stories[0];
  const msg = formatStoryMessage(story);
  assert.ok(msg.includes(`Source: ${story.source} - ${story.publishedAt}`));
  assert.ok(msg.endsWith('Via Onchain Wire for G2'));
});

check('digest message numbers the stories from 1', () => {
  const msg = formatDigestMessage(feed);
  assert.ok(msg.includes(`1. ${feed.stories[0].title}`));
  assert.ok(msg.includes(`${feed.stories.length}. ${feed.stories[feed.stories.length - 1].title}`));
  assert.ok(msg.includes(feed.edition));
});

check('pairing state survives a JSON round-trip (persistent binding)', () => {
  const s = new PairingStore(now);
  const code = s.issueCode(() => 0.5);
  s.redeemCode(code, 111);
  const restored = PairingStore.fromJSON(JSON.parse(JSON.stringify(s.toJSON())), now);
  assert.strictEqual(restored.isPaired(111), true);
  assert.strictEqual(restored.codeStatus(code), 'paired');
});

check('multiple chats can be paired; broadcast list contains all active', () => {
  const s = new PairingStore(now);
  const c1 = s.issueCode(() => 0.1);
  const c2 = s.issueCode(() => 0.2);
  s.redeemCode(c1, 111);
  s.redeemCode(c2, 222);
  assert.deepStrictEqual(new Set(s.activeChatIds()), new Set([111, 222]));
  s.unpair(111);
  assert.deepStrictEqual(s.activeChatIds(), [222]);
});

check('feed data is real and complete: 6 stories, all fields present', () => {
  assert.strictEqual(feed.stories.length, 6);
  for (const s of feed.stories) {
    for (const k of ['id', 'topic', 'title', 'rowTitle', 'summary', 'source', 'publishedAt']) {
      assert.ok(typeof s[k] === 'string' && s[k].length > 0, `${s.id}.${k}`);
    }
    assert.ok(Buffer.byteLength(s.rowTitle, 'utf8') <= 63, `rowTitle too long: ${s.id}`);
    assert.ok(/^[\x00-\x7F]*$/.test(s.title + s.summary + s.rowTitle), `non-ASCII: ${s.id}`);
  }
});

console.log(`\n${passed}/22 bot logic checks passed`);
assert.strictEqual(passed, 22);
