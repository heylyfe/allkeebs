// Minimal browser globals so the real key-test page module loads under Node.
// The test only calls the page's report, history and matrix-read functions, not the DOM.
globalThis.window = globalThis;
globalThis.window.addEventListener = () => {};
globalThis.document = {
  addEventListener: () => {},
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({}),
};
// The lighting page loads the search vectors with this newer Node API.
if (!Uint8Array.fromBase64)
  Uint8Array.fromBase64 = (b64) => new Uint8Array(Buffer.from(b64, "base64"));
globalThis.localStorage = (() => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i],
  };
})();
