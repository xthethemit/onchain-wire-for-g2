// Onchain Wire for G2 - glasses app.
//
// Three screens, as verified end-to-end in the original build (day 2-3):
//   1. Digest  - header + list of the edition's stories (real feed data)
//   2. Story   - full title, full summary, source line
//   3. Send    - "Send to my Telegram": pairing code flow when unpaired,
//                one-tap send when paired
//
// Hard-won constraints from the original build, kept here:
//   - List row text must be <= 63 bytes or the host rejects the page
//     (feed rows use the dedicated rowTitle field).
//   - Text container content must stay <= 999 bytes (firmware cap).
//   - All glasses-facing text is ASCII-safe (the glasses font is unproven
//     for characters like an em dash).
//   - The simulator must be restarted after edits; hot reload does not
//     swap the glasses page.
//
// Rebuilt 2026-11-28 after the original folder was lost in the restore.

import {
  waitForEvenAppBridge,
  CreateStartUpPageContainer,
  RebuildPageContainer,
  ListContainerProperty,
  ListItemContainerProperty,
  TextContainerProperty,
  OsEventTypeList,
} from '@evenrealities/even_hub_sdk';

const BACKEND = 'http://127.0.0.1:8787';
const HEADER_ID = 1;
const LIST_ID = 2;
const TEXT_ID = 3;

interface Story {
  id: string;
  topic: string;
  title: string;
  rowTitle: string;
  summary: string;
  source: string;
  publishedAt: string;
}

interface Feed {
  edition: string;
  editionDate: string;
  stories: Story[];
}

let bridge: Awaited<ReturnType<typeof waitForEvenAppBridge>>;
let feed: Feed;
let screen: 'digest' | 'story' | 'send' | 'sent' = 'digest';
let currentStory: Story | null = null;
let pairingCode: string | null = null;

function byteLen(s: string): number {
  return new TextEncoder().encode(s).length;
}

// Keep a text page inside the firmware's 999-byte container cap.
function fitPage(content: string): string {
  if (byteLen(content) <= 999) return content;
  let out = content;
  while (byteLen(out) > 996) out = out.slice(0, -1);
  return out + '...';
}

function fullFrameText(content: string): TextContainerProperty {
  return new TextContainerProperty({
    containerID: TEXT_ID,
    containerName: 'main-text',
    xPosition: 8,
    yPosition: 8,
    width: 560,
    height: 272,
    borderWidth: 0,
    paddingLength: 6,
    isEventCapture: 1,
    content: fitPage(content),
  });
}

async function showDigest(first = false) {
  screen = 'digest';
  const header = new TextContainerProperty({
    containerID: HEADER_ID,
    containerName: 'header',
    xPosition: 8,
    yPosition: 4,
    width: 560,
    height: 58,
    borderWidth: 0,
    paddingLength: 4,
    isEventCapture: 0,
    content: `ONCHAIN WIRE\n${feed.edition} - ${feed.editionDate}`,
  });
  const list = new ListContainerProperty({
    containerID: LIST_ID,
    containerName: 'digest-list',
    xPosition: 8,
    yPosition: 68,
    width: 560,
    height: 212,
    borderWidth: 1,
    borderColor: 8,
    paddingLength: 4,
    isEventCapture: 1,
    itemContainer: new ListItemContainerProperty({
      itemCount: feed.stories.length,
      itemWidth: 548,
      isItemSelectBorderEn: 1,
      itemName: feed.stories.map((s) => s.rowTitle),
    }),
  });
  const page = { containerTotalNum: 2, listObject: [list], textObject: [header] };
  if (first) {
    const result = await bridge.createStartUpPageContainer(new CreateStartUpPageContainer(page));
    console.log(`OW: createStartUpPageContainer result=${result}`);
  } else {
    const ok = await bridge.rebuildPageContainer(new RebuildPageContainer(page));
    console.log(`OW: rebuildPageContainer digest ok=${ok}`);
  }
  console.log(`OW: screen=digest stories=${feed.stories.length}`);
}

async function showStory(story: Story) {
  screen = 'story';
  currentStory = story;
  const content = [
    story.title,
    '',
    story.summary,
    '',
    `Source: ${story.source} - ${story.publishedAt}`,
    '',
    'Tap: Send to my Telegram',
    'Double-tap: Back',
  ].join('\n');
  await bridge.rebuildPageContainer(
    new RebuildPageContainer({ containerTotalNum: 1, textObject: [fullFrameText(content)] }),
  );
  console.log(`OW: screen=story id=${story.id}`);
}

async function showSend() {
  if (!currentStory) return;
  screen = 'send';
  const status = await fetch(`${BACKEND}/api/pairing-status`).then((r) => r.json()).catch(() => null);
  if (status && status.anyPaired) {
    const content = [
      'Send to my Telegram',
      '',
      currentStory.title,
      '',
      'Tap: Send now',
      'Double-tap: Back',
    ].join('\n');
    await bridge.rebuildPageContainer(
      new RebuildPageContainer({ containerTotalNum: 1, textObject: [fullFrameText(content)] }),
    );
    console.log('OW: screen=send paired=1');
    return;
  }
  // Unpaired: ask the backend for a fresh 6-digit pairing code.
  const issued = await fetch(`${BACKEND}/api/pairing-code`, { method: 'POST' })
    .then((r) => r.json())
    .catch(() => null);
  pairingCode = issued ? issued.code : null;
  const content = pairingCode
    ? [
        'Pair your Telegram',
        '',
        'Open @onchainwirebot and send:',
        `/pair ${pairingCode}`,
        '',
        'Code valid 10 minutes.',
        'Tap: Check pairing',
        'Double-tap: Back',
      ].join('\n')
    : ['Pairing unavailable.', 'Backend did not issue a code.', '', 'Double-tap: Back'].join('\n');
  await bridge.rebuildPageContainer(
    new RebuildPageContainer({ containerTotalNum: 1, textObject: [fullFrameText(content)] }),
  );
  console.log(`OW: screen=send paired=0 code=${pairingCode ? 'issued' : 'none'}`);
}

async function checkPairingOrSend() {
  if (!currentStory) return;
  const status = await fetch(
    `${BACKEND}/api/pairing-status${pairingCode ? `?code=${pairingCode}` : ''}`,
  )
    .then((r) => r.json())
    .catch(() => null);
  if (status && status.anyPaired) {
    // Paired: this tap is the send confirmation.
    const result = await fetch(`${BACKEND}/api/send`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ storyId: currentStory.id }),
    })
      .then((r) => r.json())
      .catch(() => null);
    screen = 'sent';
    const sentIds = result && result.sent ? result.sent.map((s: any) => s.messageId).join(',') : '';
    const content = result && result.sent
      ? ['Sent to your Telegram.', '', currentStory.title, '', 'Double-tap: Back to story'].join('\n')
      : ['Send failed.', '', 'Please try again.', '', 'Double-tap: Back to story'].join('\n');
    await bridge.rebuildPageContainer(
      new RebuildPageContainer({ containerTotalNum: 1, textObject: [fullFrameText(content)] }),
    );
    console.log(`OW: sent story=${currentStory.id} messageIds=${sentIds || 'none'}`);
    return;
  }
  // Not paired yet: re-show the send screen (refreshes status / code).
  await showSend();
}

// Advance one step in the send flow (story -> send -> confirm/send).
// Debounced: one physical tap can surface as both a text event and a
// sys event in the simulator.
let lastAdvanceAt = 0;
async function advance() {
  const nowMs = Date.now();
  if (nowMs - lastAdvanceAt < 700) return;
  lastAdvanceAt = nowMs;
  if (screen === 'story') await showSend();
  else if (screen === 'send') await checkPairingOrSend();
}

async function goBack() {
  if (screen === 'story') {
    await showDigest();
  } else if (screen === 'send' || screen === 'sent') {
    if (currentStory) await showStory(currentStory);
    else await showDigest();
  } else {
    // Root screen: mode 1 shows the system exit-confirmation dialog.
    await bridge.shutDownPageContainer(1);
  }
}

async function main() {
  bridge = await waitForEvenAppBridge();
  console.log('OW: bridge ready');

  const res = await fetch(`${BACKEND}/api/digest`);
  feed = (await res.json()) as Feed;
  console.log(`OW: digest loaded edition=${feed.edition} stories=${feed.stories.length}`);

  await showDigest(true);

  bridge.onEvenHubEvent(async (event) => {
    try {
      if (event.listEvent) {
        const idx = event.listEvent.currentSelectItemIndex ?? 0;
        const type = event.listEvent.eventType;
        console.log(`OW: event list type=${type} index=${idx}`);
        // The simulator delivers a selection as a listEvent without an
        // eventType; on hardware it arrives as CLICK_EVENT. Scroll events
        // carry SCROLL_TOP / SCROLL_BOTTOM and are ignored here.
        const isSelect =
          type === OsEventTypeList.CLICK_EVENT || type === undefined || type === null;
        if (isSelect && screen === 'digest') {
          const story = feed.stories[idx];
          if (story) await showStory(story);
        }
        return;
      }
      if (event.textEvent) {
        const type = event.textEvent.eventType;
        console.log(`OW: event text type=${type} screen=${screen}`);
        if (type === OsEventTypeList.CLICK_EVENT) {
          await advance();
        } else if (type === OsEventTypeList.DOUBLE_CLICK_EVENT) {
          await goBack();
        }
        return;
      }
      if (event.sysEvent) {
        const type = event.sysEvent.eventType;
        console.log(`OW: event sys type=${type} screen=${screen}`);
        // Simulator dialect: a plain tap on a text screen arrives as a
        // sys event with NO eventType; a double-tap arrives as type 3.
        if (type === OsEventTypeList.DOUBLE_CLICK_EVENT) {
          await goBack();
        } else if (type === OsEventTypeList.CLICK_EVENT || type === undefined || type === null) {
          await advance();
        }
      }
    } catch (err) {
      console.error('OW: event handler error', err);
    }
  });
}

main().catch((err) => console.error('OW: fatal', err));
