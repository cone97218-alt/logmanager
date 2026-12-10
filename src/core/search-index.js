// Local full-text index for deep search.
//
// SillyTavern's /api/chats/search re-reads and re-parses EVERY chat file on every query,
// and only stops early when a message matches. A query with no hit therefore costs a full
// parse of every file (measured: 8.7 s for 304 chats / ~4 MB on this machine).
//
// This module pays that parse once per chat, keeps only the lowercased message text, and
// then answers queries by scanning plain strings — milliseconds, no server round trip.
// Entries are re-fetched only when the chat's size/last-message stamp changes.
//
// Failure handling matters more than speed here: an entry that could not be read must be
// recorded as FAILED rather than stored as empty text, otherwise the index quietly degrades
// into a file-name search — which looks like "it only finds chat titles".
LM.searchIndex = (() => {
  const { host } = LM.env;
  const bridge = LM.bridge;

  let entityKey = '';
  const texts = new Map();     // fileName -> { stamp, text, failed }
  let buildPromise = null;
  let builtFor = 0;            // how many chats the current build has covered

  function stampOf(item) {
    return `${item.fileSizeBytes || 0}:${item.timestamp || 0}:${item.messageCount || 0}`;
  }

  function reset(nextKey) {
    if (entityKey === nextKey) return false;
    entityKey = nextKey;
    texts.clear();
    buildPromise = null;
    builtFor = 0;
    return true;
  }

  /**
   * Make sure every listed chat has an up-to-date text entry.
   * Fetches only missing/stale entries, four at a time, and reports progress.
   */
  function ensure(activeCtx, items, { onProgress } = {}) {
    if (!activeCtx?.valid) return Promise.resolve();
    reset(activeCtx.key);

    const wanted = new Set();
    const pending = [];
    for (const item of items) {
      if (!item?.fileName) continue;
      wanted.add(item.fileName);
      const stamp = stampOf(item);
      const hit = texts.get(item.fileName);
      if (hit && hit.stamp === stamp) continue;
      pending.push({ fileName: item.fileName, stamp });
    }
    for (const key of [...texts.keys()]) {
      if (!wanted.has(key)) texts.delete(key);
    }
    if (!pending.length) {
      buildPromise = null;
      return Promise.resolve();
    }
    if (buildPromise) return buildPromise;

    const total = pending.length;
    builtFor = 0;
    buildPromise = (async () => {
      const CONCURRENCY = 4;
      for (let i = 0; i < pending.length; i += CONCURRENCY) {
        const chunk = pending.slice(i, i + CONCURRENCY);
        await Promise.all(chunk.map(async ({ fileName, stamp }) => {
          try {
            const text = await bridge.fetchChatText(activeCtx, fileName);
            texts.set(fileName, { stamp, text: text || '', failed: false });
          } catch {
            texts.set(fileName, { stamp, text: '', failed: true });
          }
          builtFor++;
        }));
        onProgress?.(builtFor, total);
        // Yield to the event loop so the panel stays responsive while indexing
        await new Promise((resolve) => host.setTimeout(resolve, 0));
      }
      buildPromise = null;
    })();
    return buildPromise;
  }

  function isBuilding() {
    return Boolean(buildPromise);
  }

  function progress() {
    return builtFor;
  }

  /**
   * Case-insensitive substring search; every whitespace-separated fragment must appear.
   * Returns the matching file names in the order they were asked for.
   */
  function search(items, query) {
    const fragments = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!fragments.length) return [];
    const out = [];
    for (const item of items) {
      const entry = texts.get(item.fileName);
      if (!entry) continue;
      const hay = `${item.fileName.toLowerCase()}\n${entry.text}`;
      if (fragments.every((f) => hay.includes(f))) out.push(item.fileName);
    }
    return out;
  }

  /** True when every listed chat has an entry, so a query can be answered instantly. */
  function isReady(items) {
    if (!items.length) return true;
    for (const item of items) {
      if (!texts.has(item.fileName)) return false;
    }
    return true;
  }

  /**
   * How much of the index actually holds chat text. `failed` chats are unreadable bodies
   * and `chars` is the total indexed character count — a healthy index is far above zero
   * and roughly comparable to the sum of the file sizes.
   */
  function stats(items) {
    let chars = 0;
    let failed = 0;
    let ok = 0;
    for (const item of items || []) {
      const entry = texts.get(item.fileName);
      if (!entry) continue;
      if (entry.failed) failed++;
      else {
        ok++;
        chars += entry.text.length;
      }
    }
    return { ok, failed, chars };
  }

  /**
   * Whether local results may be trusted without asking the tavern as well. A build that
   * read no text at all, or that failed on at least half the chats, must not be treated
   * as an authoritative "no results".
   */
  function isTrusted(items) {
    const { failed, chars } = stats(items);
    if (!Array.isArray(items) || !items.length) return true;
    if (chars === 0) return false;
    return failed < items.length * 0.5;
  }

  function clear() {
    texts.clear();
    entityKey = '';
    buildPromise = null;
    builtFor = 0;
  }

  return {
    ensure,
    search,
    stats,
    isTrusted,
    isReady,
    isBuilding,
    progress,
    clear,
  };
})();
