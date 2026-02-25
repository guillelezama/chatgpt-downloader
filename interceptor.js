/**
 * Runs in the MAIN world (same JS context as the ChatGPT page).
 * Wraps window.fetch to capture conversation data responses and forward them
 * to the content script (ISOLATED world) via a CustomEvent.
 */
(function () {
  const _fetch = window.fetch.bind(window);

  window.fetch = async function (...args) {
    const res = await _fetch(...args);

    const url =
      args[0] instanceof Request
        ? args[0].url
        : typeof args[0] === 'string'
        ? args[0]
        : String(args[0]);

    const method = (args[1]?.method ?? 'GET').toUpperCase();

    if (method === 'GET' && /\/conversation\/[a-zA-Z0-9-]{8,}/.test(url)) {
      res
        .clone()
        .json()
        .then((data) => {
          // Only forward responses that look like conversation history objects.
          if (data && typeof data.mapping === 'object' && data.current_node) {
            window.dispatchEvent(
              new CustomEvent('__chatgpt_dl_conversation__', {
                detail: { data, url },
              })
            );
          }
        })
        .catch(() => {});
    }

    return res;
  };
})();
