// Onchain Wire backend server.
//
// Serves the digest to the glasses app, issues pairing codes, runs the
// Telegram bot poller for @onchainwirebot, forwards stories from the
// glasses to paired chats, and broadcasts the digest on demand.
//
// Token: read from env BOT_TOKEN or from ./.bot-token (mode-600 file,
// gitignored). Without a token the HTTP API still runs; the bot poller
// stays off and /api/send reports the bot as unavailable.
//
// Rebuilt 2026-11-28 to the verified day-3 specification (see lib.js).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PairingStore, handleBotMessage, formatStoryMessage, formatDigestMessage } from './lib.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;

const feed = JSON.parse(fs.readFileSync(path.join(dir, '..', 'feed', 'feed.json'), 'utf8'));

const statePath = path.join(dir, 'state.json');
let store = new PairingStore();
try {
  store = PairingStore.fromJSON(JSON.parse(fs.readFileSync(statePath, 'utf8')));
} catch { /* fresh state */ }

function saveState() {
  fs.writeFileSync(statePath, JSON.stringify(store.toJSON(), null, 2));
}

let BOT_TOKEN = process.env.BOT_TOKEN || '';
if (!BOT_TOKEN) {
  try {
    BOT_TOKEN = fs.readFileSync(path.join(dir, '.bot-token'), 'utf8').trim();
  } catch { /* no token yet */ }
}
const tgApi = BOT_TOKEN ? `https://api.telegram.org/bot${BOT_TOKEN}` : null;

async function tg(method, body) {
  const res = await fetch(`${tgApi}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method} failed: ${data.description || res.status}`);
  return data.result;
}

const sendLog = []; // { at, chatId, storyId|null, messageId }

async function sendStoryToChats(story) {
  const text = formatStoryMessage(story);
  const results = [];
  for (const chatId of store.activeChatIds()) {
    const msg = await tg('sendMessage', { chat_id: chatId, text });
    sendLog.push({ at: new Date().toISOString(), chatId, storyId: story.id, messageId: msg.message_id });
    results.push({ chatId, messageId: msg.message_id });
  }
  return results;
}

async function broadcastDigest() {
  const text = formatDigestMessage(feed);
  const results = [];
  for (const chatId of store.activeChatIds()) {
    const msg = await tg('sendMessage', { chat_id: chatId, text });
    sendLog.push({ at: new Date().toISOString(), chatId, storyId: null, messageId: msg.message_id });
    results.push({ chatId, messageId: msg.message_id });
  }
  return results;
}

// --- Telegram poller (long polling) ---
let pollOffset = 0;
let polling = false;
async function pollLoop() {
  if (!tgApi || polling) return;
  polling = true;
  try {
    const me = await tg('getMe', {});
    console.log(`[bot] polling as @${me.username}`);
  } catch (e) {
    console.error('[bot] getMe failed:', e.message);
    polling = false;
    return;
  }
  while (polling) {
    try {
      const updates = await tg('getUpdates', { offset: pollOffset, timeout: 25 });
      for (const u of updates) {
        pollOffset = u.update_id + 1;
        const msg = u.message;
        if (!msg || !msg.text) continue;
        const reply = handleBotMessage(store, feed, msg.chat.id, msg.text);
        saveState();
        if (reply) await tg('sendMessage', { chat_id: msg.chat.id, text: reply });
      }
    } catch (e) {
      console.error('[bot] poll error:', e.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

// --- HTTP API for the glasses app ---
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') return json(res, 200, {});

  try {
    if (req.method === 'GET' && url.pathname === '/api/digest') {
      return json(res, 200, feed);
    }
    if (req.method === 'POST' && url.pathname === '/api/pairing-code') {
      const code = store.issueCode();
      saveState();
      return json(res, 200, { code, expiresInSec: 600 });
    }
    if (req.method === 'GET' && url.pathname === '/api/pairing-status') {
      const code = url.searchParams.get('code');
      return json(res, 200, {
        anyPaired: store.anyPaired(),
        codeStatus: code ? store.codeStatus(code) : undefined,
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/send') {
      if (!tgApi) return json(res, 503, { error: 'bot token not configured' });
      const body = JSON.parse(await readBody(req) || '{}');
      const story = feed.stories.find((s) => s.id === body.storyId);
      if (!story) return json(res, 404, { error: 'unknown story' });
      if (!store.anyPaired()) return json(res, 409, { error: 'no paired chat' });
      const results = await sendStoryToChats(story);
      return json(res, 200, { sent: results });
    }
    if (req.method === 'POST' && url.pathname === '/api/broadcast') {
      if (!tgApi) return json(res, 503, { error: 'bot token not configured' });
      const results = await broadcastDigest();
      return json(res, 200, { sent: results });
    }
    if (req.method === 'GET' && url.pathname === '/api/log') {
      return json(res, 200, { sendLog });
    }
    if (req.method === 'GET' && url.pathname === '/health') {
      return json(res, 200, { ok: true, bot: Boolean(tgApi), pairedChats: store.activeChatIds().length });
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
});

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[backend] Onchain Wire backend on http://127.0.0.1:${PORT}`);
  console.log(`[backend] bot token: ${tgApi ? 'configured' : 'NOT configured (poller off)'}`);
  pollLoop();
});
