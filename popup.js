const btn = document.getElementById('downloadBtn');
const status = document.getElementById('status');

btn.addEventListener('click', async () => {
  setStatus('loading', 'Extracting conversation…');
  btn.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const validOrigins = ['chatgpt.com', 'chat.openai.com'];
    if (!validOrigins.some((o) => tab.url?.includes(o))) {
      setStatus('error', 'Open a ChatGPT conversation tab first.');
      return;
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { action: 'extract' });
    } catch {
      setStatus('error', 'Could not reach the page — try refreshing the ChatGPT tab.');
      return;
    }

    if (!response?.success) {
      setStatus('error', response?.error || 'Extraction failed.');
      return;
    }

    const data = response.data;

    if (!data.messages.length) {
      // Show diagnostics to help identify why nothing was found.
      const d = data.diagnostics;
      const detail = d
        ? `articles=${d.articles}, turns=${d.conversationTurns}, roleEls=${d.authorRoleEls}, apiCache=${d.interceptorCachePresent}`
        : 'no diagnostics';
      setStatus('error', `No messages found. (${detail})`);
      return;
    }

    // ── Download ─────────────────────────────────────────────────────────────
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);

    const safeTitle = (data.title || 'conversation')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60);

    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = `chatgpt_${safeTitle}_${Date.now()}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

    // ── Status ────────────────────────────────────────────────────────────────
    if (data.source === 'api') {
      setStatus('success', `Saved ${data.messages.length} messages with timestamps.`);
    } else {
      setStatus('warn', `Saved ${data.messages.length} messages (DOM fallback, timestamps null).`);
    }
  } catch (err) {
    setStatus('error', `Unexpected error: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
});

function setStatus(type, message) {
  status.textContent = message;
  status.className = type;
}
