// Reactive headless state store with SWR caching, two-tier search, timeline bucketing & pins
LM.store = (() => {
  const { storage, formatDayKey } = LM.env;
  const CACHE_STORAGE_KEY = 'chat-cache-v1';
  const PINS_STORAGE_KEY = 'pinned-chats-v1';
  const PREFS_STORAGE_KEY = 'prefs-v1';
  const MAX_CACHED_KEYS = 20;

  // In-memory + localStorage SWR cache: Map<entityKey, { updatedAt, items }>
  const memCache = new Map();
  const savedCache = storage.get(CACHE_STORAGE_KEY, {});
  if (savedCache && typeof savedCache === 'object') {
    for (const [k, v] of Object.entries(savedCache)) {
      if (v && Array.isArray(v.items)) memCache.set(k, v);
    }
  }

  // Pinned chats map: { [entityKey]: string[] }
  let pinsMap = storage.get(PINS_STORAGE_KEY, {}) || {};
  // Bumped on every pin change so the derived caches below stay honest
  let pinsVersion = 0;

  // Derived data (stats / buckets / visible list) is recomputed several times per render
  // by the hero, the controls and the feed. Memoising by identity + a small signature
  // turns those repeats into a single O(n log n) pass.
  let statsCache = { items: null, pinsVersion: -1, value: null };
  let bucketsCache = { items: null, value: null };
  let visibleCache = { sig: '', value: null };
  let itemsVersion = 0;
  let deepVersion = 0;

  // User UI preferences
  const savedPrefs = storage.get(PREFS_STORAGE_KEY, {}) || {};
  const state = {
    open: false,
    ctx: { valid: false },          // The entity currently DISPLAYED (may be another character)
    sessionCtx: { valid: false },   // The live SillyTavern session (only changes on an explicit jump)
    items: [],             // Full list for current character/group
    deepResults: null,     // Non-null when deep full-text search returned server results
    loading: false,
    revalidating: false,
    deepSearching: false,
    error: null,

    // Controls
    query: '',
    deepSearch: false,
    filter: 'all',         // 'all' | 'pinned' | 'long'
    sort: savedPrefs.sort || 'recent',     // 'recent' | 'messages' | 'size' | 'name'
    layout: savedPrefs.layout || 'list',   // 'list' | 'grid' | 'split'
    timelineBucket: null,  // Selected timeline bucket key or null

    // Interactive modes
    batchMode: false,
    selectedFiles: new Set(),
    editingFile: null,     // File currently in inline rename mode
    peekFile: null,        // File currently being previewed
    peekData: null,        // { total, messages }
    peekSeed: '',          // Last known message text, shown instantly while the full chat loads
    peekLoading: false,
    peekIsBackup: false,   // True when peeking a backup file
    actionSheetFile: null, // Mobile-first bottom action sheet target file
    backupsOpen: false,    // In-app Chat Backups drawer
    backups: [],
    backupsLoading: false,
    backupsQuery: '',
    pickerOpen: false,     // Cross-character switcher layer
    pickerQuery: '',
    pickerFavOnly: false,  // Filter the switcher down to SillyTavern favourites
    switching: null,       // { name, avatarUrl } while a cross-character jump is in flight
    entities: null,        // Flat in-memory entity list (characters + groups), lazy-filled on first open
    studioOpen: false,     // Theme & Patch Studio drawer
    insSubMode: savedPrefs.insSubMode || 'ins', // 'ins' (vibrant glow) | 'lux' (monochrome couture)
    insTab: 'feed',        // 'feed' | 'stats' (Ins-Lux editorial stats board)
    colorMode: savedPrefs.colorMode || 'auto', // 'auto' | 'light' | 'dark'
    hideScrollbars: typeof savedPrefs.hideScrollbars === 'boolean' ? savedPrefs.hideScrollbars : true,
    confirmBeforeSwitch: Boolean(savedPrefs.confirmBeforeSwitch),
    confirmBeforeNewChat: Boolean(savedPrefs.confirmBeforeNewChat),
    confirmBeforeCharacterSwitch: typeof savedPrefs.confirmBeforeCharacterSwitch === 'boolean'
      ? savedPrefs.confirmBeforeCharacterSwitch
      : true,
    rememberBrowsed: Boolean(savedPrefs.rememberBrowsed),
    // Diagnostics are opt-in: a timing toast on every jump is noise for normal use
    showSwitchTiming: Boolean(savedPrefs.showSwitchTiming),
    // The tavern pops its own "persona auto-selected" toast on every jump; fold it into ours
    mergeTavernNotices: typeof savedPrefs.mergeTavernNotices === 'boolean'
      ? savedPrefs.mergeTavernNotices
      : true,
    // Tags whose content is never shown (nor indexed): `<think>`, `details`, `.thought` …
    hiddenTags: typeof savedPrefs.hiddenTags === 'string' ? savedPrefs.hiddenTags : '',
    // Other scripts call the tavern's public API to rename/delete chats. When this is on we
    // answer with our own dialog instead of letting the tavern do it silently.
    takeoverRename: typeof savedPrefs.takeoverRename === 'boolean' ? savedPrefs.takeoverRename : true,
    // Deleting is opt-in: the request can only be held open, and a cancel has to answer with
    // a success-shaped no-op, which is a lie about nothing having been deleted.
    takeoverDelete: Boolean(savedPrefs.takeoverDelete),
    toolbarExpanded: typeof savedPrefs.toolbarExpanded === 'boolean'
      ? savedPrefs.toolbarExpanded
      : (LM.env.host.innerWidth > 720),
    focusedIndex: -1,      // Keyboard navigation index
  };

  const listeners = new Set();

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function emit(reason = 'update') {
    for (const fn of listeners) {
      try { fn(state, reason); } catch (err) { console.error('[LogManager:store]', err); }
    }
  }

  function persistPrefs() {
    storage.set(PREFS_STORAGE_KEY, {
      sort: state.sort,
      layout: state.layout,
      insSubMode: state.insSubMode,
      colorMode: state.colorMode,
      hideScrollbars: state.hideScrollbars,
      confirmBeforeSwitch: state.confirmBeforeSwitch,
      confirmBeforeNewChat: state.confirmBeforeNewChat,
      confirmBeforeCharacterSwitch: state.confirmBeforeCharacterSwitch,
      rememberBrowsed: state.rememberBrowsed,
      showSwitchTiming: state.showSwitchTiming,
      mergeTavernNotices: state.mergeTavernNotices,
      hiddenTags: state.hiddenTags,
      takeoverRename: state.takeoverRename,
      takeoverDelete: state.takeoverDelete,
      toolbarExpanded: state.toolbarExpanded,
    });
  }

  function persistCache() {
    const entries = [...memCache.entries()]
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
      .slice(0, MAX_CACHED_KEYS);
    const obj = {};
    for (const [k, v] of entries) {
      // Keep cached preview strings compact so localStorage stays fast
      obj[k] = {
        updatedAt: v.updatedAt,
        items: v.items.slice(0, 200).map((it) => {
          // Cached rows can come from an older version or a partial write, so never trust
          // their shape: a throw here would surface as an unhandled async error.
          const preview = typeof it.preview === 'string' ? it.preview : '';
          return {
            ...it,
            preview: preview.length > 220 ? preview.slice(0, 220) + '…' : preview,
            // The unfiltered preview is kept so hidden-tag rules can be re-applied without
            // refetching; cap it, or 20 entities × 200 chats would swell localStorage.
            previewRaw: typeof it.previewRaw === 'string' ? it.previewRaw.slice(0, 240) : '',
          };
        }),
      };
    }
    storage.set(CACHE_STORAGE_KEY, obj);
  }

  // Serialising up to 20 entities × 200 chats is a ~1MB synchronous localStorage write.
  // Doing that on every delete/refresh stalls the main thread, so batch it.
  let persistTimer = 0;
  function schedulePersistCache() {
    if (persistTimer) return;
    persistTimer = LM.env.host.setTimeout(() => {
      persistTimer = 0;
      persistCache();
    }, 900);
  }

  function getCached(entityKey) {
    return memCache.get(entityKey) || null;
  }

  function setCached(entityKey, items) {
    if (!entityKey) return;
    memCache.set(entityKey, { updatedAt: Date.now(), items });
    schedulePersistCache();
  }

  function isPinned(fileName, entityKey = state.ctx?.key) {
    if (!entityKey || !fileName) return false;
    const list = pinsMap[entityKey];
    return Array.isArray(list) && list.includes(fileName);
  }

  function togglePin(fileName) {
    const entityKey = state.ctx?.key;
    if (!entityKey || !fileName) return false;
    const list = Array.isArray(pinsMap[entityKey]) ? [...pinsMap[entityKey]] : [];
    const idx = list.indexOf(fileName);
    let pinned;
    if (idx >= 0) {
      list.splice(idx, 1);
      pinned = false;
    } else {
      list.unshift(fileName);
      pinned = true;
    }
    pinsMap[entityKey] = list;
    storage.set(PINS_STORAGE_KEY, pinsMap);
    pinsVersion++;
    emit('pin');
    return pinned;
  }

  function renamePin(oldName, newName) {
    const entityKey = state.ctx?.key;
    if (!entityKey) return;
    const list = pinsMap[entityKey];
    if (!Array.isArray(list)) return;
    const idx = list.indexOf(oldName);
    if (idx >= 0) {
      list[idx] = newName;
      storage.set(PINS_STORAGE_KEY, pinsMap);
      pinsVersion++;
    }
  }

  function removePin(fileName) {
    const entityKey = state.ctx?.key;
    if (!entityKey) return;
    const list = pinsMap[entityKey];
    if (!Array.isArray(list)) return;
    const next = list.filter((f) => f !== fileName);
    if (next.length !== list.length) {
      pinsMap[entityKey] = next;
      storage.set(PINS_STORAGE_KEY, pinsMap);
      pinsVersion++;
    }
  }

  function getStats() {
    const items = state.items;
    if (statsCache.items === items && statsCache.pinsVersion === pinsVersion) {
      return statsCache.value;
    }
    let totalMessages = 0;
    let totalBytes = 0;
    let pinnedCount = 0;
    let longCount = 0;
    for (const item of items) {
      totalMessages += item.messageCount || 0;
      totalBytes += item.fileSizeBytes || 0;
      if (isPinned(item.fileName)) pinnedCount++;
      if ((item.messageCount || 0) >= 50) longCount++;
    }
    const value = {
      totalChats: items.length,
      totalMessages,
      totalBytes,
      pinnedCount,
      longCount,
    };
    statsCache = { items, pinsVersion, value };
    return value;
  }

  /**
   * Groups chat files into up to 12 chronological timeline buckets for the Hero Pulse chart.
   */
  function getTimelineBuckets() {
    const items = state.items;
    if (!items.length) return [];
    if (bucketsCache.items === items) return bucketsCache.value;

    // Group by day key (YYYY-MM-DD)
    const dayMap = new Map();
    for (const item of items) {
      const key = formatDayKey(item.timestamp) || 'unknown';
      if (!dayMap.has(key)) {
        dayMap.set(key, { key, count: 0, messages: 0, ts: item.timestamp || 0 });
      }
      const b = dayMap.get(key);
      b.count += 1;
      b.messages += item.messageCount || 0;
      if (item.timestamp > b.ts) b.ts = item.timestamp;
    }

    // If <= 12 distinct days, show days; otherwise bucket by month (YYYY-MM)
    let buckets;
    if (dayMap.size <= 12) {
      buckets = [...dayMap.values()]
        .filter((b) => b.key !== 'unknown')
        .sort((a, b) => a.ts - b.ts)
        .map((b) => ({
          ...b,
          mode: 'day',
          label: b.key.slice(5).replace('-', '.'),
        }));
    } else {
      const monthMap = new Map();
      for (const item of items) {
        const dayKey = formatDayKey(item.timestamp);
        const key = dayKey ? dayKey.slice(0, 7) : 'unknown';
        if (key === 'unknown') continue;
        if (!monthMap.has(key)) {
          monthMap.set(key, { key, count: 0, messages: 0, ts: item.timestamp || 0 });
        }
        const b = monthMap.get(key);
        b.count += 1;
        b.messages += item.messageCount || 0;
        if (item.timestamp > b.ts) b.ts = item.timestamp;
      }
      buckets = [...monthMap.values()]
        .sort((a, b) => a.ts - b.ts)
        .slice(-12)
        .map((b) => ({
          ...b,
          mode: 'month',
          label: b.key.slice(2).replace('-', '.'),
        }));
    }

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    const value = buckets.map((b) => ({
      ...b,
      ratio: b.count / maxCount,
    }));
    bucketsCache = { items, value };
    return value;
  }

  function getVisibleItems() {
    const source = (state.deepSearch && state.query.trim() && Array.isArray(state.deepResults))
      ? state.deepResults
      : state.items;

    // Cheap signature: the list only changes when one of these does
    const sig = [
      state.ctx?.key, itemsVersion, deepVersion,
      state.query, state.filter, state.sort, state.timelineBucket || '', pinsVersion,
    ].join('\u0001');
    if (visibleCache.sig === sig) return visibleCache.value;

    const q = state.query.trim().toLowerCase();
    const fragments = q ? q.split(/\s+/).filter(Boolean) : [];
    const useLocalFilter = fragments.length > 0 && !(state.deepSearch && Array.isArray(state.deepResults));

    let list = source.filter((item) => {
      if (state.filter === 'pinned' && !isPinned(item.fileName)) return false;
      if (state.filter === 'long' && (item.messageCount || 0) < 50) return false;
      if (state.timelineBucket) {
        const dayKey = formatDayKey(item.timestamp);
        if (!dayKey || !dayKey.startsWith(state.timelineBucket)) return false;
      }
      if (useLocalFilter) {
        const hay = `${item.fileName} ${item.preview}`.toLowerCase();
        if (!fragments.every((f) => hay.includes(f))) return false;
      }
      return true;
    });

    // Sort: pinned chats always float to top, then chosen sort order
    list = [...list].sort((a, b) => {
      const pa = isPinned(a.fileName) ? 1 : 0;
      const pb = isPinned(b.fileName) ? 1 : 0;
      if (pa !== pb) return pb - pa;

      switch (state.sort) {
        case 'messages':
          return (b.messageCount - a.messageCount) || (b.timestamp - a.timestamp);
        case 'size':
          return (b.fileSizeBytes - a.fileSizeBytes) || (b.timestamp - a.timestamp);
        case 'name':
          return a.fileName.localeCompare(b.fileName, undefined, { numeric: true, sensitivity: 'base' });
        case 'recent':
        default:
          return b.timestamp - a.timestamp;
      }
    });

    visibleCache = { sig, value: list };
    return list;
  }

  function update(patch, reason = 'update') {
    Object.assign(state, patch);
    if ('items' in patch) itemsVersion++;
    if ('deepResults' in patch) deepVersion++;
    if ('hiddenTags' in patch) LM.textFilter.set(patch.hiddenTags);
    if (
      'sort' in patch ||
      'layout' in patch ||
      'insSubMode' in patch ||
      'colorMode' in patch ||
      'hideScrollbars' in patch ||
      'confirmBeforeSwitch' in patch ||
      'confirmBeforeNewChat' in patch ||
      'confirmBeforeCharacterSwitch' in patch ||
      'rememberBrowsed' in patch ||
      'showSwitchTiming' in patch ||
      'mergeTavernNotices' in patch ||
      'hiddenTags' in patch ||
      'takeoverRename' in patch ||
      'takeoverDelete' in patch ||
      'toolbarExpanded' in patch
    ) {
      persistPrefs();
    }
    if ('takeoverRename' in patch || 'takeoverDelete' in patch) {
      LM.guard?.sync?.();
    }
    emit(reason);
  }

  // Hidden-tag rules must be live before the first chat row is normalised
  LM.textFilter.set(state.hiddenTags);

  return {
    state,
    subscribe,
    emit,
    update,
    getCached,
    setCached,
    isPinned,
    togglePin,
    renamePin,
    removePin,
    getStats,
    getTimelineBuckets,
    getVisibleItems,
  };
})();
