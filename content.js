/**
 * ChatGPT Chat Downloader — Content Script (ISOLATED world)
 *
 * Priority:
 *   1. Intercepted API response (from interceptor.js) → real timestamps
 *   2. DOM scraping                                   → timestamps null
 */

// ── Cache ─────────────────────────────────────────────────────────────────────

const cache = { data: null };

window.addEventListener('__chatgpt_dl_conversation__', (e) => {
  cache.data = e.detail.data;
});

// ── Message handler ───────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'extract') {
    extractConversation()
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
  }
  return true;
});

// ── Orchestrator ──────────────────────────────────────────────────────────────

async function extractConversation() {
  if (cache.data) {
    try {
      const result = parseAPIResponse(cache.data);
      // If we got messages, great. If not, the data shape was unexpected — fall through.
      if (result.messages.length > 0) return result;
    } catch (err) {
      console.warn('[ChatGPT DL] Failed to parse intercepted data:', err);
    }
  }

  // DOM fallback (also used when no API data has been captured yet).
  return extractViaDOM();
}

// ── API response parser ───────────────────────────────────────────────────────

function parseAPIResponse(data) {
  const mapping = data.mapping ?? {};
  const chain = [];
  let nodeId = data.current_node;

  while (nodeId && mapping[nodeId]) {
    chain.unshift(nodeId);
    nodeId = mapping[nodeId].parent;
  }

  const messages = [];

  for (const id of chain) {
    const msg = mapping[id]?.message;
    if (!msg) continue;

    const role = msg.author?.role;
    if (role !== 'user' && role !== 'assistant') continue;

    const parts = msg.content?.parts ?? [];
    const text = parts.filter((p) => typeof p === 'string').join('\n').trim();
    if (!text) continue;

    const timestamp =
      msg.create_time != null
        ? new Date(msg.create_time * 1000).toISOString()
        : null;

    messages.push({ role, text, timestamp });
  }

  return {
    source: 'api',
    title: data.title || document.title || 'ChatGPT Conversation',
    url: window.location.href,
    exportedAt: new Date().toISOString(),
    messageCount: messages.length,
    messages,
  };
}

// ── DOM scraper ───────────────────────────────────────────────────────────────

function extractViaDOM() {
  // Diagnostics — helps identify if selectors need updating.
  const diag = {
    articles: document.querySelectorAll('article').length,
    conversationTurns: document.querySelectorAll('[data-testid^="conversation-turn"]').length,
    authorRoleEls: document.querySelectorAll('[data-message-author-role]').length,
    interceptorCachePresent: cache.data !== null,
  };

  const titleEl =
    document.querySelector('[aria-current="page"] [title]') ||
    document.querySelector('h1');

  const title =
    titleEl?.textContent.trim() ||
    document.title.replace('ChatGPT', '').replace(/[-–|]/g, '').trim() ||
    'ChatGPT Conversation';

  // ── Strategy A: via conversation-turn articles (preferred) ────────────────
  let messages = scrapeViaArticles();

  // ── Strategy B: query [data-message-author-role] directly ─────────────────
  if (messages.length === 0) {
    messages = scrapeViaRoleAttr();
  }

  return {
    source: 'dom',
    title,
    url: window.location.href,
    exportedAt: new Date().toISOString(),
    messageCount: messages.length,
    messages,
    diagnostics: diag,
  };
}

function scrapeViaArticles() {
  const turns = document.querySelectorAll(
    'article[data-testid^="conversation-turn-"]'
  );
  const messages = [];

  turns.forEach((turn) => {
    const authorEl = turn.querySelector('[data-message-author-role]');
    if (!authorEl) return;

    const role = authorEl.getAttribute('data-message-author-role');
    if (role !== 'user' && role !== 'assistant') return;

    let text = '';
    if (role === 'user') {
      const el = turn.querySelector('.whitespace-pre-wrap');
      text = el ? el.innerText.trim() : authorEl.innerText.trim();
    } else {
      const el =
        turn.querySelector('.markdown.prose') ||
        turn.querySelector('[class*="prose"]') ||
        turn.querySelector('.markdown');
      text = el ? el.innerText.trim() : authorEl.innerText.trim();
    }

    if (!text) return;

    const timeEl = turn.querySelector('time');
    const timestamp = timeEl ? timeEl.getAttribute('datetime') : null;
    messages.push({ role, text, timestamp });
  });

  return messages;
}

function scrapeViaRoleAttr() {
  const els = document.querySelectorAll('[data-message-author-role]');
  const messages = [];

  els.forEach((el) => {
    const role = el.getAttribute('data-message-author-role');
    if (role !== 'user' && role !== 'assistant') return;

    const text = el.innerText.trim();
    if (!text) return;

    messages.push({ role, text, timestamp: null });
  });

  return messages;
}
