/*!
 * ST LogManager v1.26.16+73576d3e28
 * Built: 2026-12-11T17:21:07.176Z
 * Repo: https://github.com/cone97218-alt/logmanager
 */
(function (globalScope) {
  'use strict';

  const LM = {
    VERSION: "1.26.16",
    BUILD_HASH: "73576d3e28",
    BUILD_TIME: "2026-12-11T17:21:07.176Z",
    REPO: 'cone97218-alt/logmanager',
    BRANCH: 'main',
  };

  // === MODULE: core/env.js ===
  // Environment detection, runtime lifecycle, storage & formatting utilities
  LM.env = (() => {
    const host = (typeof window !== 'undefined' && window.parent && window.parent !== window)
      ? window.parent
      : globalScope;
    const doc = host.document;
    const frame = typeof window !== 'undefined' ? window.frameElement : null;
    const frameDoc = typeof document !== 'undefined' ? document : doc;
    const RUNTIME_KEY = Symbol.for('st-logmanager-runtime-v1');
    const STORAGE_PREFIX = 'st-lm:';

    const storage = {
      get(key, fallback = null) {
        try {
          const raw = host.localStorage?.getItem(STORAGE_PREFIX + key);
          if (raw === null || raw === undefined) return fallback;
          return JSON.parse(raw);
        } catch {
          return fallback;
        }
      },
      set(key, value) {
        try {
          host.localStorage?.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
        } catch {
          // Ignore quota / privacy errors
        }
      },
      remove(key) {
        try {
          host.localStorage?.removeItem(STORAGE_PREFIX + key);
        } catch {}
      },
    };

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function parseFileSizeBytes(sizeStr) {
      if (typeof sizeStr === 'number' && Number.isFinite(sizeStr)) return sizeStr;
      const s = String(sizeStr || '').trim();
      const m = s.match(/^([\d.]+)\s*(b|kb|mb|gb|kib|mib|gib)?$/i);
      if (!m) return 0;
      const val = parseFloat(m[1]);
      const unit = (m[2] || 'b').toLowerCase();
      const mult = {
        b: 1,
        kb: 1024,
        kib: 1024,
        mb: 1024 * 1024,
        mib: 1024 * 1024,
        gb: 1024 * 1024 * 1024,
        gib: 1024 * 1024 * 1024,
      }[unit] || 1;
      return Math.round(val * mult);
    }

    function formatBytes(bytes) {
      const n = Number(bytes) || 0;
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
      if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
      return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    // Resolving getContext() once per chat (thousands of rows) is pure overhead: getContext
    // rebuilds a large object every call, so grab the parser once and reuse it.
    let stTsParser = null;
    function getStTimestampParser() {
      if (stTsParser) return stTsParser;
      try {
        const ctx = host.SillyTavern?.getContext?.();
        if (typeof ctx?.timestampToMoment === 'function') {
          stTsParser = (str) => ctx.timestampToMoment(str);
        }
      } catch {}
      return stTsParser;
    }

    function parseTimestamp(raw) {
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        return raw > 1e12 ? raw : raw * 1000;
      }
      if (!raw) return 0;
      const str = String(raw).trim();
      // Try SillyTavern's timestampToMoment if available
      try {
        const parse = getStTimestampParser();
        if (parse) {
          const m = parse(str);
          if (m && typeof m.isValid === 'function' && m.isValid()) {
            return m.valueOf();
          }
        }
      } catch {}
      // Handle ST's "YYYY-M-D @HHh MMm SSs" format
      const stMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:\s*@?(\d{1,2})h\s*(\d{1,2})m(?:\s*(\d{1,2})s)?)?/);
      if (stMatch) {
        const [, y, mo, d, h = '0', mi = '0', s = '0'] = stMatch;
        return new Date(+y, +mo - 1, +d, +h, +mi, +s).getTime();
      }
      const parsed = Date.parse(str);
      return Number.isFinite(parsed) ? parsed : 0;
    }

    function formatCompactDate(ts) {
      if (!ts) return '—';
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '—';
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const sameYear = d.getFullYear() === now.getFullYear();
      const sameDay = sameYear && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
      if (sameDay) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      if (sameYear) return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
    }

    function formatDayKey(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    function formatCompactNumber(num) {
      const n = Number(num) || 0;
      if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
      if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
      return String(n);
    }

    function debounce(fn, wait = 240) {
      let timer = null;
      const debounced = (...args) => {
        if (timer) host.clearTimeout(timer);
        timer = host.setTimeout(() => {
          timer = null;
          fn(...args);
        }, wait);
      };
      debounced.cancel = () => {
        if (timer) {
          host.clearTimeout(timer);
          timer = null;
        }
      };
      return debounced;
    }

    // Our own toast layer: the tavern's toastr is unstyled relative to the panel and shows
    // up in a different corner, so every message we emit is drawn with our own tokens.
    const TOAST_GLYPHS = {
      success: 'fa-solid fa-circle-check',
      info: 'fa-solid fa-circle-info',
      warning: 'fa-solid fa-triangle-exclamation',
      error: 'fa-solid fa-circle-xmark',
    };
    let toastLayer = null;

    function ensureToastLayer(root) {
      if (toastLayer && toastLayer.isConnected) return toastLayer;
      toastLayer = root.querySelector('[data-lm-part="toasts"]');
      if (!toastLayer) {
        toastLayer = doc.createElement('div');
        toastLayer.className = 'lm-toast-layer';
        toastLayer.setAttribute('data-lm-part', 'toasts');
        root.appendChild(toastLayer);
      }
      return toastLayer;
    }

    function drawToast(root, type, msg) {
      const layer = ensureToastLayer(root);
      const el = doc.createElement('div');
      el.className = `lm-toast is-${type}`;
      const glyph = doc.createElement('i');
      glyph.className = TOAST_GLYPHS[type] || TOAST_GLYPHS.info;
      const text = doc.createElement('span');
      text.className = 'lm-toast-msg';
      text.textContent = String(msg ?? '');
      el.append(glyph, text);
      layer.appendChild(el);
      while (layer.children.length > 3) layer.firstElementChild?.remove();
      const ttl = type === 'error' ? 4200 : 2800;
      host.setTimeout(() => {
        el.classList.add('is-out');
        host.setTimeout(() => el.remove(), 240);
      }, ttl);
    }

    function toast(type, msg, title = 'LogManager') {
      try {
        const root = doc.getElementById('st-lm-root');
        if (root && root.classList.contains('is-open')) {
          drawToast(root, type, msg);
          return;
        }
      } catch {}
      try {
        const t = host.toastr;
        if (t && typeof t[type] === 'function') {
          t[type](msg, title);
          return;
        }
      } catch {}
      console.log(`[LogManager:${type}]`, msg);
    }

    function frameIsAlive() {
      return !frame || (frame.isConnected && frame.contentDocument === frameDoc);
    }

    return {
      host,
      doc,
      frame,
      frameDoc,
      RUNTIME_KEY,
      storage,
      escapeHtml,
      parseFileSizeBytes,
      formatBytes,
      parseTimestamp,
      formatCompactDate,
      formatDayKey,
      formatCompactNumber,
      debounce,
      toast,
      frameIsAlive,
    };
  })();

  // ── Content filter ─────────────────────────────────────────────────────────
  // Users keep reasoning/state blocks inside tags (<think>, <details>, <div class="thought">).
  // Hiding them is a display decision, so it is applied once at the data boundary — previews,
  // peeks, search context AND the full-text index all read filtered text — instead of being
  // patched into every view that happens to render a message.
  LM.textFilter = (() => {
    let sources = [];   // [{ source, flags }] — also handed to the worker, which cannot close over us
    let regexes = [];

    function escapeRe(s) {
      return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /** Accepts `think`, `<think>`, `think, details` and `.thought` shorthands. */
    function parse(input) {
      const out = { tags: [], classes: [] };
      for (const rawEntry of String(input || '').split(/[,，;；\n]+/)) {
        const entry = rawEntry.trim();
        if (!entry) continue;
        if (entry.startsWith('.')) {
          const cls = entry.slice(1).trim();
          if (/^[A-Za-z_-][\w-]*$/.test(cls)) out.classes.push(cls);
          continue;
        }
        const name = entry.replace(/^<\/?/, '').replace(/\s*\/?>$/, '').trim();
        if (/^[A-Za-z][\w:-]*$/.test(name)) out.tags.push(name);
      }
      return out;
    }

    function compile(input) {
      const { tags, classes } = parse(input);
      const specs = [];
      if (tags.length) {
        // <tag …> … </tag>
        const alt = [...new Set(tags)].map(escapeRe).join('|');
        specs.push({ source: `<(${alt})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, flags: 'gi' });
      }
      if (classes.length) {
        // <div class="…thought…"> … </div>  (any element, any tag, quotes required)
        const alt = [...new Set(classes)].map(escapeRe).join('|');
        specs.push({
          source: `<([A-Za-z][\\w:-]*)\\b[^>]*\\bclass\\s*=\\s*("[^"]*\\b(?:${alt})\\b[^"]*"|'[^']*\\b(?:${alt})\\b[^']*')[^>]*>[\\s\\S]*?<\\/\\1\\s*>`,
          flags: 'gi',
        });
      }
      sources = specs;
      regexes = [];
      for (const s of specs) {
        try {
          regexes.push(new RegExp(s.source, s.flags));
        } catch {
          // A pattern that cannot compile is a bug, never a crash
        }
      }
    }

    function strip(text) {
      if (!regexes.length) return text == null ? '' : String(text);
      let s = String(text == null ? '' : text);
      if (s.indexOf('<') === -1) return s;
      for (const re of regexes) {
        re.lastIndex = 0;
        s = s.replace(re, '');
      }
      return s;
    }

    function set(input) {
      compile(input);
    }

    function spec() {
      return sources;
    }

    compile('');
    return { set, strip, spec };
  })();

  // === MODULE: core/chat-text.js ===
  // Pure text helpers for chat bodies — no DOM, no store, no network.
  //
  // The peek worker is generated as a source string, so these functions are also embedded
  // into it with Function.prototype.toString(): they must stay free of any outer-scope
  // reference, otherwise the worker copy would break the moment it is called.
  LM.chatText = (() => {
    /** Split a user query into the lowercased fragments that must all match. */
    function fragments(query) {
      return String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    }

    /**
     * Keep a message readable when it is long: centre the window on the first occurrence of
     * any fragment, and mark both cut ends. A whole message can be hundreds of KB.
     */
    function clipAround(text, frags) {
      const CLIP = 260;
      if (text.length <= CLIP * 2) return text;
      let at = -1;
      const low = text.toLowerCase();
      for (const f of frags) {
        const p = low.indexOf(f);
        if (p >= 0 && (at < 0 || p < at)) at = p;
      }
      if (at < 0) return text.slice(0, CLIP) + '…';
      const start = Math.max(0, at - Math.floor(CLIP / 2));
      const end = Math.min(text.length, start + Math.floor(CLIP * 1.6));
      return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    }

    /**
     * Match floors across a chat and return a few windows around them.
     * `rows` are raw chat rows (anything with a `mes`), so this works on both threads.
     */
    function buildContext(rows, query, radius, maxMatches) {
      const frags = fragments(query);
      const r = Number(radius) || 2;
      const cap = Number(maxMatches) || 3;
      const hits = [];
      let matches = 0;
      for (let i = 0; i < rows.length; i++) {
        const low = String(rows[i].mes).toLowerCase();
        if (frags.length && frags.every((f) => low.includes(f))) {
          matches++;
          if (hits.length < cap) hits.push(i);
        }
      }
      const windows = hits.map((hitIndex) => {
        const from = Math.max(0, hitIndex - r);
        const to = Math.min(rows.length, hitIndex + r + 1);
        const picked = [];
        for (let i = from; i < to; i++) {
          const m = rows[i];
          picked.push({
            floor: i + 1,
            name: String(m.name || (m.is_user ? 'You' : '')),
            hit: i === hitIndex,
            text: i === hitIndex ? clipAround(String(m.mes), frags) : String(m.mes).slice(0, 180),
          });
        }
        return { index: hitIndex, floor: hitIndex + 1, messages: picked };
      });
      return { matches, windows };
    }

    return { fragments, clipAround, buildContext };
  })();

  // === MODULE: core/covers.js ===
  // High-performance per-chat custom cover storage: IndexedDB + Lossless direct Blob (<=2MB) + High-Res WebP fallback + ObjectURL cache
  LM.covers = (() => {
    const { host, doc } = LM.env;
    const DB_NAME = 'st-logmanager-covers-v1';
    const STORE_NAME = 'covers';
    const MAX_DIRECT_BYTES = 2 * 1024 * 1024; // <= 2MB stored 100% lossless as original Blob (preserves GIFs too)
    const MAX_DIM = 1600;                     // Only oversized >2MB photos are gently downscaled to 1600px Retina-crisp
    const QUALITY = 0.92;

    let dbPromise = null;
    const urlCache = new Map(); // key: `${entityKey}::${fileName}` -> string (ObjectURL or remote URL)
    const loadedEntities = new Set();

    function makeKey(entityKey, fileName) {
      return `${entityKey || ''}::${fileName || ''}`;
    }

    function openDb() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        try {
          const req = host.indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        } catch (err) {
          reject(err);
        }
      });
      return dbPromise;
    }

    async function prepareImageBlob(file) {
      // Store original image losslessly when <= 2MB or animated GIF (zero re-encoding quality loss)
      if (file.size <= MAX_DIRECT_BYTES || file.type === 'image/gif') {
        return file;
      }

      const imgUrl = host.URL.createObjectURL(file);
      try {
        const img = await new Promise((resolve, reject) => {
          const el = new host.Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('图片解码失败'));
          el.src = imgUrl;
        });

        const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

        const canvas = doc.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);

        const blob = await new Promise((resolve) => {
          canvas.toBlob((b) => {
            if (b) return resolve(b);
            canvas.toBlob((b2) => resolve(b2), 'image/jpeg', QUALITY);
          }, 'image/webp', QUALITY);
        });
        if (!blob) return file;
        // If re-encoded blob isn't smaller than original, keep original file losslessly
        return blob.size < file.size ? blob : file;
      } finally {
        host.URL.revokeObjectURL(imgUrl);
      }
    }

    async function preloadForEntity(entityKey) {
      if (!entityKey || loadedEntities.has(entityKey)) return;
      loadedEntities.add(entityKey);
      try {
        const db = await openDb();
        const prefix = `${entityKey}::`;
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.openCursor();
          req.onsuccess = () => {
            const cursor = req.result;
            if (!cursor) { resolve(); return; }
            const rec = cursor.value;
            if (rec?.key?.startsWith(prefix) && !urlCache.has(rec.key)) {
              if (rec.kind === 'blob' && rec.blob) {
                urlCache.set(rec.key, host.URL.createObjectURL(rec.blob));
              } else if (rec.kind === 'url' && rec.url) {
                urlCache.set(rec.key, rec.url);
              }
            }
            cursor.continue();
          };
          req.onerror = () => reject(req.error);
        });
      } catch (err) {
        loadedEntities.delete(entityKey);
        console.warn('[LogManager:covers] preload warning:', err);
      }
    }

    function get(entityKey, fileName) {
      return urlCache.get(makeKey(entityKey, fileName)) || '';
    }

    function setCacheUrl(key, nextUrl) {
      const prev = urlCache.get(key);
      if (prev && prev.startsWith('blob:')) {
        try { host.URL.revokeObjectURL(prev); } catch {}
      }
      if (nextUrl) urlCache.set(key, nextUrl);
      else urlCache.delete(key);
    }

    async function setFromFile(entityKey, fileName, file) {
      const blob = await prepareImageBlob(file);
      const key = makeKey(entityKey, fileName);
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ key, kind: 'blob', blob, updatedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const objUrl = host.URL.createObjectURL(blob);
      setCacheUrl(key, objUrl);
      return objUrl;
    }

    async function setFromUrl(entityKey, fileName, url) {
      const clean = String(url || '').trim();
      if (!clean) return remove(entityKey, fileName);
      const key = makeKey(entityKey, fileName);
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ key, kind: 'url', url: clean, updatedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      setCacheUrl(key, clean);
      return clean;
    }

    async function remove(entityKey, fileName) {
      const key = makeKey(entityKey, fileName);
      setCacheUrl(key, '');
      try {
        const db = await openDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {}
    }

    async function rename(entityKey, oldFileName, newFileName) {
      const oldKey = makeKey(entityKey, oldFileName);
      const newKey = makeKey(entityKey, newFileName);
      if (oldKey === newKey) return;
      try {
        const db = await openDb();
        const rec = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(oldKey);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
        if (!rec) return;
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const st = tx.objectStore(STORE_NAME);
          st.put({ ...rec, key: newKey, updatedAt: Date.now() });
          st.delete(oldKey);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        const existingUrl = urlCache.get(oldKey);
        if (existingUrl) {
          urlCache.delete(oldKey);
          urlCache.set(newKey, existingUrl);
        }
      } catch {}
    }

    function destroy() {
      for (const url of urlCache.values()) {
        if (url && url.startsWith('blob:')) {
          try { host.URL.revokeObjectURL(url); } catch {}
        }
      }
      urlCache.clear();
      loadedEntities.clear();
    }

    return {
      preloadForEntity,
      get,
      setFromFile,
      setFromUrl,
      remove,
      rename,
      destroy,
    };
  })();

  // === MODULE: ui/icons.js ===
  // Curated Font Awesome 6 Free icon registry — sleek fa-regular outlines & refined geometric solids, ZERO emojis
  LM.icons = (() => {
    const MAP = {
      // Primary toolbar actions
      newChat: 'fa-solid fa-plus',
      import: 'fa-solid fa-arrow-up-from-bracket',
      backups: 'fa-solid fa-clock-rotate-left',
      batch: 'fa-regular fa-square-check',
      themes: 'fa-regular fa-gem',
      refresh: 'fa-solid fa-rotate',
      hotReload: 'fa-solid fa-bolt',
      close: 'fa-solid fa-xmark',
      more: 'fa-solid fa-ellipsis',
      switchChar: 'fa-regular fa-address-card',

      // Search & filter
      search: 'fa-solid fa-magnifying-glass',
      deepSearch: 'fa-solid fa-book-open-reader',
      warn: 'fa-solid fa-triangle-exclamation',
      clear: 'fa-regular fa-circle-xmark',
      filterAll: 'fa-regular fa-compass',
      filterPinned: 'fa-regular fa-bookmark',
      filterLong: 'fa-regular fa-file-lines',
      statsPulse: 'fa-regular fa-clock',

      // Sort modes
      sortRecent: 'fa-solid fa-arrow-down-wide-short',
      sortMessages: 'fa-solid fa-arrow-down-9-1',
      sortSize: 'fa-regular fa-hard-drive',
      sortName: 'fa-solid fa-arrow-down-a-z',

      // Layout modes
      viewList: 'fa-solid fa-bars-staggered',
      viewGrid: 'fa-solid fa-table-cells-large',
      viewSplit: 'fa-solid fa-table-columns',

      // Card metadata
      messages: 'fa-regular fa-comment',
      fileSize: 'fa-regular fa-hard-drive',
      calendar: 'fa-regular fa-clock',
      activeDot: 'fa-solid fa-circle-dot',
      group: 'fa-solid fa-users',
      character: 'fa-regular fa-compass',
      verified: 'fa-solid fa-certificate',

      // Card actions & bottom sheet
      peek: 'fa-regular fa-eye',
      pin: 'fa-solid fa-thumbtack',
      bookmark: 'fa-regular fa-bookmark',
      bookmarkSolid: 'fa-solid fa-bookmark',
      rename: 'fa-solid fa-pen-nib',
      cover: 'fa-regular fa-image',
      exportJsonl: 'fa-regular fa-file-code',
      exportTxt: 'fa-regular fa-file-lines',
      restore: 'fa-solid fa-rotate-left',
      delete: 'fa-regular fa-trash-can',
      openArrow: 'fa-solid fa-arrow-up-right-from-square',
      chevronRight: 'fa-solid fa-chevron-right',

      // Confirm / inline edit / batch / studio
      check: 'fa-solid fa-check',
      selectAll: 'fa-solid fa-check-double',
      uploadCloud: 'fa-solid fa-cloud-arrow-up',
      plus: 'fa-solid fa-plus',
      luxMode: 'fa-regular fa-moon',
      insMode: 'fa-solid fa-wand-magic-sparkles',
      modeAuto: 'fa-solid fa-circle-half-stroke',
      modeLight: 'fa-solid fa-sun',
      modeDark: 'fa-solid fa-moon',
      empty: 'fa-regular fa-folder-open',
    };

    function render(name, extraClass = '') {
      const cls = MAP[name] || 'fa-regular fa-circle';
      const full = extraClass ? `fa-fw ${cls} ${extraClass}` : `fa-fw ${cls}`;
      return `<i class="${full}" aria-hidden="true"></i>`;
    }

    return { MAP, render };
  })();

  // === MODULE: core/st-bridge.js ===
  // Official SillyTavern API & ESM module bridge
  LM.bridge = (() => {
    const { host, doc, parseTimestamp, parseFileSizeBytes } = LM.env;
    let modulesPromise = null;
    const peekCache = new Map();
    const PEEK_CACHE_MAX = 24;
  
    function getContext() {
      try {
        return host.SillyTavern?.getContext?.() || null;
      } catch {
        return null;
      }
    }
  
    function getModules() {
      if (!modulesPromise) {
        const importer = host.Function('p', 'return import(new URL(p, location.href).href)');
        modulesPromise = Promise.all([
          importer('/script.js').catch(() => null),
          importer('/scripts/group-chats.js').catch(() => null),
          importer('/scripts/chat-backups.js').catch(() => null),
        ]).catch((err) => {
          modulesPromise = null;
          throw err;
        });
      }
      return modulesPromise;
    }
  
    async function getRequestHeaders() {
      const ctx = getContext();
      if (typeof ctx?.getRequestHeaders === 'function') return ctx.getRequestHeaders();
      if (typeof host.getRequestHeaders === 'function') return host.getRequestHeaders();
      const headers = { 'Content-Type': 'application/json' };
      try {
        const res = await host.fetch('/csrf-token');
        if (res.ok) {
          const data = await res.json();
          if (data?.token) headers['X-CSRF-Token'] = data.token;
        }
      } catch {}
      return headers;
    }
  
    // ── Tavern persona notices ────────────────────────────────────────────────
    // Whenever a chat/character loads, SillyTavern fires its own toast:
    //   "Persona Auto Selected — Your messages will now be sent as <name>"
    // gated by power_user.persona_show_notifications. During our own jump we mute it
    // and report the same fact inside our single switcher toast instead.
    let personaNoticeToken = 0;
  
    // Personas are identified by avatar id, never by display name — several personas can
    // share one name, and comparing names then silently reports "nothing changed".
    let personaAvatarCache = '';
    let personaTrackingBound = false;
  
    function bindPersonaTracking() {
      if (personaTrackingBound) return;
      personaTrackingBound = true;
      try {
        getContext()?.eventSource?.on?.('persona_changed', (avatar) => {
          if (typeof avatar === 'string' && avatar) personaAvatarCache = avatar;
        });
      } catch {}
    }
  
    /** Current persona: avatar id + display name. */
    function currentPersona() {
      bindPersonaTracking();
      let avatar = '';
      try {
        avatar = doc.querySelector('#user_avatar_block .avatar-container.selected')?.getAttribute('data-avatar-id') || '';
      } catch {}
      if (!avatar) avatar = personaAvatarCache;
      const name = personaNameFor(avatar) || String(getContext()?.name1 || '');
      return { avatar, name };
    }
  
    function personaAvatarUrl(avatar) {
      if (!avatar) return '';
      try {
        const ctx = getContext();
        return typeof ctx?.getThumbnailUrl === 'function'
          ? ctx.getThumbnailUrl('persona', avatar)
          : `/thumbnail?type=persona&file=${encodeURIComponent(avatar)}`;
      } catch {
        return '';
      }
    }
  
    function personaState() {
      const persona = currentPersona();
      const pu = getContext()?.powerUserSettings;
      return {
        avatar: persona.avatar,
        name: persona.name,
        enabled: pu ? pu.persona_show_notifications !== false : true,
      };
    }
  
    /** Mute the tavern's persona toast for a few seconds, then put the user's own setting back. */
    function mutePersonaNotice(ms = 6000) {
      const ctx = getContext();
      const pu = ctx?.powerUserSettings;
      if (!pu || pu.persona_show_notifications === false) return false;
      pu.persona_show_notifications = false;
      try { ctx.saveSettingsDebounced?.(); } catch {}
      const token = ++personaNoticeToken;
      host.setTimeout(() => {
        if (token !== personaNoticeToken) return;
        pu.persona_show_notifications = true;
        try { ctx.saveSettingsDebounced?.(); } catch {}
      }, ms);
      return true;
    }
  
    /**
     * Which persona avatar the tavern is about to switch to, when that is knowable up front:
     * exactly one persona is connected to the target character/group. Returns '' when the
     * tavern may pick something else (several connections, default persona), because a wrong
     * guess shown mid-jump is worse than showing nothing.
     */
    function predictPersonaAvatarFor(entity) {
      const pu = getContext()?.powerUserSettings;
      if (!pu || !entity) return '';
      const key = entity.kind === 'group' ? String(entity.groupId ?? '') : String(entity.avatarId || '');
      if (!key) return '';
      const descriptions = pu.persona_descriptions || {};
      const connected = Object.entries(descriptions)
        .filter(([, d]) => Array.isArray(d?.connections) && d.connections.some((c) => String(c?.id) === key))
        .map(([avatar]) => avatar);
      return connected.length === 1 ? connected[0] : '';
    }
  
    /** Display name of a persona avatar id. */
    function personaNameFor(avatar) {
      if (!avatar) return '';
      const pu = getContext()?.powerUserSettings;
      return String(pu?.personas?.[avatar] || String(avatar).replace(/\.[^.]+$/, ''));
    }
  
    function getActiveContext() {
      const ctx = getContext();
      if (!ctx) return { valid: false };
  
      const groupId = ctx.groupId || null;
      if (groupId) {
        const group = (ctx.groups || []).find((g) => String(g.id) === String(groupId)) || null;
        if (!group) return { valid: false };
        const avatarUrl = group.avatar_url || '';
        return {
          valid: true,
          isGroup: true,
          key: `group:${group.id}`,
          groupId: group.id,
          group,
          characterId: null,
          avatarId: null,
          avatarUrl,
          hdAvatarUrl: avatarUrl,
          name: group.name || 'Group Chat',
          currentChat: group.chat_id || '',
        };
      }
  
      const chid = ctx.characterId;
      const char = chid !== undefined && chid !== null ? ctx.characters?.[chid] : null;
      if (!char) return { valid: false };
  
      const avatarId = char.avatar || '';
      const thumbUrl = typeof ctx.getThumbnailUrl === 'function'
        ? ctx.getThumbnailUrl('avatar', avatarId)
        : (avatarId ? `/thumbnail?type=avatar&file=${encodeURIComponent(avatarId)}` : '');
  
      let hdUrl = '';
      try {
        hdUrl = globalThis.TavernHelper?.getCharAvatarPath?.(avatarId, true)
          || host.TavernHelper?.getCharAvatarPath?.(avatarId, true)
          || '';
      } catch {}
      if (!hdUrl && avatarId) {
        hdUrl = `/characters/${encodeURIComponent(avatarId)}`;
      }
  
      return {
        valid: true,
        isGroup: false,
        key: `char:${avatarId || chid}`,
        groupId: null,
        group: null,
        characterId: chid,
        avatarId,
        avatarUrl: thumbUrl || hdUrl,
        hdAvatarUrl: hdUrl || thumbUrl,
        name: char.name || 'Character',
        currentChat: char.chat || '',
      };
    }
  
    /**
     * Flat list of every character / group in the tavern, for the cross-entity switcher.
     * Pure in-memory read (ctx.characters / ctx.groups) — zero network, zero disk scan.
     */
    function listEntities() {
      const ctx = getContext();
      if (!ctx) return [];
      const out = [];
      const chars = Array.isArray(ctx.characters) ? ctx.characters : [];
      chars.forEach((c, idx) => {
        if (!c) return;
        const avatarId = c.avatar || '';
        const thumb = typeof ctx.getThumbnailUrl === 'function'
          ? ctx.getThumbnailUrl('avatar', avatarId)
          : (avatarId ? `/thumbnail?type=avatar&file=${encodeURIComponent(avatarId)}` : '');
        let hd = '';
        try {
          hd = globalThis.TavernHelper?.getCharAvatarPath?.(avatarId, true)
            || host.TavernHelper?.getCharAvatarPath?.(avatarId, true)
            || '';
        } catch {}
        if (!hd && avatarId) hd = `/characters/${encodeURIComponent(avatarId)}`;
        out.push({
          key: `char:${avatarId || idx}`,
          kind: 'char',
          charIndex: idx,
          avatarId,
          groupId: null,
          name: c.name || 'Character',
          avatarUrl: thumb || hd,
          hdAvatarUrl: hd || thumb,
          lastChat: c.chat || '',
          tags: Array.isArray(c.tags) ? c.tags.filter(Boolean).slice(0, 3) : [],
          memberCount: 0,
          fav: c.fav === true || c.fav === 'true',
          raw: c,
        });
      });
      const groups = Array.isArray(ctx.groups) ? ctx.groups : [];
      groups.forEach((g) => {
        if (!g || g.id === undefined || g.id === null) return;
        const url = g.avatar_url || '';
        out.push({
          key: `group:${g.id}`,
          kind: 'group',
          charIndex: null,
          avatarId: null,
          groupId: g.id,
          name: g.name || 'Group',
          avatarUrl: url,
          hdAvatarUrl: url,
          lastChat: g.chat_id || '',
          tags: [],
          memberCount: Array.isArray(g.members) ? g.members.length : 0,
          fav: false,
          raw: g,
        });
      });
      return out;
    }
  
    /** Build an activeCtx-shaped object for an entity without touching the live session. */
    function contextForEntity(entity) {
      if (!entity) return { valid: false };
      return {
        valid: true,
        isGroup: entity.kind === 'group',
        key: entity.key,
        groupId: entity.groupId,
        group: null,
        characterId: entity.charIndex,
        avatarId: entity.avatarId,
        avatarUrl: entity.avatarUrl,
        hdAvatarUrl: entity.hdAvatarUrl,
        name: entity.name,
        currentChat: entity.lastChat || '',
      };
    }
  
    /**
     * Make `entity` the live SillyTavern character.
     * When `chatFile` is given we preset the character's chat id BEFORE selecting it, so the
     * tavern's own getChat() loads that very chat in the same pass. Without this the tavern
     * loads the character's default chat first and we immediately throw it away to load
     * another one — the single biggest cost of a cross-character jump.
     */
    async function switchToEntity(entity, { chatFile = '' } = {}) {
      if (!entity) return false;
      const target = normalizeChatId(chatFile);
      if (entity.kind === 'group') {
        await openChat(contextForEntity(entity), target || entity.lastChat || '');
        return true;
      }
      const ctx = getContext();
      if (!ctx?.characters) throw new Error('无法读取角色列表');
      if (target) {
        try {
          const char = ctx.characters[entity.charIndex];
          if (char) char.chat = target;
        } catch {}
      }
      const [app] = await getModules();
      if (typeof app?.selectCharacterById === 'function') {
        await app.selectCharacterById(entity.charIndex, { switchMenu: false });
        return true;
      }
      if (typeof ctx.selectCharacterById === 'function') {
        await ctx.selectCharacterById(entity.charIndex, { switchMenu: false });
        return true;
      }
      throw new Error('当前酒馆版本不支持切换角色');
    }
  
    /** Live SillyTavern sort settings — the very object ST's own character panel mutates. */
    function getSortSettings() {
      const pu = getContext()?.powerUserSettings;
      if (!pu) return null;
      return {
        field: pu.sort_field || '',
        order: pu.sort_order || 'asc',
        rule: pu.sort_rule || '',
      };
    }
  
    /** chid order of the characters ST actually rendered (only the visible page, enough for direction). */
    function renderedCharOrder() {
      try {
        const ids = [];
        doc.querySelectorAll('#rm_print_characters_block .character_select').forEach((node) => {
          const id = Number(node.getAttribute('chid'));
          if (Number.isInteger(id)) ids.push(id);
        });
        return ids;
      } catch {
        return [];
      }
    }
  
    /**
     * Order entities exactly like the tavern: mirror ST's compareFunc, then calibrate the
     * direction against what ST actually rendered so a different build can never flip it.
     */
    function sortEntitiesLikeSt(list) {
      const arr = [...(list || [])];
      const settings = getSortSettings();
      // No settings readable, or the tavern itself is not sorting → keep its own order
      if (!settings || !settings.field) return arr;
  
      const { field, order, rule } = settings;
  
      // ST reshuffles on every reprint; we reshuffle on every picker open
      if (order === 'random') {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      }
  
      const read = (entity) => {
        const raw = entity.raw || {};
        // Missing dates resolve to moment.invalid() in ST, i.e. "equal to everything"
        if (field === 'create_date' || field === 'date_added') {
          const ts = parseTimestamp(raw[field]);
          return ts > 0 ? ts : NaN;
        }
        const v = raw[field];
        return v === undefined || v === null ? NaN : v;
      };
  
      const base = (x, y) => {
        const a = read(x);
        const b = read(y);
        if (Number.isNaN(a) || Number.isNaN(b)) return 0;
        // create_date/date_added are plain timestamps: asc = oldest first (ST's "Oldest")
        if (field === 'create_date' || field === 'date_added') return a - b;
        if (rule === 'boolean') {
          const at = a === true || a === 'true';
          const bt = b === true || b === 'true';
          if (at) return 1;
          if (bt) return -1;
          if (a && !b) return -1;
          if (!a && b) return 1;
          if (a === b) return 0;
          return a < b ? -1 : 1;
        }
        if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b);
        return a - b;
      };
  
      const ascending = order === 'asc';
      arr.sort((x, y) => (ascending ? base(x, y) : base(y, x)));
  
      // Calibration: if ST rendered the same characters in the mirrored order, this build's
      // sort_order semantics are the other way round — follow what the user actually sees.
      const rendered = renderedCharOrder();
      if (rendered.length >= 3) {
        const pos = new Map();
        arr.forEach((entity, i) => {
          if (entity.kind === 'char') pos.set(entity.charIndex, i);
        });
        let up = 0;
        let down = 0;
        for (let i = 1; i < rendered.length; i++) {
          const a = pos.get(rendered[i - 1]);
          const b = pos.get(rendered[i]);
          if (a === undefined || b === undefined) continue;
          if (a < b) up++;
          else if (a > b) down++;
        }
        if (down > 0 && up === 0) arr.sort((x, y) => (ascending ? base(y, x) : base(x, y)));
      }
  
      return arr;
    }
  
    function normalizeChatRow(raw) {
      const fileName = String(raw?.file_name || raw?.file_id || '').replace(/\.jsonl$/i, '').trim();
      const lastMesRaw = raw?.last_mes ?? '';
      const timestamp = parseTimestamp(lastMesRaw);
      const fileSizeStr = String(raw?.file_size || '').trim();
      const fileSizeBytes = parseFileSizeBytes(fileSizeStr);
      const messageCount = Number(raw?.message_count ?? raw?.chat_items ?? 0) || 0;
      const previewRaw = String(raw?.preview_message ?? raw?.mes ?? '').trim().slice(0, 600);
      const preview = LM.textFilter.strip(previewRaw).trim();
  
      return {
        fileName,
        fileSizeStr: fileSizeStr || LM.env.formatBytes(fileSizeBytes),
        fileSizeBytes,
        messageCount,
        lastMesRaw,
        timestamp,
        preview,
        previewRaw,
      };
    }
  
    async function fetchChats(activeCtx, { query = '', signal } = {}) {
      if (!activeCtx?.valid) return [];
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/chats/search', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: query || '',
          avatar_url: activeCtx.isGroup ? null : activeCtx.avatarId,
          group_id: activeCtx.isGroup ? activeCtx.groupId : null,
        }),
        signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : Object.values(data || {});
      return list
        .map(normalizeChatRow)
        .filter((item) => item.fileName)
        .sort((a, b) => b.timestamp - a.timestamp);
    }
  
    /**
     * SillyTavern stores an active chat id WITHOUT the .jsonl suffix, and every chat
     * endpoint appends ".jsonl" itself. Passing an imported name straight through would
     * set characters[chid].chat to "x.jsonl" and then ask the server for "x.jsonl.jsonl",
     * which silently loads an empty chat and leaves the tavern on a non-existent chat id.
     */
    function normalizeChatId(name) {
      return String(name || '').trim().replace(/\.jsonl$/i, '');
    }
  
    async function openChat(activeCtx, fileName) {
      if (!activeCtx?.valid || !fileName) return;
      fileName = normalizeChatId(fileName);
      const ctx = getContext();
      const [app, groupChats] = await getModules();
      if (activeCtx.isGroup) {
        if (typeof groupChats?.openGroupChat === 'function') {
          await groupChats.openGroupChat(activeCtx.groupId, fileName);
        } else if (typeof ctx?.openGroupChat === 'function') {
          await ctx.openGroupChat(activeCtx.groupId, fileName);
        }
      } else {
        if (typeof ctx?.openCharacterChat === 'function') {
          await ctx.openCharacterChat(fileName);
        } else if (typeof app?.openCharacterChat === 'function') {
          await app.openCharacterChat(fileName);
        }
      }
    }
  
    async function renameChat(activeCtx, oldFileName, newFileName) {
      if (!activeCtx?.valid) throw new Error('No active context');
      const trimmed = String(newFileName || '').trim();
      if (!trimmed || trimmed === oldFileName) return { ok: false, fileName: oldFileName };
  
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/chats/rename', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          is_group: Boolean(activeCtx.isGroup),
          avatar_url: activeCtx.isGroup ? undefined : activeCtx.avatarId,
          original_file: `${oldFileName}.jsonl`,
          renamed_file: `${trimmed}.jsonl`,
        }),
      });
      if (!res.ok) throw new Error(`Rename failed (${res.status})`);
      const data = await res.json();
      if (!data?.ok) throw new Error(data?.message || 'Rename failed');
      const finalName = data.sanitizedFileName || trimmed;
  
      const [app, groupChats] = await getModules();
      if (activeCtx.isGroup) {
        if (typeof groupChats?.renameGroupChat === 'function') {
          await groupChats.renameGroupChat(activeCtx.groupId, oldFileName, finalName);
        }
      } else if (activeCtx.currentChat === oldFileName) {
        if (typeof app?.updateRemoteChatName === 'function') {
          await app.updateRemoteChatName(activeCtx.characterId, finalName);
        }
      }
  
      // Update peek cache key if present
      const oldKey = `${activeCtx.key}::${oldFileName}`;
      if (peekCache.has(oldKey)) {
        const cached = peekCache.get(oldKey);
        peekCache.delete(oldKey);
        peekCache.set(`${activeCtx.key}::${finalName}`, cached);
      }
  
      return { ok: true, fileName: finalName };
    }
  
    async function deleteChatDirectApi(activeCtx, fileName, headers) {
      if (activeCtx.isGroup) {
        const res = await host.fetch('/api/chats/group/delete', {
          method: 'POST',
          headers,
          body: JSON.stringify({ id: fileName }),
        });
        if (!res.ok) throw new Error(`Group delete failed (${res.status})`);
        // Keep ST in-memory group chat list in sync without triggering full UI reload
        try {
          const ctx = getContext();
          const grp = ctx?.groups?.find?.((g) => String(g.id) === String(activeCtx.groupId));
          if (grp && Array.isArray(grp.chats)) {
            const idx = grp.chats.indexOf(fileName);
            if (idx !== -1) grp.chats.splice(idx, 1);
          }
        } catch {}
      } else {
        const res = await host.fetch('/api/chats/delete', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            chatfile: `${fileName}.jsonl`,
            avatar_url: activeCtx.avatarId,
          }),
        });
        if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      }
      peekCache.delete(`${activeCtx.key}::${fileName}`);
      return true;
    }
  
    async function deleteChat(activeCtx, fileName) {
      if (!activeCtx?.valid) throw new Error('No active context');
      const isCurrent = fileName === activeCtx.currentChat;
  
      // Fast path: non-current chats can be deleted directly via API with zero ST UI reload / race condition
      if (!isCurrent) {
        const headers = await getRequestHeaders();
        return deleteChatDirectApi(activeCtx, fileName, headers);
      }
  
      const [app, groupChats] = await getModules();
      if (activeCtx.isGroup) {
        if (typeof groupChats?.deleteGroupChatByName === 'function') {
          await groupChats.deleteGroupChatByName(activeCtx.groupId, fileName);
        } else {
          const headers = await getRequestHeaders();
          await deleteChatDirectApi(activeCtx, fileName, headers);
        }
      } else {
        if (typeof app?.deleteCharacterChatByName === 'function') {
          await app.deleteCharacterChatByName(String(activeCtx.characterId), fileName);
        } else {
          const headers = await getRequestHeaders();
          await deleteChatDirectApi(activeCtx, fileName, headers);
        }
      }
  
      peekCache.delete(`${activeCtx.key}::${fileName}`);
      return true;
    }
  
    async function deleteChatsBatch(activeCtx, fileNames) {
      if (!activeCtx?.valid) throw new Error('No active context');
      const unique = [...new Set((fileNames || []).filter(Boolean))];
      if (!unique.length) return { succeeded: [], failed: [] };
  
      const headers = await getRequestHeaders();
      // The caller may pass a stale ctx (it was fetched before an async step) — trust the live tavern
      const live = getActiveContext();
      const currentId = (live.valid && live.key === activeCtx.key)
        ? live.currentChat
        : activeCtx.currentChat;
      const effectiveCtx = { ...activeCtx, currentChat: currentId };
      const nonCurrent = unique.filter((f) => f !== currentId);
      const hasCurrent = Boolean(currentId) && unique.includes(currentId);
  
      const succeeded = [];
      const failed = [];
  
      // Delete all non-current chats concurrently in chunks (each call is a 5ms local round trip)
      const CONCURRENCY = 8;
      for (let i = 0; i < nonCurrent.length; i += CONCURRENCY) {
        const chunk = nonCurrent.slice(i, i + CONCURRENCY);
        const results = await Promise.allSettled(
          chunk.map((f) => deleteChatDirectApi(activeCtx, f, headers).then(() => f))
        );
        results.forEach((r, idx) => {
          if (r.status === 'fulfilled') {
            succeeded.push(chunk[idx]);
          } else {
            failed.push({ fileName: chunk[idx], error: r.reason });
          }
        });
      }
  
      // Delete the active/current chat LAST (once) so ST switches chat cleanly without racing other deletes
      if (hasCurrent) {
        try {
          await deleteChat(effectiveCtx, currentId);
          succeeded.push(currentId);
        } catch (err) {
          failed.push({ fileName: currentId, error: err });
        }
      }
  
      return { succeeded, failed };
    }
  
    async function exportChat(activeCtx, fileName, format = 'jsonl') {
      if (!activeCtx?.valid) throw new Error('No active context');
      const [app] = await getModules();
      if (typeof app?.saveChatConditional === 'function') {
        await app.saveChatConditional();
      }
      const headers = await getRequestHeaders();
      const exportFileName = `${fileName}.${format}`;
      const res = await host.fetch('/api/chats/export', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          is_group: Boolean(activeCtx.isGroup),
          avatar_url: activeCtx.isGroup ? undefined : activeCtx.avatarId,
          file: `${fileName}.jsonl`,
          exportfilename: exportFileName,
          format,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || `Export failed (${res.status})`);
  
      const mime = format === 'txt' ? 'text/plain;charset=utf-8' : 'application/octet-stream';
      const blob = new host.Blob([data.result], { type: mime });
      const url = host.URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = exportFileName;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      host.setTimeout(() => host.URL.revokeObjectURL(url), 1000);
      return true;
    }
  
    async function importChats(activeCtx, fileList) {
      if (!activeCtx?.valid || !fileList?.length) return [];
      const headers = await getRequestHeaders();
      // Remove Content-Type so browser sets multipart boundary automatically
      const uploadHeaders = { ...headers };
      delete uploadHeaders['Content-Type'];
      delete uploadHeaders['content-type'];
  
      const endpoint = activeCtx.isGroup ? '/api/chats/group/import' : '/api/chats/import';
      const imported = [];
  
      for (const file of Array.from(fileList)) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jsonl';
        const fd = new host.FormData();
        fd.append('avatar', file);
        fd.append('file_type', ext);
        if (activeCtx.isGroup) {
          fd.append('group_id', String(activeCtx.groupId));
        } else {
          fd.append('avatar_url', activeCtx.avatarId);
          fd.append('character_name', activeCtx.name);
          // ST's /api/chats/import sanitizes user_name — omitting it throws a 500 on 1.19.x
          fd.append('user_name', getContext()?.name1 || 'User');
        }
  
        const res = await host.fetch(endpoint, {
          method: 'POST',
          headers: uploadHeaders,
          body: fd,
        });
        if (!res.ok) throw new Error(`Import failed for ${file.name}`);
        const data = await res.json();
        if (Array.isArray(data?.fileNames)) {
          imported.push(...data.fileNames.map(normalizeChatId).filter(Boolean));
        } else if (data?.res) {
          imported.push(normalizeChatId(String(data.res)));
        }
      }
      return imported;
    }
  
    async function createNewChat() {
      const [app] = await getModules();
      if (typeof app?.doNewChat === 'function') {
        await app.doNewChat({ deleteCurrentChat: false });
        return true;
      }
      const nativeBtn = doc.getElementById('newChatFromManageScreenButton');
      if (nativeBtn) {
        nativeBtn.click();
        return true;
      }
      return false;
    }
  
    async function fetchBackups(signal) {
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/backups/chat/get', {
        method: 'POST',
        headers,
        signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();
      if (!Array.isArray(list)) return [];
      return list
        .map((b) => ({
          fileName: String(b?.file_name || '').trim(),
          fileSizeStr: String(b?.file_size || '').trim(),
          fileSizeBytes: parseFileSizeBytes(b?.file_size),
          messageCount: Number(b?.chat_items ?? 0) || 0,
          lastMesRaw: b?.last_mes ?? '',
          timestamp: parseTimestamp(b?.last_mes),
        }))
        .filter((b) => b.fileName)
        .sort((a, b) => b.timestamp - a.timestamp);
    }
  
    async function downloadBackupText(name) {
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/backups/chat/download', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error(`Download backup failed (${res.status})`);
      return res.text();
    }
  
    async function peekBackupMessages(name, limit = 8) {
      const text = await downloadBackupText(name);
      const messages = [];
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try {
          const row = JSON.parse(line);
          if (row && typeof row.mes === 'string') {
            messages.push({
              name: row.name || (row.is_user ? 'You' : 'AI'),
              isUser: Boolean(row.is_user),
              sendDate: row.send_date || '',
              mes: LM.textFilter.strip(row.mes).trim(),
            });
          }
        } catch {}
      }
      return {
        total: messages.length,
        messages: messages.slice(-limit),
      };
    }
  
    async function downloadBackupFile(name) {
      const text = await downloadBackupText(name);
      const blob = new host.Blob([text], { type: 'application/octet-stream' });
      const url = host.URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = name;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      host.setTimeout(() => host.URL.revokeObjectURL(url), 1000);
      return true;
    }
  
    async function restoreBackup(activeCtx, name) {
      if (!activeCtx?.valid) throw new Error('请先选择一个角色或群组');
      const text = await downloadBackupText(name);
      const file = new host.File([text], name, { type: 'application/octet-stream' });
      return importChats(activeCtx, [file]);
    }
  
    async function deleteBackup(name) {
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/backups/chat/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error(`Delete backup failed (${res.status})`);
      return true;
    }
  
    /**
     * A 3000-message chat is a ~2-5MB JSON payload; parsing it on the main thread freezes
     * the UI for 200-800ms. Parse it in a blob worker instead and post back only the tail.
     * Falls back to the main thread when workers are unavailable.
     */
    let peekWorker = null;
    let peekWorkerUrl = null;
    let peekSeq = 0;
    // One 200KB message is enough to bloat the DOM by hundreds of KB; a peek only needs the opening
    const PEEK_TEXT_MAX = 2000;
  
    function clampText(text) {
      const s = String(text || '').trim();
      return s.length > PEEK_TEXT_MAX ? `${s.slice(0, PEEK_TEXT_MAX)}…` : s;
    }
  
    /**
     * Resolve a path the way the page itself would. `new URL(path, location.href)` drops
     * everything after the origin for an absolute path, which breaks any install that is
     * mounted under a sub-path or wrapped by a proxy — an anchor keeps the document base.
     */
    function resolveAbsUrl(url) {
      try {
        const a = doc.createElement('a');
        a.href = String(url);
        const href = a.href;
        if (!/^https?:/i.test(href)) return null;
        return href;
      } catch {
        return null;
      }
    }
  
    /**
     * Pure text helpers, also embedded into the worker source below: they must stay free of
     * any outer-scope reference so `String(fn)` keeps working inside the blob worker.
     */
    const { clipAround, buildContext } = LM.chatText;
  
    function getPeekWorker() {
      if (peekWorker) return peekWorker;
      if (typeof host.Worker !== 'function' || typeof host.Blob !== 'function') return null;
      const src = `
        const MAX = ${PEEK_TEXT_MAX};
        // Long messages are clipped around the interesting part so a context panel never
        // ships a 200KB wall of text back to the main thread.
        ${clipAround.toString()}
        ${buildContext.toString()}
        async function readChat(res) {
          const text = await res.text();
          let rows;
          try {
            rows = JSON.parse(text);
          } catch {
            // A proxy / captive portal / login page answers with HTML and status 200, so the
            // real reason has to travel in the error message or it is undebuggable.
            const type = (res.headers.get('content-type') || 'unknown').split(';')[0];
            throw new Error('响应不是 JSON（' + res.status + ' · ' + type + ' · ' + text.slice(0, 40).replace(/\\s+/g, ' ') + '）');
          }
          // The endpoint answers with an object instead of a list when the request is
          // refused (unknown chat folder, bad avatar, server error). Treat it as a failure:
          // reporting "no messages" would quietly turn the index into file names only.
          if (!Array.isArray(rows)) throw new Error('响应不是聊天记录');
          return rows;
        }
        self.onmessage = async (ev) => {
          const { id, url, headers, body, limit, op, query, radius, maxMatches, hide } = ev.data;
          try {
            const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), credentials: 'include' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const list = await readChat(res);
            // The first row is the chat header; it may carry a chat-bound persona
            const persona = String((list[0] && list[0].chat_metadata && list[0].chat_metadata.persona) || '');
            const messages = list.filter((m) => m && typeof m.mes === 'string');
            // Hide configured tag blocks before anything is measured or lowercased, so a
            // hidden phrase can never match a search or show up in a preview either.
            if (Array.isArray(hide) && hide.length) {
              const hiders = [];
              for (const spec of hide) {
                try { hiders.push(new RegExp(spec.source, spec.flags)); } catch {}
              }
              if (hiders.length) {
                for (let i = 0; i < messages.length; i++) {
                  let text = String(messages[i].mes);
                  if (text.indexOf('<') === -1) continue;
                  for (const re of hiders) text = text.replace(re, '');
                  messages[i].mes = text;
                }
              }
            }
            if (op === 'text') {
              // Whole chat, lowercased once, so later searches only scan plain text
              let text = '';
              for (let i = 0; i < messages.length; i++) {
                text += String(messages[i].mes).toLowerCase() + '\\n';
              }
              self.postMessage({ id, ok: true, text, count: messages.length, persona });
              return;
            }
            if (op === 'ctx') {
              // Locate the matches, then return only a few windows around them: the whole
              // chat never leaves the worker.
              const built = buildContext(messages, query, radius, maxMatches);
              self.postMessage({ id, ok: true, matches: built.matches, windows: built.windows, total: messages.length, persona });
              return;
            }
            const tail = limit > 0 ? messages.slice(-limit).map((m) => {
              const text = String(m.mes).trim();
              return {
                name: m.name || (m.is_user ? 'You' : ''),
                isUser: Boolean(m.is_user),
                sendDate: m.send_date || '',
                mes: text.length > MAX ? text.slice(0, MAX) + '…' : text,
              };
            }) : [];
            self.postMessage({ id, ok: true, total: messages.length, messages: tail, persona });
          } catch (err) {
            self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
          }
        };`;
      try {
        peekWorkerUrl = host.URL.createObjectURL(new host.Blob([src], { type: 'text/javascript' }));
        peekWorker = new host.Worker(peekWorkerUrl);
        // A worker that throws outside the handler is dead for good; drop the reference so
        // the next call builds a fresh one instead of waiting for a reply that never comes.
        peekWorker.addEventListener('error', disposePeekWorker);
        peekWorker.addEventListener('messageerror', disposePeekWorker);
        return peekWorker;
      } catch {
        disposePeekWorker();
        return null;
      }
    }
  
    /** Terminate and release the shared worker (hot-reload, or a wedged worker). */
    function disposePeekWorker() {
      const worker = peekWorker;
      const url = peekWorkerUrl;
      peekWorker = null;
      peekWorkerUrl = null;
      try { worker?.terminate(); } catch {}
      try { if (url) host.URL.revokeObjectURL(url); } catch {}
    }
  
    function peekViaWorker(url, headers, body, limit, op = 'peek', extra = null) {
      return new Promise((resolve, reject) => {
        const worker = getPeekWorker();
        if (!worker) { reject(new Error('no-worker')); return; }
        // A blob worker resolves relative URLs against "about:blank", so it needs an
        // absolute one — resolved the way the page resolves it, sub-path included
        const absUrl = resolveAbsUrl(url);
        if (!absUrl) { reject(new Error('bad-url')); return; }
        const id = ++peekSeq;
        const timer = host.setTimeout(() => {
          cleanup();
          // No reply in 20 s: the worker is wedged (or the file is enormous on a slow link).
          // Retire it so the retry on the main thread is not queued behind a dead worker.
          disposePeekWorker();
          reject(new Error('worker-timeout'));
        }, 20000);
        const onMessage = (ev) => {
          if (!ev.data || ev.data.id !== id) return;
          cleanup();
          if (ev.data.ok) {
            resolve({
              total: ev.data.total,
              messages: ev.data.messages,
              persona: ev.data.persona || '',
              text: ev.data.text || '',
              matches: ev.data.matches || 0,
              windows: ev.data.windows || [],
            });
          } else {
            reject(new Error(ev.data.error));
          }
        };
        function cleanup() {
          host.clearTimeout(timer);
          worker.removeEventListener('message', onMessage);
        }
        worker.addEventListener('message', onMessage);
        worker.postMessage({
          id,
          url: absUrl,
          headers,
          body,
          limit,
          op,
          hide: LM.textFilter.spec(),
          ...(extra || {}),
        });
      });
    }
  
    /**
     * The one place that knows how to address a chat file. Character chats are keyed by the
     * owner's avatar directory, group chats by id — keep that rule in a single spot so every
     * reader (peek, text, context, persona) cannot drift apart.
     */
    function chatRequest(activeCtx, fileName) {
      return activeCtx.isGroup
        ? { url: '/api/chats/group/get', body: { id: fileName } }
        : {
          url: '/api/chats/get',
          body: { ch_name: activeCtx.name, file_name: fileName, avatar_url: activeCtx.avatarId },
        };
    }
  
    /**
     * Full plain text of one chat, parsed off the main thread — the deep-search index input.
     *
     * A worker that answers with an empty body, times out, or is blocked by the browser's
     * CSP must NOT be reported as "this chat has no text": that silently turns the whole
     * index into file names only. Retry on the main thread, and when that fails too throw,
     * so the caller can mark the entry as unreadable instead of empty.
     */
    async function fetchChatText(activeCtx, fileName) {
      if (!activeCtx?.valid || !fileName) return '';
      const headers = await getRequestHeaders();
      const { url, body } = chatRequest(activeCtx, fileName);
      let workerError = null;
      try {
        const res = await peekViaWorker(url, headers, body, 0, 'text');
        const text = String(res?.text || '');
        if (text) return text;
        workerError = new Error('empty-text');
      } catch (err) {
        workerError = err;
      }
      // Off-thread parse failed (timeout, CSP, HTTP error) or came back empty: do it here.
      try {
        const rows = await readChatRows(url, headers, body);
        return rows
          .filter((m) => m && typeof m.mes === 'string')
          .map((m) => String(m.mes).toLowerCase())
          .join('\n');
      } catch (err) {
        throw new Error(`正文读取失败：${String((err && err.message) || err || workerError)}`);
      }
    }
  
    /** Read a chat on the main thread, keeping the server's own answer when it is odd. */
    async function readChatRows(url, headers, body) {
      const res = await host.fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
      return readChatResponse(res);
    }
  
    /** Shared parsing for every chat read, on either thread. */
    async function readChatResponse(res) {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      let rows;
      try {
        rows = JSON.parse(text);
      } catch {
        const type = (res.headers.get('content-type') || 'unknown').split(';')[0];
        throw new Error(`响应不是 JSON（${res.status} · ${type}）`);
      }
      if (!Array.isArray(rows)) throw new Error('响应不是聊天记录');
      // Hidden tag blocks never reach a view or the index, whichever thread read them
      for (const row of rows) {
        if (row && typeof row.mes === 'string') row.mes = LM.textFilter.strip(row.mes);
      }
      return rows;
    }
  
    /**
     * Matched context for a full-text hit: the hit floor plus a couple of neighbours.
     * The worker finds the matches and returns only those windows, so the main thread
     * never receives (or renders) a whole multi-megabyte chat.
     */
    async function fetchChatContext(activeCtx, fileName, query, { radius = 2, maxMatches = 3 } = {}) {
      if (!activeCtx?.valid || !fileName || !String(query || '').trim()) {
        return { matches: 0, windows: [] };
      }
      const headers = await getRequestHeaders();
      const { url, body } = chatRequest(activeCtx, fileName);
      try {
        const res = await peekViaWorker(url, headers, body, 0, 'ctx', { query, radius, maxMatches });
        return { matches: res.matches || 0, windows: res.windows || [] };
      } catch (workerErr) {
        // Same retry as the index: whatever the worker cannot do, the page can do here —
        // and if it fails too, this is the error the user will actually read.
        try {
          const rows = await readChatRows(url, headers, body);
          const messages = rows.filter((m) => m && typeof m.mes === 'string');
          return buildContext(messages, query, radius, maxMatches);
        } catch (err) {
          throw new Error(String((err && err.message) || err || workerErr));
        }
      }
    }
  
    /**
     * Ask the tavern to search chat bodies itself. Re-parses every file per query (slow),
     * so it is only a safety net for chats the local index could not read.
     */
    async function searchChats(activeCtx, query, signal) {
      if (!activeCtx?.valid) return [];
      const headers = await getRequestHeaders();
      const res = await host.fetch('/api/chats/search', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query,
          avatar_url: activeCtx.isGroup ? null : activeCtx.avatarId,
          group_id: activeCtx.isGroup ? activeCtx.groupId : null,
        }),
        signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`响应不是 JSON（${res.status}）`);
      }
      const list = Array.isArray(data) ? data : Object.values(data || {});
      return list.map(normalizeChatRow).filter((item) => item.fileName);
    }
  
    async function peekMainThread(url, headers, body, limit, activeCtx) {
      const rows = await readChatRows(url, headers, body);
      const messages = rows.filter((m) => m && typeof m.mes === 'string');
      return {
        total: messages.length,
        persona: String((rows[0] && rows[0].chat_metadata && rows[0].chat_metadata.persona) || ''),
        messages: limit > 0 ? messages.slice(-limit).map((m) => ({
          name: m.name || (m.is_user ? 'You' : activeCtx.name),
          isUser: Boolean(m.is_user),
          sendDate: m.send_date || '',
          mes: clampText(m.mes),
        })) : [],
      };
    }
  
    /**
     * Persona locked inside a chat file's header. A chat-level lock outranks every other
     * binding, but it only exists inside that file — so read the header without keeping the
     * body. Runs in the peek worker when available, so a 5MB chat never blocks the main thread.
     */
    async function fetchChatPersona(activeCtx, fileName) {
      if (!activeCtx?.valid || !fileName) return '';
      const headers = await getRequestHeaders();
      const { url, body } = chatRequest(activeCtx, fileName);
      try {
        const res = await peekViaWorker(url, headers, body, 0);
        return String(res?.persona || '');
      } catch {
        // A worker that exists but failed must not swallow the header: retry here, exactly
        // like the body readers, or a locked chat silently loses its persona.
        try {
          const rows = await readChatRows(url, headers, body);
          return String((rows[0] && rows[0].chat_metadata && rows[0].chat_metadata.persona) || '');
        } catch {
          return '';
        }
      }
    }
  
    async function peekChatMessages(activeCtx, fileName, limit = 6) {
      if (!activeCtx?.valid || !fileName) return null;
      const cacheKey = `${activeCtx.key}::${fileName}`;
      if (peekCache.has(cacheKey)) {
        const hit = peekCache.get(cacheKey);
        peekCache.delete(cacheKey);
        peekCache.set(cacheKey, hit);
        return hit;
      }
  
      const headers = await getRequestHeaders();
      const { url, body } = chatRequest(activeCtx, fileName);
  
      let result;
      try {
        result = await peekViaWorker(url, headers, body, limit);
      } catch {
        result = await peekMainThread(url, headers, body, limit, activeCtx);
      }
  
      peekCache.set(cacheKey, result);
      if (peekCache.size > PEEK_CACHE_MAX) {
        const oldest = peekCache.keys().next().value;
        peekCache.delete(oldest);
      }
      return result;
    }
  
    function clearPeekCache() {
      peekCache.clear();
    }
  
    return {
      getContext,
      getActiveContext,
      normalizeChatId,
      personaState,
      currentPersona,
      personaAvatarUrl,
      mutePersonaNotice,
      predictPersonaAvatarFor,
      personaNameFor,
      listEntities,
      sortEntitiesLikeSt,
      getSortSettings,
      contextForEntity,
      switchToEntity,
      fetchChats,
      searchChats,
      openChat,
      renameChat,
      deleteChat,
      deleteChatsBatch,
      exportChat,
      importChats,
      createNewChat,
      fetchBackups,
      peekBackupMessages,
      fetchChatPersona,
      fetchChatText,
      fetchChatContext,
      downloadBackupFile,
      restoreBackup,
      deleteBackup,
      peekChatMessages,
      disposePeekWorker,
      clearPeekCache,
    };
  })();

  // === MODULE: core/store.js ===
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

  // === MODULE: core/search-index.js ===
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
      for (const item of items || []) {
        const entry = texts.get(item.fileName);
        if (!entry) continue;
        if (entry.failed) failed++;
        else chars += entry.text.length;
      }
      return { failed, chars };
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
      clear,
    };
  })();

  // === MODULE: core/hot-reload.js ===
  // Remote update check & real-time hot-reload engine (stale-proof: SHA-pinned CDN or raw-first + jsDelivr purge)
  LM.hotReload = (() => {
    const { host, storage, toast } = LM.env;
    const BUNDLE_CACHE_KEY = 'st-lm:remote-bundle-cache';
    const BUNDLE_HASH_KEY = 'st-lm:remote-bundle-hash';
    const FETCH_TIMEOUT_MS = 9000;

    async function fetchWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
      const ctrl = new host.AbortController();
      const timer = host.setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await host.fetch(url, { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      } finally {
        host.clearTimeout(timer);
      }
    }

    async function resolveLatestRef() {
      const customBase = storage.get('custom-remote-base', null);
      if (customBase) return { customBase: customBase.replace(/\/+$/, ''), ref: LM.BRANCH, isSha: false };
      try {
        const res = await fetchWithTimeout(
          `https://api.github.com/repos/${LM.REPO}/commits/${LM.BRANCH}?t=${Date.now()}`,
          5000
        );
        const data = await res.json();
        if (data?.sha && /^[0-9a-f]{7,40}$/i.test(data.sha)) {
          return { customBase: null, ref: data.sha, isSha: true };
        }
      } catch {}
      return { customBase: null, ref: LM.BRANCH, isSha: false };
    }

    async function fetchFresh(subPath, refInfo) {
      const bust = `t=${Date.now()}`;
      if (refInfo.customBase) {
        return fetchWithTimeout(`${refInfo.customBase}/${subPath}?${bust}`);
      }

      // Case 1: We have an exact commit SHA -> jsDelivr @SHA is immutable & 100% fresh, safe to race all mirrors!
      if (refInfo.isSha) {
        const urls = [
          `https://cdn.jsdelivr.net/gh/${LM.REPO}@${refInfo.ref}/${subPath}?${bust}`,
          `https://fastly.jsdelivr.net/gh/${LM.REPO}@${refInfo.ref}/${subPath}?${bust}`,
          `https://raw.githubusercontent.com/${LM.REPO}/${refInfo.ref}/${subPath}?${bust}`,
        ];
        if (typeof Promise.any === 'function') {
          return Promise.any(urls.map((u) => fetchWithTimeout(u)));
        }
        for (const u of urls) {
          try { return await fetchWithTimeout(u); } catch {}
        }
        throw new Error('所有镜像源请求失败');
      }

      // Case 2: No SHA (GitHub API rate-limited or timed out) -> NEVER let stale jsDelivr @main win a race!
      // Try raw.githubusercontent.com first; if it fails, purge jsDelivr cache then fetch from jsDelivr.
      try {
        return await fetchWithTimeout(`https://raw.githubusercontent.com/${LM.REPO}/${LM.BRANCH}/${subPath}?${bust}`, 8000);
      } catch {}

      try {
        await fetchWithTimeout(`https://purge.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}`, 3500);
      } catch {}

      const fallbacks = [
        `https://cdn.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}?${bust}`,
        `https://fastly.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}?${bust}`,
      ];
      for (const u of fallbacks) {
        try { return await fetchWithTimeout(u); } catch {}
      }
      throw new Error('所有镜像源请求失败');
    }

    async function checkVersion() {
      const refInfo = await resolveLatestRef();
      const res = await fetchFresh('dist/version.json', refInfo);
      const info = await res.json();
      const hasUpdate = Boolean(info?.buildHash && info.buildHash !== LM.BUILD_HASH);
      return {
        currentVersion: LM.VERSION,
        currentHash: LM.BUILD_HASH,
        remoteVersion: info?.version || 'unknown',
        remoteHash: info?.buildHash || '',
        buildTime: info?.buildTime || '',
        hasUpdate,
      };
    }

    let reloadInFlight = null;

    async function reloadNow({ silent = false } = {}) {
      if (reloadInFlight) return reloadInFlight;
      reloadInFlight = (async () => {
        const prevVersion = `${LM.VERSION}+${LM.BUILD_HASH}`;
        const prevHash = LM.BUILD_HASH;

        const refInfo = await resolveLatestRef();
        const res = await fetchFresh('dist/logmanager.bundle.js', refInfo);
        const code = await res.text();
        if (!code || code.length < 200 || !code.includes('ST LogManager')) {
          throw new Error('拉取到的脚本内容无效');
        }

        const hashMatch = code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i);
        const nextHash = hashMatch ? hashMatch[1] : '';
        if (!nextHash) throw new Error('拉取到的脚本里没有构建哈希');

        // Cross-check the payload against the published manifest. A mismatch means a stale CDN
        // edge or a half-finished release; running it would mix two builds and the cached hash
        // would then hide the difference from every later check.
        let manifestHash = '';
        try {
          const verRes = await fetchFresh('dist/version.json', refInfo);
          const ver = await verRes.json();
          manifestHash = String(ver?.buildHash || '');
        } catch {}
        if (manifestHash && manifestHash !== nextHash) {
          throw new Error(`版本不一致：version.json=${manifestHash}，脚本=${nextHash}`);
        }

        try {
          host.localStorage?.setItem(BUNDLE_CACHE_KEY, code);
          if (nextHash) host.localStorage?.setItem(BUNDLE_HASH_KEY, nextHash);
        } catch {}

        const wasOpen = Boolean(LM.store?.state?.open);
        const wasStudioOpen = Boolean(LM.store?.state?.studioOpen);

        try {
          host[LM.env.RUNTIME_KEY]?.();
        } catch (err) {
          console.warn('[LogManager] Cleanup before hot-reload warning:', err);
        }

        const runner = new Function(code);
        runner();

        if (wasOpen && typeof host.STLogManager?.open === 'function') {
          await host.STLogManager.open();
          if (wasStudioOpen) {
            const studioBtn = host.document.querySelector('#st-lm-root [data-action="toggle-studio"]');
            if (studioBtn) studioBtn.click();
          }
        }

        if (!silent) {
          const nextVer = host.STLogManager?.version || '';
          if (nextHash && nextHash === prevHash) {
            toast('info', `当前已是最新版本 (${nextVer})，已重新挂载`, 'LogManager');
          } else {
            toast('success', `热更新成功：${prevVersion} → ${nextVer}`, 'LogManager');
          }
        }
        return true;
      })();

      try {
        return await reloadInFlight;
      } finally {
        reloadInFlight = null;
      }
    }

    return {
      checkVersion,
      reloadNow,
    };
  })();

  // === MODULE: ui/styles/core.js ===
  // Base styles part · Tokens, scrollbars, icons, toolbar, timelines, controls
  LM.styles = LM.styles || [];
  LM.styles.push(`
  #st-lm-root, #st-lm-switch-overlay {
    --lm-ink: var(--SmartThemeBodyColor, #18181b);
    --lm-muted: color-mix(in srgb, var(--lm-ink) 56%, transparent);
    --lm-faint: color-mix(in srgb, var(--lm-ink) 36%, transparent);
    --lm-accent: var(--SmartThemeQuoteColor, var(--lm-ink));
    --lm-bg: var(--SmartThemeChatTintColor, rgba(244, 244, 246, 0.96));
    --lm-glass: var(--SmartThemeBlurTintColor, rgba(255, 255, 255, 0.88));
    --lm-drawer-bg: color-mix(in srgb, var(--lm-bg) 92%, var(--lm-glass));
    --lm-card: color-mix(in srgb, var(--lm-glass) 86%, color-mix(in srgb, var(--lm-ink) 2.5%, transparent));
    --lm-card-solid: color-mix(in srgb, var(--lm-bg) 90%, var(--lm-glass));
    --lm-card-hover: color-mix(in srgb, var(--lm-glass) 96%, color-mix(in srgb, var(--lm-ink) 6%, transparent));
    --lm-recessed: color-mix(in srgb, var(--lm-ink) 5%, var(--lm-bg));
    --lm-pill: color-mix(in srgb, var(--lm-ink) 6.5%, transparent);
    --lm-pill-hover: color-mix(in srgb, var(--lm-ink) 12%, transparent);
    --lm-line: color-mix(in srgb, var(--lm-ink) 10%, transparent);
    --lm-line-strong: color-mix(in srgb, var(--lm-ink) 22%, transparent);
    --lm-shadow: color-mix(in srgb, var(--SmartThemeShadowColor, #000000) 16%, transparent);
    --lm-shadow-deep: color-mix(in srgb, var(--SmartThemeShadowColor, #000000) 32%, transparent);
    --lm-solid: #18181b;
    --lm-solid-ink: #ffffff;
    --lm-danger: #ef4444;
    --lm-danger-bg: rgba(239, 68, 68, 0.14);
    --lm-radius-shell: 26px;
    --lm-radius-card: 18px;
    --lm-radius-pill: 999px;
    --lm-serif: "Georgia", "Noto Serif SC", "Songti SC", "STSong", serif;
    --lm-mono: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
    --lm-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Microsoft YaHei", sans-serif;
    --lm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* 面板专有的全屏布局：不能套到独立切档浮层上。
     以前这段和上面的 token 共用一个选择器，把 opacity:0 !important 也给了浮层，
     结果卡片渲染了却永远不可见。 */
  #st-lm-root {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
    z-index: 30000 !important;
    display: flex !important;
    align-items: center;
    justify-content: center;
    padding: clamp(10px, 2.5vw, 28px);
    box-sizing: border-box;
    font-family: var(--lm-sans);
    color: var(--lm-ink);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.22s var(--lm-ease);
    -webkit-tap-highlight-color: transparent;
  }

  @supports (color: rgb(from #000 r g b / 1)) {
    #st-lm-root, #st-lm-switch-overlay {
      /* Panels are true surfaces, not glass: a 3% leak lets the list text ghost through
         every drawer and preview, which reads as cheap frosted plastic on a phone.
         独立切档卡片也必须在这里：它的背景色靠这条把 alpha 强制成 1，
         漏掉的话就会沿用上面 color-mix 的半透明值，看起来「弹窗是透明的」。 */
      --lm-drawer-bg: rgb(from var(--lm-bg) r g b / 1);
      --lm-card-solid: rgb(from var(--lm-bg) r g b / 1);
      --lm-card: color-mix(in srgb, rgb(from var(--lm-bg) r g b / 0.92) 88%, var(--lm-ink) 3%);
      --lm-card-hover: color-mix(in srgb, rgb(from var(--lm-bg) r g b / 0.96) 84%, var(--lm-ink) 6%);
    }
  }

  @supports (color: contrast-color(rgb(from #000 r g b / 1))) {
    #st-lm-root, #st-lm-switch-overlay {
      --lm-solid: rgb(from var(--lm-ink) r g b / 1);
      --lm-solid-ink: contrast-color(var(--lm-solid));
    }
  }

  #st-lm-root.is-open {
    opacity: 1;
    pointer-events: auto;
  }

  #st-lm-root *,
  #st-lm-root *::before,
  #st-lm-root *::after {
    box-sizing: border-box;
  }

  /* Global optional scrollbar hiding (default ON, toggleable in Studio) */
  #st-lm-root[data-lm-scrollbar="hidden"],
  #st-lm-root[data-lm-scrollbar="hidden"] * {
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }

  #st-lm-root[data-lm-scrollbar="hidden"]::-webkit-scrollbar,
  #st-lm-root[data-lm-scrollbar="hidden"] *::-webkit-scrollbar {
    display: none !important;
    width: 0 !important;
    height: 0 !important;
  }

  /* Force true Font Awesome 6 Free thin-line Regular (400) vs Solid (900) so ST theme weights never turn outlines into solid blobs */
  #st-lm-root i.fa-regular {
    font-family: "Font Awesome 6 Free" !important;
    font-weight: 400 !important;
    font-style: normal !important;
  }

  #st-lm-root i.fa-solid {
    font-family: "Font Awesome 6 Free" !important;
    font-weight: 900 !important;
    font-style: normal !important;
  }

  #st-lm-root [data-lm-part="backdrop"] {
    position: fixed;
    inset: 0;
    background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 44%, transparent);
    backdrop-filter: blur(16px) saturate(1.12);
    -webkit-backdrop-filter: blur(16px) saturate(1.12);
  }

  #st-lm-root [data-lm-part="shell"] {
    position: relative;
    z-index: 1;
    width: min(920px, 100%);
    height: min(86vh, 780px);
    max-height: 100%;
    display: flex;
    flex-direction: column;
    border-radius: var(--lm-radius-shell);
    background: var(--lm-card-solid);
    border: 1px solid var(--lm-line-strong);
    box-shadow:
      0 28px 70px -24px var(--lm-shadow-deep),
      0 8px 24px -12px var(--lm-shadow),
      inset 0 1px 0 color-mix(in srgb, #fff 28%, transparent);
    backdrop-filter: blur(36px) saturate(1.22);
    -webkit-backdrop-filter: blur(36px) saturate(1.22);
    overflow: hidden;
    transform: translateY(10px) scale(0.985);
    transition: transform 0.28s var(--lm-ease);
  }

  #st-lm-root.is-open [data-lm-part="shell"] {
    transform: translateY(0) scale(1);
  }

  #st-lm-root.is-split [data-lm-part="shell"] {
    width: min(1140px, 100%);
  }

  /* Designer Icon Buttons & Tinted Squircle Medallions */
  #st-lm-root .lm-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid transparent;
    background: transparent;
    color: color-mix(in srgb, var(--lm-ink) 72%, transparent);
    font-size: 13.5px;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.16s var(--lm-ease), color 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
  }

  #st-lm-root .lm-icon-btn i {
    transition: transform 0.2s var(--lm-ease);
  }

  #st-lm-root .lm-icon-btn:hover {
    color: var(--lm-ink);
    background: var(--lm-pill);
    border-color: var(--lm-line);
    transform: translateY(-1px);
  }

  #st-lm-root .lm-icon-btn:active {
    transform: scale(0.91);
  }

  #st-lm-root .lm-icon-btn.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
    box-shadow: 0 4px 12px -4px var(--lm-shadow-deep);
  }

  #st-lm-root .lm-icon-btn.is-pinned-active i {
    transform: rotate(35deg);
  }

  #st-lm-root .lm-icon-btn.is-danger:hover {
    background: var(--lm-danger-bg);
    border-color: rgba(239, 68, 68, 0.34);
    color: var(--lm-danger);
  }

  #st-lm-root .lm-icon-btn.is-spinning i {
    animation: lmSpin 0.8s linear infinite;
  }

  #st-lm-root .lm-icon-medallion {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    border: 1px solid var(--lm-line);
    background: linear-gradient(145deg, color-mix(in srgb, var(--lm-ink) 8%, transparent), color-mix(in srgb, var(--lm-ink) 2%, transparent));
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 36%, transparent);
    color: var(--lm-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    flex-shrink: 0;
    transition: transform 0.2s var(--lm-ease), background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
  }

  #st-lm-root .lm-tool-group {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line);
    background: color-mix(in srgb, var(--lm-glass) 88%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 28%, transparent);
    flex-shrink: 0;
    z-index: 25;
  }

  /* Pure GPU-composited floating tool pill (zero header reflow, 120fps silky on mobile) */
  #st-lm-root .lm-tool-extras {
    position: absolute;
    right: calc(100% + 6px);
    top: 50%;
    z-index: 30;
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-card-solid);
    box-shadow: 0 10px 28px -8px var(--lm-shadow-deep), 0 2px 8px -2px var(--lm-shadow);
    transform: translate3d(0, -50%, 0) scale(1);
    transform-origin: right center;
    opacity: 1;
    transition: transform 0.13s cubic-bezier(0.2, 0, 0, 1), opacity 0.11s ease;
    will-change: transform, opacity;
  }

  #st-lm-root .lm-tool-extras-inner {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }

  #st-lm-root .lm-tool-extras .lm-icon-btn {
    color: var(--lm-ink) !important;
  }

  #st-lm-root .lm-tool-extras .lm-icon-btn.is-active {
    background: var(--lm-solid) !important;
    color: var(--lm-solid-ink) !important;
    border-color: var(--lm-solid) !important;
  }

  #st-lm-root [data-lm-part="toolbar"].is-collapsed .lm-tool-extras {
    transform: translate3d(10px, -50%, 0) scale(0.94);
    opacity: 0;
    pointer-events: none;
  }

  #st-lm-root .lm-tool-toggle i {
    transition: transform 0.13s cubic-bezier(0.2, 0, 0, 1);
  }

  #st-lm-root [data-lm-part="toolbar"]:not(.is-collapsed) .lm-tool-toggle i {
    transform: rotate(180deg);
  }

  /* Universal Shared Compact Timeline Strip (themed via --lm-accent / --lm-solid across all themes) */
  #st-lm-root [data-lm-part="timeline"] {
    display: flex;
    align-items: flex-end;
    gap: 5px;
    padding: 5px 10px;
    border-radius: 12px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    overflow-x: auto;
    scrollbar-width: none;
    max-width: 100%;
  }

  #st-lm-root [data-lm-part="timeline"]::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root .lm-pulse-btn {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 3px;
    height: 32px;
    min-width: 18px;
    padding: 0 2px;
    border: none;
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
  }

  #st-lm-root .lm-pulse-bar {
    width: 5px;
    min-height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
    transition: height 0.26s var(--lm-ease), background-color 0.16s ease, transform 0.16s ease;
  }

  #st-lm-root .lm-pulse-btn:hover .lm-pulse-bar {
    background: color-mix(in srgb, var(--lm-accent) 72%, var(--lm-ink));
    transform: scaleX(1.25);
  }

  #st-lm-root .lm-pulse-btn.is-active .lm-pulse-bar {
    background: var(--lm-solid);
    transform: scaleX(1.3);
  }

  #st-lm-root .lm-pulse-lbl {
    font-family: var(--lm-mono);
    font-size: 8.5px;
    color: var(--lm-faint);
    line-height: 1;
  }

  #st-lm-root .lm-pulse-btn.is-active .lm-pulse-lbl {
    color: var(--lm-ink);
    font-weight: 700;
  }

  /* Organic Horizontal Date/Issue Tab Timeline (styled natively by each theme) */
  #st-lm-root [data-lm-part="timeline"].is-tabs {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border-radius: 0;
    background: transparent;
    border: none;
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root .lm-tl-tab {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-muted);
    font-family: var(--lm-mono);
    font-size: 10.5px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
  }

  #st-lm-root .lm-tl-tab:hover {
    color: var(--lm-ink);
    border-color: var(--lm-line-strong);
  }

  #st-lm-root .lm-tl-tab.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }

  #st-lm-root .lm-tl-tab-n {
    font-size: 9.5px;
    opacity: 0.72;
  }

  /* Controls Row */
  #st-lm-root [data-lm-part="controls"] {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--lm-line);
    flex-wrap: wrap;
    flex-shrink: 0;
  }

  #st-lm-root .lm-search-box {
    position: relative;
    flex: 1 1 200px;
    min-width: 150px;
    display: flex;
    align-items: center;
    height: 36px;
    padding: 0 5px 0 12px;
    border-radius: var(--lm-radius-pill);
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }

  #st-lm-root .lm-search-box:focus-within {
    border-color: var(--lm-line-strong);
    background: var(--lm-card-hover);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lm-ink) 6%, transparent);
  }

  #st-lm-root .lm-search-icon {
    color: var(--lm-faint);
    font-size: 12px;
    margin-right: 8px;
    flex-shrink: 0;
  }

  #st-lm-root .lm-search-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: none !important;
    outline: none !important;
    background: transparent !important;
    color: var(--lm-ink) !important;
    font-family: var(--lm-sans);
    font-size: 13px;
    padding: 0;
    margin: 0;
    box-shadow: none !important;
  }

  #st-lm-root .lm-search-input::placeholder {
    color: var(--lm-faint);
  }

  #st-lm-root .lm-search-box .lm-icon-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }

  #st-lm-root .lm-controls-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root .lm-controls-right::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root .lm-filter-chips {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    border-radius: var(--lm-radius-pill);
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    flex-shrink: 0;
  }

  #st-lm-root .lm-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 10px;
    border-radius: var(--lm-radius-pill);
    border: none;
    background: transparent;
    color: var(--lm-muted);
    font-family: var(--lm-mono);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.16s ease, color 0.16s ease, transform 0.14s ease;
  }

  #st-lm-root .lm-chip:hover {
    color: var(--lm-ink);
  }

  #st-lm-root .lm-chip.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
  }

  #st-lm-root .lm-chip-count {
    font-size: 10px;
    opacity: 0.8;
    font-variant-numeric: tabular-nums;
  }

  /* Main Workspace */
  #st-lm-root [data-lm-part="workspace"] {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    overflow: hidden;
  }

  #st-lm-root [data-lm-part="feed-scroll"] {
    flex: 1 1 auto;
    min-width: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 12px 18px calc(22px + env(safe-area-inset-bottom, 0px));
    scrollbar-width: thin;
    scrollbar-color: var(--lm-line-strong) transparent;
  }

  #st-lm-root [data-lm-part="feed-scroll"]::-webkit-scrollbar {
    width: 5px;
  }

  #st-lm-root [data-lm-part="feed-scroll"]::-webkit-scrollbar-thumb {
    background: var(--lm-line-strong);
    border-radius: 999px;
  }

  #st-lm-root [data-lm-part="feed"] {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  #st-lm-root [data-lm-part="feed"].is-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 10px;
  }

  `);

  // === MODULE: ui/styles/cards.js ===
  // Base styles part · Chat cards, action sheet, live peek, batch dock
  LM.styles = LM.styles || [];
  LM.styles.push(`
  /* Chat Card Base */
  #st-lm-root [data-lm-part="card"] {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 13px 15px;
    border-radius: var(--lm-radius-card);
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
    cursor: pointer;
    content-visibility: auto;
    contain-intrinsic-size: auto 86px;
    transition: background-color 0.18s ease, border-color 0.18s ease, transform 0.18s var(--lm-ease), box-shadow 0.18s ease;
  }
  
  #st-lm-root [data-lm-part="card"]:hover {
    background: var(--lm-card-hover);
    border-color: var(--lm-line-strong);
  }
  
  #st-lm-root [data-lm-part="card"].is-focused {
    outline: 1.5px solid var(--lm-ink);
    outline-offset: -1.5px;
  }
  
  #st-lm-root [data-lm-part="card"].is-current {
    border-color: color-mix(in srgb, var(--lm-ink) 34%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 24%, transparent);
  }
  
  #st-lm-root [data-lm-part="card"].is-pinned::before {
    content: "";
    position: absolute;
    left: 0;
    top: 13px;
    bottom: 13px;
    width: 3px;
    border-radius: 0 999px 999px 0;
    background: var(--lm-ink);
  }
  
  #st-lm-root [data-lm-part="card"].is-selected {
    background: color-mix(in srgb, var(--lm-ink) 9%, var(--lm-card));
    border-color: var(--lm-ink);
  }
  
  #st-lm-root [data-lm-part="card"].is-removing {
    opacity: 0;
    transform: translateX(18px) scale(0.97);
    pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s ease;
  }
  
  #st-lm-root .lm-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }
  
  #st-lm-root .lm-card-title-wrap {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    flex: 1;
  }
  
  #st-lm-root .lm-card-check {
    width: 18px;
    height: 18px;
    border-radius: 6px;
    border: 1.5px solid var(--lm-line-strong);
    background: transparent;
    color: var(--lm-solid-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    flex-shrink: 0;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }
  
  #st-lm-root [data-lm-part="card"].is-selected .lm-card-check {
    background: var(--lm-solid);
    border-color: var(--lm-solid);
  }
  
  #st-lm-root .lm-card-active-dot {
    color: var(--lm-ink);
    font-size: 9px;
    flex-shrink: 0;
    opacity: 0.9;
  }
  
  #st-lm-root .lm-card-pin-mark {
    color: var(--lm-muted);
    font-size: 10px;
    flex-shrink: 0;
    transform: rotate(35deg);
  }
  
  #st-lm-root .lm-card-title {
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-inline-input {
    flex: 1;
    min-width: 0;
    height: 28px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1.5px solid var(--lm-ink) !important;
    background: var(--lm-bg) !important;
    color: var(--lm-ink) !important;
    font-size: 13px;
    font-weight: 600;
    outline: none !important;
  }
  
  #st-lm-root .lm-card-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-card-hover-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    opacity: 0;
    transition: opacity 0.16s ease;
  }
  
  #st-lm-root [data-lm-part="card"]:hover .lm-card-hover-actions,
  #st-lm-root [data-lm-part="card"]:focus-within .lm-card-hover-actions,
  #st-lm-root [data-lm-part="card"].is-editing .lm-card-hover-actions {
    opacity: 1;
  }
  
  #st-lm-root .lm-card-mobile-trigger {
    display: none;
  }
  
  #st-lm-root .lm-card-actions .lm-icon-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
  
  #st-lm-root .lm-card-preview {
    font-size: 12.2px;
    line-height: 1.5;
    color: var(--lm-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  
  #st-lm-root .lm-card-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    font-family: var(--lm-mono);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
    color: var(--lm-faint);
  }
  
  #st-lm-root .lm-meta-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  
  #st-lm-root .lm-meta-item i {
    font-size: 10px;
    opacity: 0.82;
  }
  
  /* Mobile-First Bottom Action Sheet */
  #st-lm-root [data-lm-part="sheet-backdrop"] {
    position: absolute;
    inset: 0;
    z-index: 24;
    background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 36%, transparent);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: lmFadeIn 0.18s ease;
  }
  
  #st-lm-root [data-lm-part="sheet"] {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 25;
    border-radius: 24px 24px 0 0;
    background: color-mix(in srgb, var(--lm-card-solid) 96%, var(--lm-ink) 2%);
    border-top: 1px solid var(--lm-line-strong);
    box-shadow: 0 -16px 42px -12px var(--lm-shadow-deep);
    backdrop-filter: blur(36px) saturate(1.25);
    -webkit-backdrop-filter: blur(36px) saturate(1.25);
    padding: 10px 18px calc(18px + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    gap: 14px;
    animation: lmSlideUp 0.24s var(--lm-ease);
  }
  
  #st-lm-root .lm-sheet-handle {
    width: 36px;
    height: 4px;
    border-radius: 999px;
    background: var(--lm-line-strong);
    margin: 0 auto 2px;
  }
  
  #st-lm-root .lm-sheet-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  
  #st-lm-root .lm-sheet-title {
    font-family: var(--lm-serif);
    font-size: 15px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-sheet-sub {
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-faint);
    margin-top: 2px;
  }
  
  #st-lm-root .lm-sheet-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  
  #st-lm-root .lm-sheet-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 13px 8px;
    border-radius: 16px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-ink);
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    transition: transform 0.14s ease, background-color 0.16s ease, border-color 0.16s ease;
  }
  
  #st-lm-root .lm-sheet-tile:active {
    transform: scale(0.95);
  }
  
  #st-lm-root .lm-sheet-tile.is-active {
    border-color: var(--lm-ink);
    background: color-mix(in srgb, var(--lm-ink) 8%, var(--lm-recessed));
  }
  
  #st-lm-root .lm-sheet-tile.is-danger {
    color: var(--lm-danger);
    border-color: rgba(239, 68, 68, 0.24);
    background: rgba(239, 68, 68, 0.08);
  }
  
  #st-lm-root .lm-sheet-tile.is-danger .lm-icon-medallion {
    color: var(--lm-danger);
    border-color: rgba(239, 68, 68, 0.28);
    background: rgba(239, 68, 68, 0.12);
  }
  
  /* Live Message Peek Drawer (Desktop Split-Pane + Mobile Full-Sheet) */
  #st-lm-root [data-lm-part="peek-slot"] {
    display: none;
    flex-shrink: 0;
  }
  
  #st-lm-root [data-lm-part="peek-slot"].is-visible {
    z-index: 25;
    display: flex;
    flex: 0 0 46%;
    width: 46%;
    min-width: 340px;
    max-width: 520px;
    height: 100%;
  }
  
  #st-lm-root [data-lm-part="peek"] {
    width: 100%;
    height: 100%;
    border-left: 1px solid var(--lm-line);
    background: var(--lm-drawer-bg);
    backdrop-filter: blur(34px);
    -webkit-backdrop-filter: blur(34px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: lmSlideInRight 0.2s var(--lm-ease);
  }
  
  #st-lm-root .lm-peek-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 13px 16px;
    border-bottom: 1px solid var(--lm-line);
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-peek-head-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }
  
  #st-lm-root .lm-peek-title {
    font-family: var(--lm-serif);
    font-size: 14.5px;
    font-weight: 600;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-peek-sub {
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-faint);
  }
  
  #st-lm-root .lm-peek-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 14px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    gap: 10px;
    scrollbar-width: thin;
    scrollbar-color: var(--lm-line-strong) transparent;
  }
  
  #st-lm-root .lm-peek-msg {
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    font-size: 12.8px;
    line-height: 1.62;
  }
  
  /* Optimistic first paint: the list's last message, shown while the full chat downloads */
  #st-lm-root .lm-peek-msg.is-seed {
    opacity: 0.72;
    border-style: dashed;
  }
  
  #st-lm-root .lm-peek-msg.is-seed .lm-peek-msg-text {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  #st-lm-root .lm-peek-msg.is-user {
    background: color-mix(in srgb, var(--lm-ink) 6.5%, var(--lm-recessed));
    border-color: var(--lm-line-strong);
  }
  
  #st-lm-root .lm-peek-msg-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-faint);
  }
  
  #st-lm-root .lm-peek-msg-name {
    font-family: var(--lm-sans);
    font-size: 11.5px;
    font-weight: 700;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-peek-msg-date {
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }
  
  #st-lm-root .lm-peek-msg-text {
    color: color-mix(in srgb, var(--lm-ink) 78%, transparent);
    white-space: pre-wrap;
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 10;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  /* Batch Floating Dock */
  #st-lm-root [data-lm-part="batch-dock"] {
    position: absolute;
    left: 50%;
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%);
    z-index: 12;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px 6px 14px;
    border-radius: var(--lm-radius-pill);
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    box-shadow: 0 16px 36px -10px var(--lm-shadow-deep);
    animation: lmFadeUp 0.2s var(--lm-ease);
  }
  
  #st-lm-root [data-lm-part="batch-dock"] .lm-batch-count {
    font-family: var(--lm-mono);
    font-size: 11.5px;
    font-weight: 700;
    margin-right: 4px;
  }
  
  #st-lm-root [data-lm-part="batch-dock"] .lm-icon-btn {
    color: var(--lm-solid-ink);
    background: color-mix(in srgb, var(--lm-solid-ink) 14%, transparent);
  }
  
  #st-lm-root [data-lm-part="batch-dock"] .lm-icon-btn:hover {
    background: color-mix(in srgb, var(--lm-solid-ink) 24%, transparent);
  }
  
  `);

  // === MODULE: ui/styles/drawers.js ===
  // Base styles part · Studio & backups drawers, preferences, states
  LM.styles = LM.styles || [];
  LM.styles.push(`
  /* High-Legibility Slide-Over Drawers (Theme Studio & Chat Backups) */
  #st-lm-root [data-lm-part="studio"],
  #st-lm-root [data-lm-part="backups"] {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(390px, 100%);
    z-index: 26;
    background: var(--lm-card-solid);
    border-left: 1px solid var(--lm-line-strong);
    backdrop-filter: blur(40px) saturate(1.3);
    -webkit-backdrop-filter: blur(40px) saturate(1.3);
    box-shadow: -18px 0 46px -16px var(--lm-shadow-deep);
    display: flex;
    flex-direction: column;
    animation: lmSlideInRight 0.22s var(--lm-ease);
  }
  
  #st-lm-root .lm-drawer-scrim {
    position: absolute;
    inset: 0;
    z-index: 25;
    background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 28%, transparent);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    animation: lmFadeIn 0.18s ease;
  }
  
  #st-lm-root .lm-studio-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 14px;
    border-bottom: 1px solid var(--lm-line);
  }
  
  #st-lm-root .lm-studio-title {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 600;
  }
  
  #st-lm-root .lm-studio-body {
    flex: 1;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 14px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  #st-lm-root .lm-studio-section-title {
    font-family: var(--lm-mono);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--lm-faint);
    margin-bottom: 8px;
  }
  
  #st-lm-root .lm-theme-cats {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  
  #st-lm-root .lm-theme-cat {
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-muted);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  }
  
  #st-lm-root .lm-theme-cat.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }
  
  #st-lm-root .lm-theme-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  
  #st-lm-root .lm-theme-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 10px;
    border-radius: 12px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-ink);
    cursor: pointer;
    text-align: left;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }
  
  #st-lm-root .lm-theme-row:hover {
    border-color: var(--lm-line-strong);
    background: var(--lm-card-hover);
  }
  
  #st-lm-root .lm-theme-row.is-active {
    border-color: var(--lm-ink);
    background: color-mix(in srgb, var(--lm-ink) 7%, var(--lm-recessed));
  }
  
  #st-lm-root .lm-theme-swatch {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    flex-shrink: 0;
    border: 1px solid var(--lm-line);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #ffffff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  }
  
  #st-lm-root .lm-theme-row-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  
  #st-lm-root .lm-theme-row-name {
    font-size: 12.5px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-theme-row-desc {
    font-size: 10.5px;
    color: var(--lm-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-theme-row-check {
    width: 18px;
    text-align: center;
    font-size: 11px;
    color: var(--lm-ink);
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-sheet-cover-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 12px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
  }
  
  #st-lm-root .lm-sheet-cover-preview {
    width: 34px;
    height: 44px;
    border-radius: 6px;
    object-fit: cover;
    border: 1px solid var(--lm-line);
    flex-shrink: 0;
    background: var(--lm-card);
  }
  
  #st-lm-root .lm-patch-list,
  #st-lm-root .lm-backup-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  #st-lm-root .lm-patch-item,
  #st-lm-root .lm-backup-scope {
    display: flex;
    gap: 4px;
    margin: 2px 0 6px;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-backup-scope-btn {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--lm-line);
    background: transparent;
    color: var(--lm-muted);
    font-family: var(--lm-sans);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    max-width: 52%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-backup-scope-btn.is-active {
    background: var(--lm-ink);
    border-color: var(--lm-ink);
    color: var(--lm-solid-ink);
  }
  
  #st-lm-root .lm-backup-icons {
    display: inline-flex;
    gap: 2px;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-backup-actions {
    display: inline-flex;
    gap: 3px;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-backup-btn {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 4px 7px;
    border-radius: 7px;
    border: 1px solid var(--lm-line);
    background: transparent;
    color: var(--lm-muted);
    font-family: var(--lm-sans);
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-backup-btn i { font-size: 9px; }
  #st-lm-root .lm-backup-btn:active { background: var(--lm-pill-hover); }
  #st-lm-root .lm-backup-btn.is-danger {
    color: var(--lm-danger);
    border-color: color-mix(in srgb, var(--lm-danger) 32%, var(--lm-line));
  }
  
  #st-lm-root .lm-backup-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 14px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    font-size: 12px;
  }
  
  #st-lm-root .lm-patch-meta {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  
  #st-lm-root .lm-patch-name {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-patch-sub {
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-patch-form {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 14px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
  }
  
  #st-lm-root .lm-field,
  #st-lm-root .lm-textarea {
    width: 100%;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--lm-line) !important;
    background: var(--lm-bg) !important;
    color: var(--lm-ink) !important;
    font-family: var(--lm-mono);
    font-size: 11.5px;
    outline: none !important;
  }
  
  #st-lm-root .lm-textarea {
    min-height: 74px;
    resize: vertical;
  }
  
  #st-lm-root .lm-studio-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--lm-line);
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-faint);
  }
  
  /* Studio Display Preference Toggle Row */
  #st-lm-root .lm-pref-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 11px;
    border-radius: 12px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
  }
  
  #st-lm-root .lm-pref-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  
  #st-lm-root .lm-pref-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--lm-ink);
  }
  
  #st-lm-root .lm-pref-desc {
    font-size: 10.5px;
    color: var(--lm-faint);
  }
  
  #st-lm-root .lm-pref-desc code {
    padding: 0 3px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--lm-ink) 8%, transparent);
    font-family: var(--lm-mono);
    font-size: 10px;
  }
  
  /* A preference that needs an input: label on top, field below */
  #st-lm-root .lm-pref-row-stack {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  #st-lm-root .lm-hide-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  
  #st-lm-root .lm-hide-row .lm-field {
    flex: 1;
    min-width: 0;
  }
  
  #st-lm-root .lm-switch {
    position: relative;
    width: 38px;
    height: 22px;
    border-radius: 999px;
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-pill);
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    transition: background-color 0.16s ease, border-color 0.16s ease;
  }
  
  #st-lm-root .lm-switch::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--lm-ink);
    transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1), background-color 0.16s ease;
  }
  
  #st-lm-root .lm-switch.is-on {
    background: var(--lm-solid);
    border-color: var(--lm-solid);
  }
  
  #st-lm-root .lm-switch.is-on::after {
    transform: translateX(16px);
    background: var(--lm-solid-ink);
  }
  
  /* Skeleton & Empty States */
  #st-lm-root .lm-skeleton {
    height: 76px;
    border-radius: var(--lm-radius-card);
    background: linear-gradient(90deg, var(--lm-recessed) 25%, var(--lm-pill) 50%, var(--lm-recessed) 75%);
    background-size: 200% 100%;
    animation: lmShimmer 1.3s ease-in-out infinite;
  }
  
  #st-lm-root .lm-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 46px 20px;
    border-radius: 20px;
    border: 1px dashed var(--lm-line-strong);
    color: var(--lm-muted);  font-size: 12.5px;
    text-align: center;
  }
  
  /* Why the read failed, kept on screen: a toast is gone before a phone user can copy it */
  #st-lm-root .lm-empty-detail {
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-accent);
    opacity: 0.85;
    word-break: break-word;
  }
  
  /* Windowed feed sentinel: keeps the DOM bounded on very large archives */
  #st-lm-root .lm-jump-here {
    margin-top: 6px;
    padding: 8px 16px;
    border-radius: 999px;
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-ink);
    color: var(--lm-solid-ink);
    font-family: var(--lm-sans);
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }
  
  #st-lm-root .lm-jump-here:active { opacity: 0.86; }
  
  #st-lm-root .lm-feed-more {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px 12px;
    margin: 6px 0 10px;
    font-family: var(--lm-mono);
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--lm-faint);
    cursor: pointer;
    border-radius: 12px;
  }
  
  #st-lm-root .lm-feed-more:hover {
    color: var(--lm-ink);
    background: var(--lm-recessed);
  }
  
  #st-lm-root .lm-empty i {
    font-size: 24px;
    opacity: 0.5;
  }
  
  /* Drag & Drop Overlay */
  #st-lm-root [data-lm-part="dropzone"] {
    position: absolute;
    inset: 12px;
    z-index: 30;
    border-radius: 20px;
    border: 2px dashed var(--lm-ink);
    background: color-mix(in srgb, var(--lm-bg) 90%, transparent);
    backdrop-filter: blur(16px);
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--lm-ink);
    pointer-events: none;
  }
  
  #st-lm-root.is-dragging [data-lm-part="dropzone"] {
    display: flex;
  }
  
  #st-lm-root [data-lm-part="dropzone"] i {
    font-size: 30px;
  }
  
  /* Inline Delete Confirmation Popover */
  #st-lm-root .lm-confirm-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 4px;
    border-radius: var(--lm-radius-pill);
    background: var(--lm-danger-bg);
    border: 1px solid rgba(239, 68, 68, 0.35);
  }
  
  #st-lm-root .lm-confirm-pill .lm-icon-btn {
    width: 26px;
    height: 26px;
    font-size: 11px;
  }
  
  #st-lm-root .lm-confirm-pill .lm-confirm-yes {
    background: var(--lm-danger);
    color: #fff;
  }
  
  `);

  // === MODULE: ui/styles/browse.js ===
  // Base styles part · Session banner, jump layer, cross-entity picker
  LM.styles = LM.styles || [];
  LM.styles.push(`
  /* ── "Browsing someone else" session banner (hidden unless previewing) ── */
  #st-lm-root [data-lm-part="session-banner"] {
    display: none;
  }

  #st-lm-root [data-lm-part="session-banner"].is-on {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    flex-shrink: 0;
    background: color-mix(in srgb, var(--lm-accent) 9%, var(--lm-recessed));
    border-bottom: 1px solid var(--lm-line);
    animation: lmFadeIn 0.18s ease;
  }

  #st-lm-root .lm-sb-eye {
    color: var(--lm-accent);
    font-size: 11px;
    flex-shrink: 0;
  }

  #st-lm-root .lm-sb-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11px;
    line-height: 1.35;
    color: var(--lm-muted);
  }

  #st-lm-root .lm-sb-text b {
    color: var(--lm-ink);
    font-weight: 600;
  }

  #st-lm-root .lm-sb-back {
    flex-shrink: 0;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--lm-line-strong);
    background: transparent;
    color: var(--lm-ink);
    font-family: var(--lm-sans);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    max-width: 46%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root .lm-sb-back:active {
    background: var(--lm-pill-hover);
  }

  /* ── Standalone jump card for requests coming from other scripts.
     No panel, no scrim, no backdrop-filter: the card just floats over the chat. ── */
  #st-lm-switch-overlay {
    position: fixed;
    inset: 0;
    z-index: 2147483000;
    display: none;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }
  #st-lm-switch-overlay.is-on {
    display: flex;
  }

  /* ── Jump-in-progress layer: hides the tavern's raw loading screen ── */
  #st-lm-root [data-lm-part="switch-slot"] {
    position: absolute;
    inset: 0;
    z-index: 58;
    display: none;
  }

  #st-lm-root [data-lm-part="switch-slot"].is-on {
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--lm-ink) 16%, transparent);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
  }

  #st-lm-root .lm-switch-card, #st-lm-switch-overlay .lm-switch-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    width: min(300px, 82%);
    padding: 26px 28px 22px;
    border-radius: 20px;
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-card-solid);
    background-image: linear-gradient(var(--lm-card-solid), var(--lm-card-solid));
    box-shadow: 0 24px 60px -20px var(--lm-shadow-deep);
    animation: lmConfirmPop 0.22s var(--lm-ease);
  }

  #st-lm-root .lm-switch-av, #st-lm-switch-overlay .lm-switch-av {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--lm-recessed);
    color: var(--lm-faint);
    font-size: 22px;
    animation: lmPulse 1.7s ease-in-out infinite;
  }

  #st-lm-root .lm-switch-av img, #st-lm-switch-overlay .lm-switch-av img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  #st-lm-root .lm-switch-title, #st-lm-switch-overlay .lm-switch-title {
    font-size: 13px;
    color: var(--lm-muted);
    text-align: center;
  }

  #st-lm-root .lm-switch-title b, #st-lm-switch-overlay .lm-switch-title b {
    color: var(--lm-ink);
    font-weight: 700;
  }

  #st-lm-root .lm-switch-bar, #st-lm-switch-overlay .lm-switch-bar {
    position: relative;
    width: 100%;
    height: 3px;
    border-radius: 3px;
    background: var(--lm-pill);
    overflow: hidden;
  }

  #st-lm-root .lm-switch-bar i, #st-lm-switch-overlay .lm-switch-bar i {
    position: absolute;
    inset: 0 auto 0 0;
    width: 40%;
    border-radius: 3px;
    background: var(--lm-ink);
    animation: lmSwitchBar 1.05s ease-in-out infinite;
  }

  #st-lm-root .lm-switch-hint, #st-lm-switch-overlay .lm-switch-hint {
    font-family: var(--lm-mono);
    font-size: 9.5px;
    letter-spacing: 0.04em;
    color: var(--lm-faint);
  }

  /* A fact worth reading (who the tavern now speaks as) rather than a loading whisper */
  #st-lm-root .lm-switch-hint.is-note, #st-lm-switch-overlay .lm-switch-hint.is-note {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--lm-sans);
    font-size: 11.5px;
    letter-spacing: 0;
    color: var(--lm-ink);
    margin-top: -4px;
    padding: 3px 11px 3px 4px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line);
    background: var(--lm-pill);
    animation: lmFadeIn 0.18s ease;
  }

  #st-lm-root .lm-switch-hint.is-note img, #st-lm-switch-overlay .lm-switch-hint.is-note img {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    object-fit: cover;
    display: block;
    flex-shrink: 0;
  }

  @keyframes lmSwitchBar {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(260%); }
  }

  @keyframes lmPulse {
    0%, 100% { box-shadow: 0 0 0 2px var(--lm-line-strong); }
    50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--lm-ink) 9%, transparent); }
  }

  /* ── Cross-entity switcher: a full page inside the shell (mobile-first) ── */
  #st-lm-root [data-lm-part="picker-slot"] {
    position: absolute;
    inset: 0;
    z-index: 55;
    display: none;
  }

  #st-lm-root [data-lm-part="picker-slot"].is-open {
    display: block;
  }

  #st-lm-root .lm-picker-scrim {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--lm-ink) 12%, transparent);
    animation: lmFadeIn 0.16s ease;
  }

  #st-lm-root [data-lm-part="picker"] {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    /* Double-stacked tint: a full-page layer must be truly opaque, never a see-through ghost */
    background: var(--lm-card-solid);
    background-image: linear-gradient(var(--lm-card-solid), var(--lm-card-solid));
    border-radius: inherit;
    overflow: hidden;
    animation: lmPickerIn 0.2s var(--lm-ease);
  }

  #st-lm-root .lm-picker-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 16px 16px 10px;
  }

  #st-lm-root .lm-picker-heading {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  #st-lm-root .lm-picker-eyebrow {
    font-family: var(--lm-mono);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--lm-faint);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  #st-lm-root .lm-picker-title {
    font-family: var(--lm-serif);
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--lm-ink);
    line-height: 1.2;
  }

  #st-lm-root .lm-picker-search {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 16px 10px;
    padding: 0 12px;
    height: 38px;
    border-radius: 12px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    color: var(--lm-faint);
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: none !important;
    outline: none !important;
    background: transparent !important;
    box-shadow: none !important;
    padding: 0 !important;
    font-family: var(--lm-sans);
    font-size: 13px;
    color: var(--lm-ink);
  }

  #st-lm-root .lm-picker-input::placeholder {
    color: var(--lm-faint);
  }

  #st-lm-root .lm-picker-return {
    display: flex;
    align-items: center;
    gap: 9px;
    width: calc(100% - 32px);
    margin: 0 16px 8px;
    padding: 7px 10px;
    border-radius: 12px;
    border: 1px dashed var(--lm-line-strong);
    background: transparent;
    color: var(--lm-ink);
    text-align: left;
    cursor: pointer;
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-return:active {
    background: var(--lm-recessed);
  }

  #st-lm-root .lm-picker-return-text {
    flex: 1;
    min-width: 0;
    font-size: 11.5px;
    line-height: 1.35;
    color: var(--lm-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root .lm-picker-return-go {
    color: var(--lm-faint);
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 8px 8px;
  }

  /* Entrance cascade for a freshly opened picker: rows and their portraits arrive one after
     another instead of all at once. The class only exists during that transition, and the
     per-row delay is set inline by picker.js, so filtering never replays it. */
  #st-lm-root .lm-picker-list.is-fresh > *,
  #st-lm-root .lm-picker-list.is-fresh button {
    animation: lmPickRise 0.32s var(--lm-ease) both;
  }

  @keyframes lmPickRise {
    from {
      opacity: 0;
      transform: translateY(7px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #st-lm-root .lm-picker-list.is-fresh > *,
    #st-lm-root .lm-picker-list.is-fresh button {
      animation: none;
    }
  }

  #st-lm-root .lm-pick-row {
    position: relative;
    display: grid;
    grid-template-columns: 18px 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 9px 10px;
    border: none;
    border-bottom: 1px solid var(--lm-line);
    border-radius: 0;
    background: transparent;
    color: var(--lm-ink);
    text-align: left;
    cursor: pointer;
    content-visibility: auto;
    contain-intrinsic-size: auto 68px;
    transition: background-color 0.14s ease;
  }

  #st-lm-root .lm-pick-row:last-of-type {
    border-bottom: none;
  }

  #st-lm-root .lm-pick-row:active,
  #st-lm-root .lm-pick-row:hover {
    background: var(--lm-card-hover);
  }

  #st-lm-root .lm-pick-row.is-viewing {
    background: linear-gradient(90deg, color-mix(in srgb, var(--lm-accent) 10%, transparent), transparent 72%);
  }

  #st-lm-root .lm-pick-row.is-viewing::before {
    content: "";
    position: absolute;
    left: 0;
    top: 12px;
    bottom: 12px;
    width: 2px;
    border-radius: 2px;
    background: var(--lm-ink);
  }

  #st-lm-root .lm-pick-idx {
    font-family: var(--lm-mono);
    font-size: 9.5px;
    letter-spacing: 0.08em;
    color: var(--lm-faint);
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root .lm-pick-portrait {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 58px;
    border-radius: 9px;
    overflow: hidden;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    color: var(--lm-faint);
    font-size: 15px;
    flex-shrink: 0;
  }

  #st-lm-root .lm-pick-portrait img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 22%;
    display: block;
  }

  #st-lm-root .lm-pick-portrait.is-tiny {
    width: 22px;
    height: 22px;
    border-radius: 7px;
  }

  #st-lm-root .lm-pick-main {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  #st-lm-root .lm-pick-name-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  #st-lm-root .lm-pick-star {
    flex-shrink: 0;
    font-size: 8px;
    color: color-mix(in srgb, #e0b162 76%, var(--lm-ink));
    opacity: 0.95;
  }

  /* Favourites filter — only rendered when the tavern actually has favourites */
  #st-lm-root .lm-picker-chips {
    display: flex;
    gap: 6px;
    padding: 0 16px 9px;
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-chips:empty {
    display: none;
  }

  #st-lm-root .lm-pick-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 11px;
    border-radius: 999px;
    border: 1px solid var(--lm-line);
    background: transparent;
    color: var(--lm-muted);
    font-family: var(--lm-sans);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }

  #st-lm-root .lm-pick-chip b {
    font-family: var(--lm-mono);
    font-size: 9.5px;
    font-weight: 700;
    opacity: 0.7;
  }

  #st-lm-root .lm-pick-chip i {
    font-size: 9px;
  }

  #st-lm-root .lm-pick-chip.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }

  #st-lm-root .lm-pick-chip.is-active b {
    opacity: 0.6;
  }

  #st-lm-root .lm-pick-name {
    flex: 0 1 auto;
    min-width: 0;
    font-family: var(--lm-serif);
    font-size: 15.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root .lm-pick-sub {
    font-family: var(--lm-mono);
    font-size: 9.5px;
    letter-spacing: 0.02em;
    color: var(--lm-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root .lm-pick-badge {
    font-family: var(--lm-mono);
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 3px 6px;
    border-radius: 5px;
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    flex-shrink: 0;
  }

  #st-lm-root .lm-pick-badge.is-soft {
    background: transparent;
    border: 1px solid var(--lm-line-strong);
    color: var(--lm-muted);
  }

  #st-lm-root .lm-pick-go {
    color: var(--lm-faint);
    font-size: 11px;
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 46px 20px;
    color: var(--lm-faint);
    font-size: 12px;
  }

  #st-lm-root .lm-picker-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px 12px;
    border-top: 1px solid var(--lm-line);
    font-family: var(--lm-mono);
    font-size: 9px;
    letter-spacing: 0.04em;
    color: var(--lm-faint);
    flex-shrink: 0;
  }

  #st-lm-root .lm-picker-tip {
    text-align: right;
    opacity: 0.85;
  }

  /* Away-from-home indicator on the always-visible toolbar switch */
  #st-lm-root .lm-char-switch.is-previewing {
    border-color: color-mix(in srgb, var(--lm-accent) 46%, var(--lm-line-strong));
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--lm-accent) 16%, transparent);
  }

  #st-lm-root .lm-char-switch.is-previewing img {
    width: 19px;
    height: 19px;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }

  @keyframes lmPickerIn {
    from { opacity: 0; transform: translateY(10px) scale(0.992); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  `);

  // === MODULE: ui/styles/overlays.js ===
  // Base styles part · Confirm modal, mobile pass, toasts, search surfaces
  LM.styles = LM.styles || [];
  LM.styles.push(`
  /* Themed In-App Confirmation Modal (replaces native window.confirm) */
  #st-lm-root [data-lm-part="confirm-slot"] {
    position: absolute;
    inset: 0;
    z-index: 60;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }
  
  #st-lm-root [data-lm-part="confirm-slot"].is-open {
    display: flex;
  }
  
  #st-lm-root .lm-confirm-scrim {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.44);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    animation: lmFadeIn 0.14s ease;
  }
  
  #st-lm-root .lm-confirm-card {
    position: relative;
    z-index: 1;
    width: min(336px, 100%);
    padding: 18px 18px 14px;
    border-radius: 18px;
    background: var(--lm-card-solid);
    border: 1px solid var(--lm-line-strong);
    box-shadow: 0 22px 54px -16px var(--lm-shadow-deep), 0 4px 16px -6px var(--lm-shadow);
    display: flex;
    flex-direction: column;
    gap: 10px;
    animation: lmConfirmPop 0.16s cubic-bezier(0.2, 0, 0, 1);
  }
  
  #st-lm-root .lm-confirm-title {
    font-size: 14.5px;
    font-weight: 700;
    color: var(--lm-ink);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  #st-lm-root .lm-confirm-msg {
    font-size: 12.5px;
    line-height: 1.55;
    color: var(--lm-muted);
    word-break: break-word;
  }
  
  #st-lm-root .lm-confirm-input {
    width: 100%;
    height: 36px;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid var(--lm-line-strong) !important;
    background: var(--lm-recessed) !important;
    color: var(--lm-ink) !important;
    font-family: var(--lm-sans);
    font-size: 12.5px;
    outline: none !important;
  }
  
  #st-lm-root .lm-confirm-input:focus {
    border-color: var(--lm-solid) !important;
  }
  
  #st-lm-root .lm-confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 6px;
  }
  
  #st-lm-root .lm-confirm-btn {
    height: 34px;
    padding: 0 16px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-recessed);
    color: var(--lm-ink);
    font-family: var(--lm-sans);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.12s ease, opacity 0.12s ease, background-color 0.14s ease;
  }
  
  #st-lm-root .lm-confirm-btn:active {
    transform: scale(0.95);
  }
  
  #st-lm-root .lm-confirm-btn.is-primary {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }
  
  #st-lm-root .lm-confirm-btn.is-danger {
    background: var(--lm-danger);
    color: #ffffff;
    border-color: var(--lm-danger);
  }
  
  @keyframes lmConfirmPop {
    from { opacity: 0; transform: scale(0.94) translateY(6px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  
  @keyframes lmSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  @keyframes lmShimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  
  @keyframes lmFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  @keyframes lmFadeUp {
    from { opacity: 0; transform: translate(-50%, 10px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }
  
  @keyframes lmSlideUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }
  
  @keyframes lmSlideInRight {
    from { opacity: 0; transform: translateX(16px); }
    to { opacity: 1; transform: translateX(0); }
  }
  
  /* Mobile & Touch-First Adaptation */
  @media (max-width: 720px), (hover: none) {
    #st-lm-root .lm-card-hover-actions {
      display: none !important;
    }
    #st-lm-root .lm-card-mobile-trigger {
      display: inline-flex !important;
    }
    #st-lm-root [data-lm-part="card"].is-editing .lm-card-hover-actions {
      display: inline-flex !important;
      opacity: 1 !important;
    }
    #st-lm-root [data-lm-part="card"].is-editing .lm-card-mobile-trigger {
      display: none !important;
    }
  }
  
  @media (max-width: 720px) {
    #st-lm-root {
      padding: 0;
    }
    #st-lm-root [data-lm-part="shell"] {
      width: 100% !important;
      height: 100vh !important;
      height: 100dvh !important;
      max-height: 100dvh !important;
      border-radius: 0;
      border: none;
      padding-top: env(safe-area-inset-top, 0px);
    }
    #st-lm-root .lm-icon-btn {
      width: 30px;
      height: 30px;
      font-size: 13px;
    }
    #st-lm-root .lm-tool-group {
      padding: 2px;
      gap: 1px;
    }
    #st-lm-root [data-lm-part="toolbar"] .lm-icon-btn {
      width: 28px;
      height: 28px;
      font-size: 12.5px;
    }
    #st-lm-root [data-lm-part="controls"] {
      padding: 8px 12px;
      gap: 7px;
    }
    #st-lm-root .lm-search-box {
      flex: 1 1 100%;
      height: 38px;
    }
    #st-lm-root .lm-controls-right {
      width: 100%;
      justify-content: space-between;
    }
    #st-lm-root [data-lm-part="feed-scroll"] {
      padding: 10px 12px calc(24px + env(safe-area-inset-bottom, 0px));
    }
    #st-lm-root [data-lm-part="feed"].is-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    #st-lm-root [data-lm-part="peek-slot"].is-visible {
      position: absolute;
      inset: 0;
      flex: none;
      z-index: 25;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      height: 100%;
      z-index: 22;
    }
    #st-lm-root [data-lm-part="peek"] {
      border-left: none;
    }
    #st-lm-root [data-lm-part="studio"],
    #st-lm-root [data-lm-part="backups"] {
      width: 100%;
      border-left: none;
    }
  }
  
  /* Prominent warning block inside a confirm dialog */
  #st-lm-root .lm-confirm-warn {
    margin-top: 2px;
    padding: 9px 10px;
    border-radius: 9px;
    border-left: 3px solid var(--lm-danger);
    background: color-mix(in srgb, var(--lm-danger) 10%, transparent);
    color: var(--lm-ink);
    font-size: 11.5px;
    line-height: 1.55;
  }
  
  /* ── Self-drawn toasts ──────────────────────────────────────────────────── */
  #st-lm-root .lm-toast-layer {
    position: absolute;
    top: calc(env(safe-area-inset-top, 0px) + 10px);
    left: 50%;
    transform: translateX(-50%);
    z-index: 70;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: min(92%, 420px);
    pointer-events: none;
  }
  
  #st-lm-root .lm-toast {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    padding: 8px 14px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-card-solid);
    box-shadow: 0 14px 32px -14px var(--lm-shadow-deep), 0 2px 6px -2px var(--lm-shadow);
    color: var(--lm-ink);
    font-size: 12px;
    line-height: 1.45;
    animation: lmToastIn 0.2s var(--lm-ease);
  }
  
  #st-lm-root .lm-toast.is-out {
    animation: lmToastOut 0.22s var(--lm-ease) forwards;
  }
  
  #st-lm-root .lm-toast i {
    font-size: 12px;
    flex-shrink: 0;
    opacity: 0.9;
  }
  
  #st-lm-root .lm-toast.is-success i { color: #0f9d58; }
  #st-lm-root .lm-toast.is-info i { color: var(--lm-accent); }
  #st-lm-root .lm-toast.is-warning i { color: #d97706; }
  #st-lm-root .lm-toast.is-error i { color: var(--lm-danger); }
  
  #st-lm-root .lm-toast.is-error {
    border-color: color-mix(in srgb, var(--lm-danger) 42%, var(--lm-line-strong));
  }
  
  #st-lm-root .lm-toast-msg {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  @keyframes lmToastIn {
    from { opacity: 0; transform: translateY(-8px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  
  @keyframes lmToastOut {
    to { opacity: 0; transform: translateY(-6px) scale(0.98); }
  }
  
  /* ── Full-text index status strip ───────────────────────────────────────── */
  #st-lm-root [data-lm-part="index-strip"] {
    display: none;
    align-items: center;
    gap: 10px;
    padding: 7px 14px;
    border-bottom: 1px solid var(--lm-line);
    background: color-mix(in srgb, var(--lm-ink) 4%, var(--lm-card-solid));
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-muted);
    flex-shrink: 0;
  }
  
  #st-lm-root [data-lm-part="index-strip"].is-on {
    display: flex;
  }
  
  #st-lm-root .lm-idx-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-idx-label i {
    font-size: 10px;
    opacity: 0.85;
  }
  
  #st-lm-root .lm-idx-bar {
    position: relative;
    width: 84px;
    height: 3px;
    border-radius: 3px;
    background: var(--lm-pill);
    overflow: hidden;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-idx-bar i {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: 3px;
    background: var(--lm-ink);
    transition: width 0.18s var(--lm-ease);
  }
  
  #st-lm-root [data-lm-part="index-strip"].is-ready {
    color: var(--lm-ink);
  }
  
  #st-lm-root [data-lm-part="index-strip"].is-warn {
    color: var(--lm-warn, #b4701f);
  }
  
  /* ── Backup preview ──────────────────────────────────────────────────────
     A backup gets its own opaque, full-cover sheet: the backup's facts on top,
     its last messages below. It never borrows the translucent inline peek, so
     nothing from the drawer or the list can bleed through it. */
  #st-lm-root [data-lm-part="bpeek-slot"] {
    display: none;
  }
  
  #st-lm-root [data-lm-part="bpeek-slot"].is-open {
    display: flex;
    position: absolute;
    inset: 0;
    z-index: 40;
    background: var(--lm-card-solid);
    animation: lmFadeIn 0.14s ease;
  }
  
  #st-lm-root .lm-bpeek {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
    background: var(--lm-card-solid);
  }
  
  #st-lm-root .lm-bpeek-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 13px;
    border-bottom: 1px solid var(--lm-line);
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-bpeek-head-main {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    flex: 1;
  }
  
  #st-lm-root .lm-bpeek-eyebrow {
    font-family: var(--lm-mono);
    font-size: 9.5px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--lm-faint);
  }
  
  #st-lm-root .lm-bpeek-title {
    font-family: var(--lm-serif);
    font-size: 15px;
    font-weight: 600;
    color: var(--lm-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  
  #st-lm-root .lm-bpeek-sub {
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-bpeek-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
  
  #st-lm-root .lm-bpeek .lm-peek-body {
    padding-top: 12px;
  }
  
  /* ── Matched context inside a search hit ─────────────────────────────────
     Appended as the last child of the card, so it inherits each theme's card
     frame instead of guessing at every theme's internal structure. */
  #st-lm-root .lm-ctx {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    margin-top: 10px;
    padding-top: 9px;
    border-top: 1px dashed var(--lm-line);
  }
  
  #st-lm-root .lm-ctx-chip {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: 6px;
    padding: 5px 11px;
    border: 1px solid var(--lm-line);
    border-radius: 999px;
    background: var(--lm-pill);
    color: var(--lm-muted);
    font-family: var(--lm-mono);
    font-size: 10.5px;
    line-height: 1;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: color 0.16s var(--lm-ease), background 0.16s var(--lm-ease);
  }
  
  #st-lm-root .lm-ctx-chip i {
    font-size: 9.5px;
    opacity: 0.8;
  }
  
  #st-lm-root .lm-ctx-chip:hover,
  #st-lm-root .lm-ctx-chip.is-open {
    color: var(--lm-ink);
    background: color-mix(in srgb, var(--lm-ink) 9%, var(--lm-card-solid));
  }
  
  #st-lm-root .lm-ctx-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--lm-ink) 4%, var(--lm-card-solid));
    border-left: 2px solid color-mix(in srgb, var(--lm-ink) 26%, transparent);
    font-size: 12px;
    line-height: 1.6;
    color: var(--lm-ink);
    /* Three windows of five floors gets tall; bound it so the card stays scannable */
    max-height: 42vh;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  
  #st-lm-root .lm-ctx-body.is-loading,
  #st-lm-root .lm-ctx-body.is-error {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    color: var(--lm-muted);
    font-family: var(--lm-mono);
    font-size: 10.5px;
  }
  
  #st-lm-root .lm-ctx-body.is-error {
    border-left-color: var(--lm-warn, #b4701f);
    color: var(--lm-warn, #b4701f);
  }
  
  #st-lm-root .lm-ctx-head {
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-muted);
    text-transform: uppercase;
  }
  
  #st-lm-root .lm-ctx-window + .lm-ctx-window {
    padding-top: 10px;
    border-top: 1px dashed var(--lm-line);
  }
  
  #st-lm-root .lm-ctx-msg {
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 8px;
    align-items: start;
    opacity: 0.66;
  }
  
  #st-lm-root .lm-ctx-msg.is-hit {
    opacity: 1;
  }
  
  #st-lm-root .lm-ctx-who {
    display: flex;
    flex-direction: column;
    font-family: var(--lm-mono);
    font-size: 9.5px;
    line-height: 1.3;
    color: var(--lm-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root .lm-ctx-msg.is-hit .lm-ctx-who {
    color: var(--lm-ink);
  }
  
  #st-lm-root .lm-ctx-who i {
    font-style: normal;
    opacity: 0.9;
  }
  
  #st-lm-root .lm-ctx-who b {
    font-weight: 600;
    opacity: 0.65;
  }
  
  #st-lm-root .lm-ctx-text {
    margin: 0;
    font-size: 12px;
    line-height: 1.65;
    color: inherit;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  
  #st-lm-root .lm-ctx-msg.is-hit .lm-ctx-text {
    color: var(--lm-ink);
  }
  
  #st-lm-root .lm-ctx-text mark {
    padding: 1px 3px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
    color: var(--lm-ink);
    font-weight: 600;
  }
  
  /* A grid cell is too narrow for a name column, so the context stacks there */
  #st-lm-root [data-lm-part="feed"].is-grid .lm-ctx-msg {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }
  
  @media (prefers-reduced-motion: reduce) {
    #st-lm-root,
    #st-lm-root * {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
  `);

  // === MODULE: ui/base-styles.js ===
  // SmartTheme-adaptive base design tokens & mobile-first structural styles
  // The CSS itself lives in ui/styles/*.js, pushed in bundle order, so each surface can be
  // edited without scrolling past every other surface's rules.
  LM.baseStyles = (() => ({
    CSS: (LM.styles || []).join('\n'),
  }))();

  // === MODULE: ui/theme-engine.js ===
  // Three-Layer Pluggable Theme & Runtime Patch Engine
  // Layer 1: Base semantic tokens (#st-lm-base-style)
  // Layer 2: Registered Theme bundles with CSS + optional Slot renderers (#st-lm-theme-style)
  // Layer 3: Stackable CSS / JS runtime patches (inline or remote URL, persisted in localStorage)
  LM.themeEngine = (() => {
    const { host, doc, storage, toast } = LM.env;
    const BASE_STYLE_ID = 'st-lm-base-style';
    const THEME_STYLE_ID = 'st-lm-theme-style';
    const PATCH_STYLE_PREFIX = 'st-lm-patch-style-';
    const THEME_STORAGE_KEY = 'active-theme-v1';
    const PATCHES_STORAGE_KEY = 'user-patches-v1';

    const themes = new Map();
    let activeThemeId = storage.get(THEME_STORAGE_KEY, 'veil-atelier');
    let userPatches = storage.get(PATCHES_STORAGE_KEY, []) || [];
    const appliedStyleIds = new Set();
    const patchCleanups = new Map();
    const changeListeners = new Set();

    function onChange(fn) {
      changeListeners.add(fn);
      return () => changeListeners.delete(fn);
    }

    function notify() {
      for (const fn of changeListeners) {
        try { fn(getActiveTheme()); } catch (err) { console.error('[LogManager:theme]', err); }
      }
    }

    function injectStyle(id, cssText) {
      let el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('style');
        el.id = id;
        doc.head.appendChild(el);
      }
      el.textContent = cssText || '';
      appliedStyleIds.add(id);
      return el;
    }

    function removeStyle(id) {
      doc.getElementById(id)?.remove();
      appliedStyleIds.delete(id);
    }

    function initBase() {
      injectStyle(BASE_STYLE_ID, LM.baseStyles.CSS);
    }

    /**
     * Register a theme pack.
     * @param {object} themeDef { id, name, description, icon, css, capabilities?, slots? }
     *   `capabilities` lets the core renderer host optional views the pack ships itself
     *   (today: { statsBoard: true }), instead of the core hard-coding theme ids.
     */
    function registerTheme(themeDef) {
      if (!themeDef || !themeDef.id) throw new Error('Theme requires an id');
      themes.set(themeDef.id, {
        id: themeDef.id,
        name: themeDef.name || themeDef.id,
        description: themeDef.description || '',
        icon: themeDef.icon || 'fa-solid fa-swatchbook',
        category: themeDef.category || 'app', // 'editorial' | 'app'
        swatch: Array.isArray(themeDef.swatch) ? themeDef.swatch : ['#18181b', '#71717a'],
        timelineVariant: themeDef.timelineVariant || 'pulse',
        supportsGrid: themeDef.supportsGrid !== false,
        capabilities: themeDef.capabilities || {},
        pickerMeta: themeDef.pickerMeta || null,
        css: themeDef.css || '',
        slots: themeDef.slots || {},
      });
      if (themeDef.id === activeThemeId) {
        applyActiveTheme();
      }
      notify();
    }

    function listThemes() {
      return [...themes.values()];
    }

    function getActiveTheme() {
      return themes.get(activeThemeId) || themes.values().next().value || null;
    }

    function applyActiveTheme() {
      const theme = getActiveTheme();
      if (!theme) return;
      activeThemeId = theme.id;
      injectStyle(THEME_STYLE_ID, theme.css || '');
      const root = doc.getElementById('st-lm-root');
      if (root) root.dataset.lmTheme = theme.id;
    }

    function setTheme(id) {
      if (!themes.has(id)) return false;
      activeThemeId = id;
      storage.set(THEME_STORAGE_KEY, id);
      applyActiveTheme();
      notify();
      return true;
    }

    function persistPatches() {
      storage.set(PATCHES_STORAGE_KEY, userPatches);
    }

    function listPatches() {
      return userPatches;
    }

    async function applyPatch(patch) {
      const styleId = PATCH_STYLE_PREFIX + patch.id;
      // Clean previous run of this patch if any
      if (patchCleanups.has(patch.id)) {
        try { patchCleanups.get(patch.id)?.(); } catch {}
        patchCleanups.delete(patch.id);
      }
      removeStyle(styleId);

      if (!patch.enabled) return;

      try {
        let code = patch.content || '';
        if (patch.source === 'url' && patch.url) {
          const sep = patch.url.includes('?') ? '&' : '?';
          const res = await host.fetch(`${patch.url}${sep}t=${Date.now()}`, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          code = await res.text();
        }

        if (patch.type === 'js') {
          const fn = new Function('LM', 'api', code);
          const maybeCleanup = fn(LM, host.STLogManager);
          if (typeof maybeCleanup === 'function') {
            patchCleanups.set(patch.id, maybeCleanup);
          }
        } else {
          injectStyle(styleId, code);
        }
      } catch (err) {
        console.error(`[LogManager:patch] Failed to apply patch "${patch.name}":`, err);
        toast('error', `补丁加载失败：${patch.name}`);
      }
    }

    async function applyAllPatches() {
      for (const patch of userPatches) {
        if (patch.enabled) {
          await applyPatch(patch);
        }
      }
    }

    async function addPatch({ name, type = 'css', source = 'inline', url = '', content = '', enabled = true }) {
      const id = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      const patch = {
        id,
        name: (name || '').trim() || (source === 'url' ? url.split('/').pop()?.split('?')[0] : 'Custom Patch'),
        type: type === 'js' ? 'js' : 'css',
        source: source === 'url' ? 'url' : 'inline',
        url: String(url || '').trim(),
        content: String(content || ''),
        enabled: Boolean(enabled),
      };
      userPatches.push(patch);
      persistPatches();
      await applyPatch(patch);
      notify();
      return patch;
    }

    async function togglePatch(id) {
      const patch = userPatches.find((p) => p.id === id);
      if (!patch) return;
      patch.enabled = !patch.enabled;
      persistPatches();
      await applyPatch(patch);
      notify();
    }

    function removePatch(id) {
      const idx = userPatches.findIndex((p) => p.id === id);
      if (idx < 0) return;
      if (patchCleanups.has(id)) {
        try { patchCleanups.get(id)?.(); } catch {}
        patchCleanups.delete(id);
      }
      removeStyle(PATCH_STYLE_PREFIX + id);
      userPatches.splice(idx, 1);
      persistPatches();
      notify();
    }

    function destroy() {
      for (const cleanup of patchCleanups.values()) {
        try { cleanup?.(); } catch {}
      }
      patchCleanups.clear();
      for (const id of [...appliedStyleIds]) {
        removeStyle(id);
      }
      changeListeners.clear();
    }

    return {
      initBase,
      registerTheme,
      listThemes,
      getActiveTheme,
      applyActiveTheme,
      setTheme,
      listPatches,
      addPatch,
      togglePatch,
      removePatch,
      applyAllPatches,
      onChange,
      destroy,
    };
  })();

  // === MODULE: themes/veil-atelier.js ===
  // Flagship Theme 1: Veil Atelier — Editorial magazine hero w/ HD masked portrait, serif+mono, dashed divider, pulse timeline
  LM.themes = LM.themes || {};
  LM.themes.veilAtelier = {
    id: 'veil-atelier',
    name: 'Veil Atelier',
    description: '画报立绘渐隐舞台 · 衬线与等宽混排 · 交互式时间脉搏',
    icon: 'fa-regular fa-compass',
    category: 'editorial',
    swatch: ['#27272a', '#a1a1aa'],
    css: `
  #st-lm-root[data-lm-theme="veil-atelier"][data-lm-mode="dark"] {
    --lm-ink: #f1f0ee;
    --lm-muted: rgba(241, 240, 238, 0.58);
    --lm-faint: rgba(241, 240, 238, 0.36);
    --lm-bg: #141417;
    --lm-glass: rgba(26, 26, 30, 0.9);
    --lm-drawer-bg: #141418;
    --lm-card: rgba(28, 28, 33, 0.92);
    --lm-card-solid: #141418;
    --lm-card-hover: rgba(38, 38, 45, 0.96);
    --lm-recessed: rgba(255, 255, 255, 0.05);
    --lm-pill: rgba(255, 255, 255, 0.08);
    --lm-pill-hover: rgba(255, 255, 255, 0.14);
    --lm-line: rgba(255, 255, 255, 0.1);
    --lm-line-strong: rgba(255, 255, 255, 0.22);
    --lm-solid: #f1f0ee;
    --lm-solid-ink: #141417;
  }

  #st-lm-root[data-lm-theme="veil-atelier"][data-lm-mode="light"] {
    --lm-ink: #1a1918;
    --lm-muted: rgba(26, 25, 24, 0.56);
    --lm-faint: rgba(26, 25, 24, 0.38);
    --lm-bg: #f6f4f0;
    --lm-glass: rgba(255, 255, 255, 0.88);
    --lm-drawer-bg: #f8f6f2;
    --lm-card: rgba(255, 255, 255, 0.9);
    --lm-card-solid: #f6f4f0;
    --lm-card-hover: rgba(255, 255, 255, 0.98);
    --lm-recessed: rgba(26, 25, 24, 0.045);
    --lm-pill: rgba(26, 25, 24, 0.06);
    --lm-pill-hover: rgba(26, 25, 24, 0.11);
    --lm-line: rgba(26, 25, 24, 0.09);
    --lm-line-strong: rgba(26, 25, 24, 0.2);
    --lm-solid: #1a1918;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"] {
    position: relative;
    min-height: 178px;
    padding: 16px 20px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border-bottom: 1px solid var(--lm-line);
    overflow: hidden;
    flex-shrink: 0;
    isolation: isolate;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-media {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 78%, transparent 100%);
    mask-image: linear-gradient(180deg, #000 0%, #000 78%, transparent 100%);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bg {
    position: absolute;
    top: 0;
    right: 0;
    width: 68%;
    height: 100%;
    object-fit: cover;
    object-position: 56% 18%;
    opacity: 0.92;
    filter: contrast(1.04) saturate(1.04);
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.86) 46%, #000 66%, rgba(0, 0, 0, 0.94) 92%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.86) 46%, #000 66%, rgba(0, 0, 0, 0.94) 92%, transparent 100%);
    transition: transform 0.85s var(--lm-ease);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"]:hover .lm-hero-bg {
    transform: scale(1.03);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top > div:first-child {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--lm-mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--lm-muted);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
    margin-top: 3px;
    font-family: var(--lm-serif);
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: var(--lm-ink);
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-divider {
    position: relative;
    z-index: 2;
    width: 46%;
    height: 1px;
    margin: 12px 0 10px;
    background: repeating-linear-gradient(90deg, var(--lm-line-strong) 0, var(--lm-line-strong) 4px, transparent 4px, transparent 8px);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bottom {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-stats {
    display: flex;
    align-items: baseline;
    gap: 18px;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-pair {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-num {
    font-size: 28px;
    font-weight: 300;
    letter-spacing: -0.04em;
    line-height: 1;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-unit {
    font-family: var(--lm-mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: var(--lm-muted);
    text-transform: uppercase;
  }

  /* Interactive Archive Pulse Timeline */
  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"] {
    display: inline-flex;
    align-items: flex-end;
    gap: 5px;
    padding: 6px 10px;
    border-radius: 14px;
    background: color-mix(in srgb, var(--lm-glass) 76%, transparent);
    border: 1px solid var(--lm-line);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 3px;
    height: 36px;
    min-width: 14px;
    padding: 0 2px;
    border: none;
    background: transparent;
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-bar {
    width: 5px;
    min-height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
    transition: height 0.28s var(--lm-ease), background-color 0.16s ease, transform 0.16s ease;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn:hover .lm-pulse-bar {
    background: color-mix(in srgb, var(--lm-ink) 64%, transparent);
    transform: scaleX(1.25);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn.is-active .lm-pulse-bar {
    background: var(--lm-ink);
    transform: scaleX(1.3);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-lbl {
    font-family: var(--lm-mono);
    font-size: 8.5px;
    color: var(--lm-faint);
    line-height: 1;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn.is-active .lm-pulse-lbl {
    color: var(--lm-ink);
    font-weight: 700;
  }

  /* Unified Frosted Atelier List Container */
  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) {
    gap: 0;
    border-radius: 22px;
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
    box-shadow:
      0 12px 32px -22px var(--lm-shadow-deep),
      inset 0 1px 0 color-mix(in srgb, #fff 20%, transparent);
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
    border-radius: 0;
    border: none;
    border-bottom: 1px solid var(--lm-line);
    background: transparent;
    box-shadow: none;
    padding: 13px 17px;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:last-child {
    border-bottom: none;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:hover {
    background: var(--lm-card-hover);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"].is-current {
    background: linear-gradient(90deg, color-mix(in srgb, var(--lm-accent) 9%, transparent), transparent 64%);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-card-preview {
    font-family: var(--lm-serif);
    font-size: 12.5px;
  }

  @media (max-width: 720px) {
    #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"] {
      min-height: 146px;
      padding: 12px 14px 10px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top {
      flex-wrap: nowrap;
      align-items: center;
      gap: 8px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
      font-size: 19px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-num {
      font-size: 23px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bottom {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"] {
      width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
      justify-content: flex-start;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"]::-webkit-scrollbar {
      display: none;
    }
  }
  `,
  };

  // === MODULE: themes/ins-lux.js ===
  // Flagship Theme 2: Ins-Lux — Sleek Instagram-Couture Profile Header + Single-Row Name/Toolbar + Dual Lux/Ins Mode + Pulse Drawer
  LM.themes = LM.themes || {};
  LM.themes.insLux = {
    id: 'ins-lux',
    name: 'Ins-Lux',
    description: '高定流光头像 · 单行极简顶栏 · 极简黑白 / 流光双韵切换',
    icon: 'fa-regular fa-gem',
    category: 'editorial',
    swatch: ['#fa7e1e', '#d62976'],
    // This pack ships its own stats board view, which the core renderer hosts
    capabilities: { statsBoard: true },
    pickerMeta: {
      eyebrow: 'SWITCH PROFILE',
      title: '切换账号',
      placeholder: '搜索账号或群组…',
      tip: '点头像即可预览 · 不会离开当前聊天',
    },
    css: `
  #st-lm-root[data-lm-theme="ins-lux"][data-lm-mode="dark"] {
    --lm-ink: #f4f4f6;
    --lm-muted: rgba(244, 244, 246, 0.56);
    --lm-faint: rgba(244, 244, 246, 0.36);
    --lm-bg: #111114;
    --lm-glass: rgba(24, 24, 28, 0.9);
    --lm-drawer-bg: #111114;
    --lm-card: rgba(25, 25, 30, 0.94);
    --lm-card-solid: #111114;
    --lm-card-hover: rgba(34, 34, 40, 0.98);
    --lm-recessed: rgba(255, 255, 255, 0.055);
    --lm-pill: rgba(255, 255, 255, 0.08);
    --lm-pill-hover: rgba(255, 255, 255, 0.15);
    --lm-line: rgba(255, 255, 255, 0.09);
    --lm-line-strong: rgba(255, 255, 255, 0.2);
    --lm-solid: #f4f4f6;
    --lm-solid-ink: #111114;
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-lm-mode="light"] {
    --lm-ink: #18181b;
    --lm-muted: rgba(24, 24, 27, 0.56);
    --lm-faint: rgba(24, 24, 27, 0.38);
    --lm-bg: #f8f7f5;
    --lm-glass: rgba(255, 255, 255, 0.9);
    --lm-drawer-bg: #faf9f7;
    --lm-card: rgba(255, 255, 255, 0.94);
    --lm-card-solid: #f8f7f5;
    --lm-card-hover: #ffffff;
    --lm-recessed: rgba(24, 24, 27, 0.045);
    --lm-pill: rgba(24, 24, 27, 0.06);
    --lm-pill-hover: rgba(24, 24, 27, 0.11);
    --lm-line: rgba(24, 24, 27, 0.09);
    --lm-line-strong: rgba(24, 24, 27, 0.2);
    --lm-solid: #18181b;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
    position: relative;
    padding: 14px 18px 12px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-bottom: 1px solid var(--lm-line);
    background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 3%, transparent) 0%, transparent 100%);
    flex-shrink: 0;
  }

  /* Top Row: Avatar Ring + Name (ellipsis) + Single-Row Toolbar */
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-identity {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1 1 auto;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
    position: relative;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    padding: 2px;
    flex-shrink: 0;
    overflow: hidden;
    border: 1.5px solid var(--lm-ink);
    transition: box-shadow 0.25s ease, border-color 0.25s ease;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring::before {
    content: "";
    position: absolute;
    inset: -42%;
    background: conic-gradient(from 0deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #d62976, #feda75);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.28s ease;
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-ring {
    border: none;
    box-shadow: 0 4px 14px rgba(214, 41, 118, 0.28);
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-ring::before {
    opacity: 1;
    animation: lmSpin 8s linear infinite;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-inner {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    padding: 2px;
    background: var(--lm-card-solid);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-inner img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-name-wrap {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    flex: 1 1 auto;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-name {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-verified {
    font-size: 11px;
    color: var(--lm-muted);
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-verified {
    color: #0095f6;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-head-right {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  /* Second Row: Clean Couture 3-Column Metric Bar + Pulse Toggle */
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metrics {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 14px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-group {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
    flex: 1;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-val {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-lbl {
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-faint);
    letter-spacing: 0.04em;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-actions .lm-icon-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }

  /* Ins-Lux Editorial Stats Board (when Pulse button is toggled) */
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board-hero {
    border-radius: 20px;
    padding: 18px 20px 16px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 4.5%, transparent) 0%, transparent 55%), var(--lm-card);
    border: 1px solid var(--lm-line);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board-nums {
    display: flex;
    align-items: baseline;
    gap: 22px;
    flex-wrap: wrap;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-big-num {
    font-size: 36px;
    font-weight: 300;
    letter-spacing: -0.04em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-big-unit {
    font-family: var(--lm-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--lm-muted);
    margin-left: 4px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ticks {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    height: 36px;
    padding-top: 12px;
    border-top: 1px solid var(--lm-line);
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-tick-btn {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    height: 100%;
    min-width: 18px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-tick {
    width: 5px;
    min-height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lm-ink) 24%, transparent);
    transition: height 0.26s var(--lm-ease), background 0.18s ease, transform 0.18s ease;
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-tick-btn:hover .lm-ins-tick,
  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-tick-btn.is-active .lm-ins-tick {
    background: linear-gradient(180deg, #fa7e1e, #d62976);
    transform: scaleX(1.3);
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] .lm-ins-tick-btn:hover .lm-ins-tick,
  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] .lm-ins-tick-btn.is-active .lm-ins-tick {
    background: var(--lm-ink);
    transform: scaleX(1.3);
  }

  /* Tailored Ins-Lux Floating Cards */
  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"] {
    border-radius: 16px;
    box-shadow: 0 2px 10px -6px var(--lm-shadow);
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] [data-lm-part="card"].is-pinned {
    background: linear-gradient(135deg, color-mix(in srgb, var(--lm-ink) 6%, transparent) 0%, transparent 60%), var(--lm-card);
    border-color: var(--lm-line-strong);
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-pinned {
    background: linear-gradient(135deg, color-mix(in srgb, #fa7e1e 8%, transparent) 0%, color-mix(in srgb, #d62976 5%, transparent) 44%, transparent 82%), var(--lm-card);
    border-color: color-mix(in srgb, #d62976 28%, var(--lm-line-strong));
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-pinned::before {
    background: linear-gradient(180deg, #fa7e1e 0%, #d62976 62%, #962fbf 100%);
  }

  #st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-current .lm-card-active-dot {
    color: #d62976;
  }

  @media (max-width: 720px) {
    #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
      padding: 10px 12px 10px;
      gap: 9px;
    }
    #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
      width: 36px;
      height: 36px;
    }
    #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-name {
      font-size: 15px;
    }
    #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-group {
      gap: 12px;
    }
  }

  /* ── Character switcher: profile wall (avatar-first, zero rows) ── */
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-head {
    padding: 20px 18px 8px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-eyebrow {
    font-family: var(--lm-sans);
    letter-spacing: 0.22em;
    font-size: 8.5px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-title {
    font-family: var(--lm-sans);
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.03em;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-search {
    border-radius: 999px;
    height: 40px;
    margin: 0 18px 4px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-chips {
    padding: 6px 18px 4px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-picker-list {
    padding: 4px 12px 10px;
  }

  .pk-wall {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px 8px;
    padding: 10px 4px 22px;
  }

  .pk-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .pk-ring {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 74px;
    height: 74px;
    border-radius: 50%;
    padding: 2px;
    background: var(--lm-line);
    transition: transform 0.16s var(--lm-ease);
  }

  .pk-cell:active .pk-ring {
    transform: scale(0.94);
  }

  .pk-cell.is-viewing .pk-ring {
    background: linear-gradient(135deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5);
  }

  .pk-cell.is-session .pk-ring {
    box-shadow: 0 0 0 2px var(--lm-ink);
  }

  .pk-av {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    overflow: hidden;
    background: var(--lm-recessed);
    border: 2px solid var(--lm-card-solid);
    color: var(--lm-faint);
    font-size: 20px;
  }

  .pk-av img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .pk-name {
    max-width: 100%;
    font-size: 11px;
    font-weight: 600;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pk-meta {
    margin-top: -4px;
    font-size: 9.5px;
    color: var(--lm-faint);
  }

  .pk-cell.is-session .pk-meta {
    color: var(--lm-ink);
    font-weight: 700;
  }
  `,
    slots: {
      // Instagram-style avatar wall: no list, no rows — you recognise people by face
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const cells = entities.map((e) => {
          const isViewing = e.key === viewing;
          const isSession = e.key === session;
          return `<button type="button" class="pk-cell${isViewing ? ' is-viewing' : ''}${isSession ? ' is-session' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${isViewing}">
            <span class="pk-ring"><span class="pk-av">${e.avatarUrl
              ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
              : icons.render(e.kind === 'group' ? 'group' : 'character')}</span></span>
            <span class="pk-name">${escapeHtml(e.name)}</span>
            <span class="pk-meta">${isSession ? '当前' : e.fav ? '已收藏' : (e.kind === 'group' ? '群组' : '角色')}</span>
          </button>`;
        }).join('');
        return `<div class="pk-wall">${cells}</div>`;
      },
      renderHero({ ctx, stats, state, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
        const isStats = state.insTab === 'stats';
        const avatarImg = ctx.avatarUrl
          ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">`
          : icons.render(ctx.isGroup ? 'group' : 'character');

        const subIcon = state.insSubMode === 'ins' ? icons.render('luxMode') : icons.render('insMode');
        const subTitle = state.insSubMode === 'ins' ? '切换至极简高定 Lux 风' : '切换至经典流光 Ins 风';
        const sizeParts = formatBytes(stats.totalBytes).split(' ');

        return `
          <div class="lm-ins-head">
            <div class="lm-ins-identity">
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">${avatarImg}</div>
              </div>
              <div class="lm-ins-name-wrap">
                <span class="lm-ins-profile-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
                <span class="lm-ins-verified" title="归档认证">${icons.render('verified')}</span>
              </div>
            </div>
            <div class="lm-ins-head-right">
              ${toolbarHtml}
            </div>
          </div>

          <div class="lm-ins-metrics">
            <div class="lm-ins-metric-group">
              <span class="lm-ins-metric" title="存档总数">
                <span class="lm-ins-metric-val">${stats.totalChats}</span>
                <span class="lm-ins-metric-lbl">LOGS</span>
              </span>
              <span class="lm-ins-metric" title="累计消息">
                <span class="lm-ins-metric-val">${formatCompactNumber(stats.totalMessages)}</span>
                <span class="lm-ins-metric-lbl">MSG</span>
              </span>
              <span class="lm-ins-metric" title="占用体积">
                <span class="lm-ins-metric-val">${escapeHtml(sizeParts[0])}</span>
                <span class="lm-ins-metric-lbl">${escapeHtml(sizeParts[1] || 'B')}</span>
              </span>
            </div>
            <div class="lm-ins-metric-actions">
              <button type="button" class="lm-icon-btn ${isStats ? 'is-active' : ''}" data-action="ins-story-stats" title="切换归档脉搏看板" aria-label="切换归档脉搏看板">${icons.render('statsPulse')}</button>
              <button type="button" class="lm-icon-btn" data-action="ins-toggle-sub" title="${subTitle}" aria-label="${subTitle}">${subIcon}</button>
            </div>
          </div>
        `;
      },
    },
  };

  // === MODULE: themes/x-timeline.js ===
  // Flagship Theme 3: X / Twitter Timeline — Authentic social profile banner + tweet-style archive feed
  LM.themes = LM.themes || {};
  LM.themes.xTimeline = {
    id: 'x-timeline',
    name: 'X Timeline',
    description: '仿推特 / X 信息流 · 横幅主页头图 · 推文卡片与互动栏',
    icon: 'fa-solid fa-hashtag',
    category: 'app',
    swatch: ['#0f1419', '#1d9bf0'],
    timelineVariant: 'tabs',
    supportsGrid: false,
    pickerMeta: {
      eyebrow: 'WHO TO FOLLOW',
      title: '切换账号',
      placeholder: '搜索名字或 @账号…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  #st-lm-root[data-lm-theme="x-timeline"] {
    --lm-x-blue: #1d9bf0;
    --lm-x-blue-soft: rgba(29, 155, 240, 0.14);
    --lm-accent: #1d9bf0;
    --lm-solid: #1d9bf0;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="x-timeline"][data-lm-mode="light"] {
    --lm-ink: #0f1419;
    --lm-muted: #536471;
    --lm-faint: #71767b;
    --lm-bg: #ffffff;
    --lm-glass: #ffffff;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #ffffff;
    --lm-card-hover: #f7f9f9;
    --lm-recessed: #eff3f4;
    --lm-pill: rgba(15, 20, 25, 0.06);
    --lm-pill-hover: rgba(15, 20, 25, 0.11);
    --lm-line: #eff3f4;
    --lm-line-strong: #cfd9de;
  }

  #st-lm-root[data-lm-theme="x-timeline"][data-lm-mode="dark"] {
    --lm-ink: #e7e9ea;
    --lm-muted: #71767b;
    --lm-faint: #5b6065;
    --lm-bg: #000000;
    --lm-glass: #000000;
    --lm-drawer-bg: #000000;
    --lm-card: #000000;
    --lm-card-solid: #000000;
    --lm-card-hover: #080808;
    --lm-recessed: #16181c;
    --lm-pill: rgba(231, 233, 234, 0.08);
    --lm-pill-hover: rgba(231, 233, 234, 0.14);
    --lm-line: #2f3336;
    --lm-line-strong: #3e4144;
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="shell"] {
    background: var(--lm-bg);
  }

  /* Twitter/X Trending #Hashtag Date Strip */
  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trends {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 6px 0 2px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trends::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trend {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-x-blue);
    font-size: 11.5px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trend:hover {
    background: var(--lm-x-blue-soft);
    border-color: var(--lm-x-blue);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trend.is-active {
    background: var(--lm-x-blue);
    color: #ffffff;
    border-color: var(--lm-x-blue);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-trend-n {
    font-family: var(--lm-mono);
    font-size: 10px;
    opacity: 0.72;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-search-box:focus-within {
    border-color: var(--lm-x-blue);
    background: var(--lm-bg);
    box-shadow: 0 0 0 1px var(--lm-x-blue);
  }

  /* Native X 3-Column Underline Profile Tabs + Search + Blue Compose FAB */
  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="controls"] {
    padding: 0;
    gap: 0;
    flex-direction: column;
    align-items: stretch;
    border-bottom: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    width: 100%;
    border-bottom: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab {
    position: relative;
    height: 40px;
    border: none;
    background: transparent;
    color: var(--lm-muted);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab:hover {
    background: var(--lm-pill);
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab.is-active {
    color: var(--lm-ink);
    font-weight: 800;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab.is-active::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 56px;
    height: 3.5px;
    border-radius: 999px;
    background: var(--lm-x-blue);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-search-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-fab {
    position: absolute;
    right: 18px;
    bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    z-index: 10;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    border: none;
    background: var(--lm-x-blue);
    color: #ffffff;
    font-size: 18px;
    box-shadow: 0 6px 20px rgba(29, 155, 240, 0.45);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.18s var(--lm-ease), filter 0.16s ease;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-fab:hover {
    transform: scale(1.06);
    filter: brightness(1.08);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-fab:active {
    transform: scale(0.94);
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="hero"] {
    position: relative;
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid var(--lm-line);
    flex-shrink: 0;
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-banner {
    position: relative;
    height: 82px;
    background: linear-gradient(125deg, color-mix(in srgb, #1d9bf0 34%, var(--lm-recessed)), color-mix(in srgb, var(--lm-ink) 14%, var(--lm-recessed)));
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-banner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 22%;
    opacity: 0.78;
    filter: saturate(1.06);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-banner-tools {
    position: absolute;
    top: 10px;
    right: 12px;
    z-index: 2;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-profile {
    position: relative;
    padding: 0 16px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-ava-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-top: -28px;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-ava {
    width: 58px;
    height: 58px;
    border-radius: 50%;
    border: 3px solid var(--lm-card-solid);
    background: var(--lm-recessed);
    overflow: hidden;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-ava img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-name-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-name {
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-verified {
    color: var(--lm-x-blue);
    font-size: 13px;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-handle {
    font-size: 12px;
    color: var(--lm-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-follow-stats {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 12px;
    color: var(--lm-muted);
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-follow-stats strong {
    color: var(--lm-ink);
    font-weight: 700;
    margin-right: 3px;
  }

  /* Tweet-Style Feed */
  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="feed-scroll"] {
    padding: 0 0 calc(20px + env(safe-area-inset-bottom, 0px));
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="feed"]:not(.is-grid) {
    gap: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
    border-radius: 0;
    border: none;
    border-bottom: 1px solid var(--lm-line);
    background: transparent;
    padding: 12px 16px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:hover {
    background: color-mix(in srgb, var(--lm-ink) 3.5%, transparent);
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="feed"].is-grid {
    padding: 12px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet {
    display: flex;
    gap: 11px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-left {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-ava {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-ava img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-thread-line {
    width: 2px;
    flex: 1;
    min-height: 12px;
    border-radius: 99px;
    background: var(--lm-x-blue);
    opacity: 0.45;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-meta-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    flex: 1;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-time {
    font-size: 11px;
    color: var(--lm-faint);
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-text {
    font-size: 13px;
    line-height: 1.5;
    color: var(--lm-ink);
    opacity: 0.86;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-tweet-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 340px;
    margin-top: 2px;
    color: var(--lm-faint);
    font-family: var(--lm-mono);
    font-size: 11px;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-action {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: none;
    background: transparent;
    color: var(--lm-faint);
    padding: 4px 6px;
    margin-left: -6px;
    border-radius: 999px;
    font-size: 11.5px;
    cursor: pointer;
    transition: color 0.16s ease, background-color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-action:hover,
  #st-lm-root[data-lm-theme="x-timeline"] .lm-x-action.is-active {
    color: var(--lm-x-blue);
    background: var(--lm-x-blue-soft);
  }

  #st-lm-root[data-lm-theme="x-timeline"] [data-lm-part="card"].is-pinned::before {
    background: var(--lm-x-blue);
  }

  #st-lm-root[data-lm-theme="x-timeline"] .lm-chip.is-active,
  #st-lm-root[data-lm-theme="x-timeline"] .lm-icon-btn.is-active {
    background: var(--lm-x-blue);
    border-color: var(--lm-x-blue);
    color: #fff;
  }

  /* ── Character switcher: "who to follow" list (handle-first, follow buttons) ── */
  #st-lm-root[data-lm-theme="x-timeline"] .lm-picker-head {
    padding: 14px 16px 6px;
  }
  #st-lm-root[data-lm-theme="x-timeline"] .lm-picker-title {
    font-family: var(--lm-sans);
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  #st-lm-root[data-lm-theme="x-timeline"] .lm-picker-eyebrow {
    font-family: var(--lm-sans);
    font-size: 8.5px;
    letter-spacing: 0.18em;
    color: var(--lm-x-blue);
  }
  #st-lm-root[data-lm-theme="x-timeline"] .lm-picker-search {
    border-radius: 999px;
    height: 38px;
    margin: 0 16px 6px;
    background: var(--lm-recessed);
  }
  #st-lm-root[data-lm-theme="x-timeline"] .lm-picker-list {
    padding: 0 4px 8px;
  }

  .pk-row {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 11px 12px;
    border: none;
    border-bottom: 1px solid var(--lm-line);
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .pk-row:active {
    background: var(--lm-card-hover);
  }

  .pk-av {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--lm-recessed);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--lm-faint);
  }

  .pk-av img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .pk-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .pk-name {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    font-size: 14.5px;
    font-weight: 700;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pk-name .fa-certificate {
    color: var(--lm-x-blue);
    font-size: 11px;
    flex-shrink: 0;
  }

  .pk-handle {
    font-size: 12.5px;
    color: var(--lm-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pk-go {
    flex-shrink: 0;
    padding: 5px 14px;
    border-radius: 999px;
    background: var(--lm-ink);
    color: var(--lm-card-solid);
    font-size: 12px;
    font-weight: 700;
  }

  .pk-row.is-session .pk-go {
    background: transparent;
    border: 1px solid var(--lm-line-strong);
    color: var(--lm-ink);
  }
  `,
    slots: {
      // X-style "who to follow": @handle under the name, follow-pill on the right
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const rows = entities.map((e) => {
          const isSession = e.key === session;
          const handle = `@${String(e.avatarId || e.name || 'user')
            .replace(/\.(png|jpg|jpeg|webp)$/i, '')
            .toLowerCase()
            .replace(/[^a-z0-9_\u4e00-\u9fa5]/g, '')
            .slice(0, 16) || 'user'}`;
          return `<button type="button" class="pk-row${e.key === viewing ? ' is-viewing' : ''}${isSession ? ' is-session' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-av">${e.avatarUrl
              ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
              : icons.render(e.kind === 'group' ? 'group' : 'character')}</span>
            <span class="pk-main">
              <span class="pk-name">${escapeHtml(e.name)}${e.fav ? icons.render('verified') : ''}</span>
              <span class="pk-handle">${escapeHtml(handle)}</span>
            </span>
            <span class="pk-go">${isSession ? '当前' : '进入'}</span>
          </button>`;
        }).join('');
        return `<div class="pk-people">${rows}</div>`;
      },
      renderControls({ state: s, stats, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-x-tabs" role="tablist">
            <button type="button" class="lm-x-tab ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">Posts <span style="font-size:11px;opacity:0.65">${stats.totalChats}</span></button>
            <button type="button" class="lm-x-tab ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Highlights <span style="font-size:11px;opacity:0.65">${stats.pinnedCount}</span></button>
            <button type="button" class="lm-x-tab ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">Long <span style="font-size:11px;opacity:0.65">${stats.longCount}</span></button>
          </div>
          <div class="lm-x-search-row">
            <div class="lm-search-box" style="height:34px">
              <span class="lm-search-icon">${icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '')}</span>
              <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? 'Search all replies…' : 'Search X posts…'}" autocomplete="off" spellcheck="false">
              ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search">${icons.render('clear')}</button>` : ''}
              <button type="button" class="lm-icon-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="全文搜索">${icons.render('deepSearch')}</button>
            </div>
            <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
            <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换剧情速览模式">${icons.render('viewSplit')}</button>
          </div>
        `;
      },
      renderChrome({ icons }) {
        return `<button type="button" class="lm-x-fab" data-action="new-chat" title="新建聊天" aria-label="新建聊天">${icons.render('newChat')}</button>`;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const chips = [
          `<button type="button" class="lm-x-trend ${!activeKey ? 'is-active' : ''}" data-action="timeline" data-bucket="">#All</button>`,
          ...buckets.slice().reverse().map((b) =>
            `<button type="button" class="lm-x-trend ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} posts">#${escapeHtml(b.label)}<span class="lm-x-trend-n">${b.count}</span></button>`
          ),
        ].join('');
        return `<div class="lm-x-trends" aria-label="Trending Dates">${chips}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
        const coverSrc = ctx.hdAvatarUrl || ctx.avatarUrl || '';
        const avaSrc = ctx.avatarUrl || '';
        const handle = '@' + (ctx.name || 'archive').toLowerCase().replace(/\s+/g, '_');
        return `
          <div class="lm-x-banner">
            ${coverSrc ? `<img src="${escapeHtml(coverSrc)}" alt="">` : ''}
            <div class="lm-x-banner-tools">${toolbarHtml}</div>
          </div>
          <div class="lm-x-profile">
            <div class="lm-x-ava-row">
              <div class="lm-x-ava">
                ${avaSrc ? `<img src="${escapeHtml(avaSrc)}" alt="">` : icons.render(ctx.isGroup ? 'group' : 'character')}
              </div>
              <div class="lm-x-follow-stats">
                <span><strong>${stats.totalChats}</strong>Posts</span>
                <span><strong>${formatCompactNumber(stats.totalMessages)}</strong>Replies</span>
                <span><strong>${escapeHtml(formatBytes(stats.totalBytes))}</strong></span>
              </div>
            </div>
            <div class="lm-x-name-row">
              <span class="lm-x-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-x-verified">${icons.render('verified')}</span>
              <span class="lm-x-handle">${escapeHtml(handle)}</span>
            </div>
            ${buckets.length > 1 ? timelineHtml : ''}
          </div>
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, coverUrl, state, escapeHtml, formatCompactDate, icons }) {
        const ctx = state.ctx;
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-x-tweet">
              <div class="lm-x-tweet-left">
                <div class="lm-x-tweet-ava">
                  ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : icons.render('character')}
                </div>
                ${(isCurrent || isPinned) ? '<span class="lm-x-thread-line"></span>' : ''}
              </div>
              <div class="lm-x-tweet-body">
                <div class="lm-x-tweet-head">
                  <div class="lm-x-tweet-meta-row">
                    ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                    ${titleHtml}
                    <span class="lm-x-tweet-time">· ${escapeHtml(formatCompactDate(item.timestamp))}</span>
                  </div>
                  ${isEditing
                    ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                    : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
                  }
                </div>
                ${item.preview ? `<div class="lm-x-tweet-text">${escapeHtml(item.preview)}</div>` : ''}
                <div class="lm-x-tweet-bar">
                  <button type="button" class="lm-x-action" data-action="peek" data-file="${escapeHtml(item.fileName)}" title="速览对话">${icons.render('messages')}<span>${item.messageCount}</span></button>
                  <button type="button" class="lm-x-action ${isPinned ? 'is-active' : ''}" data-action="pin" data-file="${escapeHtml(item.fileName)}" title="置顶 / 书签">${icons.render(isPinned ? 'bookmarkSolid' : 'bookmark')}</button>
                  <button type="button" class="lm-x-action" data-action="rename" data-file="${escapeHtml(item.fileName)}" title="重命名">${icons.render('rename')}</button>
                  <button type="button" class="lm-x-action" data-action="export-jsonl" data-file="${escapeHtml(item.fileName)}" title="导出 JSONL">${icons.render('import')}</button>
                  <span style="font-size:10px;opacity:0.7">${escapeHtml(item.fileSizeStr)}</span>
                </div>
              </div>
            </div>
          </article>
        `;
      },
    },
  };

  // === MODULE: themes/ph-hub.js ===
  // Flagship Theme 4: ChatHub (PH) — Iconic Pitch-Black & Amber-Orange Video Platform Aesthetic
  LM.themes = LM.themes || {};
  LM.themes.phHub = {
    id: 'ph-hub',
    name: 'ChatHub',
    description: '经典黑橙视频站风 · 缩略图进度条卡片 · 沉浸暗夜高对比',
    icon: 'fa-solid fa-play',
    category: 'app',
    swatch: ['#111111', '#ff9000'],
    timelineVariant: 'tabs',
    pickerMeta: {
      eyebrow: 'CHANNELS',
      title: '切换频道',
      placeholder: '搜索频道或创作者…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: channel grid (16:9 thumbnails) ── */
  #st-lm-root[data-lm-theme="ph-hub"] .lm-picker-head { padding: 16px 16px 6px; }
  #st-lm-root[data-lm-theme="ph-hub"] .lm-picker-eyebrow { color: var(--lm-accent); letter-spacing: 0.2em; }
  #st-lm-root[data-lm-theme="ph-hub"] .lm-picker-title {
    font-family: var(--lm-sans); font-size: 20px; font-weight: 800; letter-spacing: -0.02em;
  }
  #st-lm-root[data-lm-theme="ph-hub"] .lm-picker-search {
    border-radius: 10px; height: 38px; margin: 0 16px 6px; background: var(--lm-recessed);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-picker-list { padding: 2px 10px 10px; }

  .pk-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px; padding: 8px 2px 18px;
  }
  .pk-cell {
    display: flex; flex-direction: column; gap: 7px; padding: 0; border: none; background: none; text-align: left; cursor: pointer;
  }
  .pk-thumb {
    position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 8px;
    background-color: var(--lm-recessed); background-size: cover; background-position: 50% 22%;
    overflow: hidden; border: 1px solid var(--lm-line);
  }
  .pk-cell.is-viewing .pk-thumb {
    border-color: var(--lm-accent); box-shadow: 0 0 0 2px rgba(255, 144, 0, 0.22);
  }
  .pk-dur {
    position: absolute; right: 5px; bottom: 5px; padding: 1px 5px; border-radius: 3px;
    background: rgba(0, 0, 0, 0.78); color: #fff; font-family: var(--lm-mono);
    font-size: 8.5px; letter-spacing: 0.04em;
  }
  .pk-cell.is-viewing .pk-dur { background: var(--lm-accent); color: #141414; font-weight: 700; }
  .pk-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0 2px; }
  .pk-name {
    font-size: 12.5px; font-weight: 700; color: var(--lm-ink); line-height: 1.3;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .pk-sub { font-size: 10px; color: var(--lm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #st-lm-root[data-lm-theme="ph-hub"] {
    --lm-accent: #ff9000;
    --lm-solid: #ff9000;
    --lm-solid-ink: #000000;
    --lm-radius-shell: 12px;
    --lm-radius-card: 8px;
  }

  #st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="dark"] {
    --lm-ink: #f5f5f5;
    --lm-muted: #a3a3a3;
    --lm-faint: #737373;
    --lm-bg: #0b0b0b;
    --lm-glass: #151515;
    --lm-drawer-bg: #111111;
    --lm-card: #161616;
    --lm-card-solid: #0f0f0f;
    --lm-card-hover: #1f1f1f;
    --lm-recessed: #1c1c1c;
    --lm-pill: rgba(255, 255, 255, 0.08);
    --lm-pill-hover: rgba(255, 255, 255, 0.14);
    --lm-line: rgba(255, 255, 255, 0.09);
    --lm-line-strong: rgba(255, 144, 0, 0.42);
  }

  #st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="light"] {
    --lm-ink: #141414;
    --lm-muted: #555555;
    --lm-faint: #7a7a7a;
    --lm-bg: #f6f5f2;
    --lm-glass: #ffffff;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #f6f5f2;
    --lm-card-hover: #fffbf4;
    --lm-recessed: #eceae5;
    --lm-pill: rgba(20, 20, 20, 0.06);
    --lm-pill-hover: rgba(20, 20, 20, 0.11);
    --lm-line: rgba(20, 20, 20, 0.09);
    --lm-line-strong: rgba(255, 144, 0, 0.55);
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="shell"] {
    background: var(--lm-bg);
    border: 1px solid rgba(255, 144, 0, 0.28);
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="hero"] {
    padding: 12px 16px;
    border-bottom: 2px solid var(--lm-line);
    background: var(--lm-card-solid);
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="dark"] [data-lm-part="hero"] {
    background: #000000;
  }

  /* Native Video-Site Controls: Dark Search + Orange Search Button + Category Strip */
  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="controls"] {
    padding: 8px 14px;
    gap: 8px;
    flex-direction: column;
    align-items: stretch;
    background: var(--lm-card-solid);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-bar {
    display: flex;
    align-items: stretch;
    height: 36px;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-bar .lm-search-input {
    padding: 0 12px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-go {
    width: 44px;
    border: none;
    background: #ff9000;
    color: #000000;
    font-size: 14px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cats {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cats::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat {
    height: 28px;
    padding: 0 11px;
    border-radius: 4px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    color: var(--lm-muted);
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat.is-active {
    background: #ff9000;
    color: #000000;
    border-color: #ff9000;
  }

  /* Authentic 16:9 Full-Width Mobile Video Feed Card */
  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-card-inner {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 8;
    max-height: 158px;
    flex-shrink: 0;
    background: #050505;
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-info-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ch-ava {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    border: 1.5px solid #ff9000;
    background: #1a1a1a;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ch-ava img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* Video Player Chapter Scrubber Bar (fixed-width chapter segments, never over-stretches on few dates) */
  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-scrubber {
    display: flex;
    align-items: flex-end;
    gap: 5px;
    padding: 6px 8px 5px;
    border-radius: 6px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-scrubber::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap {
    flex: 0 0 46px;
    width: 46px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-heat {
    height: 16px;
    display: flex;
    align-items: flex-end;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-heat-fill {
    width: 100%;
    min-height: 3px;
    border-radius: 2px 2px 0 0;
    background: rgba(255, 144, 0, 0.28);
    transition: background-color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap:hover .lm-ph-heat-fill {
    background: rgba(255, 144, 0, 0.65);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-heat-fill {
    background: #ff9000;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-track {
    position: relative;
    height: 4px;
    border-radius: 2px;
    background: var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-track {
    background: #ff9000;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-track::after {
    content: "";
    position: absolute;
    right: -3px;
    top: 50%;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #ff9000;
    border: 1.5px solid #000;
    transform: translateY(-50%);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ts {
    font-family: var(--lm-mono);
    font-size: 8.5px;
    color: var(--lm-faint);
    text-align: center;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-ts {
    color: #ff9000;
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-brand {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    flex: 1;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-word {
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 5px;
    background: #ff9000;
    color: #000000;
    font-size: 15px;
    font-weight: 900;
    letter-spacing: -0.02em;
    line-height: 1.1;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-subbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-family: var(--lm-mono);
    font-size: 11px;
    color: #a3a3a3;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-tag-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba(255, 144, 0, 0.16);
    color: #ff9000;
    font-weight: 700;
    font-size: 10px;
  }

  /* Video Card Style */
  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"] {
    padding: 0;
    border-radius: 8px;
    overflow: hidden;
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"]:hover {
    border-color: rgba(255, 144, 0, 0.55);
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"].is-pinned::before {
    background: #ff9000;
    z-index: 3;
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="feed"].is-grid .lm-ph-thumb {
    aspect-ratio: 16 / 10;
    max-height: 112px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 20%;
    opacity: 0.78;
    transition: transform 0.35s var(--lm-ease), opacity 0.2s ease;
  }

  #st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"]:hover .lm-ph-thumb img {
    transform: scale(1.06);
    opacity: 0.96;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-duration {
    position: absolute;
    right: 5px;
    bottom: 6px;
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(0, 0, 0, 0.86);
    color: #fff;
    font-family: var(--lm-mono);
    font-size: 9.5px;
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-hd {
    position: absolute;
    left: 5px;
    top: 5px;
    padding: 1px 5px;
    border-radius: 3px;
    background: #ff9000;
    color: #000;
    font-family: var(--lm-mono);
    font-size: 8.5px;
    font-weight: 900;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    background: rgba(255, 255, 255, 0.16);
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-progress > span {
    display: block;
    height: 100%;
    background: #ff9000;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-info {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 5px;
  }

  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-channel {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10.5px;
    font-weight: 700;
    color: #ff9000;
  }

  @media (max-width: 720px) {
    #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 186px;
    }
    #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-word {
      font-size: 16px;
    }
    #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-badge {
      font-size: 13px;
    }
  }
  `,
    slots: {
      // Hub-style channel grid: 16:9 stills with a duration-style corner badge
      renderCharacterPicker({ entities, state, escapeHtml }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const cells = entities.map((e) => {
          const isSession = e.key === session;
          const sub = e.kind === 'group'
            ? `${e.memberCount || 0} 位成员`
            : (e.lastChat ? `最近 · ${e.lastChat}` : '角色频道');
          const bg = e.avatarUrl ? ` style="background-image:url('${escapeHtml(e.avatarUrl)}')"` : '';
          return `<button type="button" class="pk-cell${e.key === viewing ? ' is-viewing' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-thumb"${bg}><span class="pk-dur">${isSession ? '当前' : (e.kind === 'group' ? 'GROUP' : 'CH')}</span></span>
            <span class="pk-meta">
              <span class="pk-name">${escapeHtml(e.name)}</span>
              <span class="pk-sub">${escapeHtml(sub)}</span>
            </span>
          </button>`;
        }).join('');
        return `<div class="pk-grid">${cells}</div>`;
      },
      renderControls({ state: s, stats, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-ph-search-bar">
            <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? 'Search all video transcripts…' : 'Search videos…'}" autocomplete="off" spellcheck="false">
            ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search" style="align-self:center;margin-right:4px">${icons.render('clear')}</button>` : ''}
            <button type="button" class="lm-ph-search-go" data-action="toggle-deep" title="${s.deepSearch ? '当前：全文搜索（点击切回标题）' : '切换全文搜索'}">${icons.render(s.deepSearch ? 'deepSearch' : 'search')}</button>
          </div>
          <div class="lm-ph-cats">
            <div class="lm-ph-cat-group">
              <button type="button" class="lm-ph-cat ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">All (${stats.totalChats})</button>
              <button type="button" class="lm-ph-cat ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Favorites (${stats.pinnedCount})</button>
              <button type="button" class="lm-ph-cat ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">4K Long (${stats.longCount})</button>
            </div>
            <div class="lm-ph-cat-group">
              <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
              <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'grid' ? 'list' : 'grid'}" title="${s.layout === 'grid' ? '当前：双列网格（点击切回列表）' : '当前：单列列表（点击切换网格）'}">${icons.render(s.layout === 'grid' ? 'viewGrid' : 'viewList')}</button>
              <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换速览模式">${icons.render('viewSplit')}</button>
            </div>
          </div>
        `;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const segs = buckets.map((b) => {
          const h = Math.max(3, Math.round(3 + b.ratio * 13));
          const active = activeKey === b.key;
          return `
            <button type="button" class="lm-ph-chap ${active ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} videos (${b.messages} msg)">
              <span class="lm-ph-heat"><span class="lm-ph-heat-fill" style="height:${h}px"></span></span>
              <span class="lm-ph-track"></span>
              <span class="lm-ph-ts">${escapeHtml(b.label)}</span>
            </button>
          `;
        }).join('');
        return `<div class="lm-ph-scrubber" aria-label="Chapter Scrubber">${segs}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
        return `
          <div class="lm-ph-top">
            <div class="lm-ph-brand">
              <span class="lm-ph-word" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-ph-badge">Hub</span>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-ph-subbar">
            <span class="lm-ph-tag-pill">${icons.render('verified')} VERIFIED CHANNEL</span>
            <span>${stats.totalChats} VIDEOS · ${formatCompactNumber(stats.totalMessages)} MSG · ${escapeHtml(formatBytes(stats.totalBytes))}</span>
          </div>
          ${buckets.length > 1 ? timelineHtml : ''}
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, coverUrl, state, escapeHtml, formatCompactDate, icons }) {
        const ctx = state.ctx;
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const pct = Math.min(100, Math.max(12, Math.round((item.messageCount / 120) * 100)));
        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-ph-card-inner">
              <div class="lm-ph-thumb">
                ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : ''}
                ${isCurrent ? '<span class="lm-ph-hd">LIVE</span>' : (item.messageCount >= 50 ? '<span class="lm-ph-hd">4K</span>' : '')}
                <span class="lm-ph-duration">${item.messageCount} MSG</span>
                <span class="lm-ph-progress"><span style="width:${pct}%"></span></span>
              </div>
              <div class="lm-ph-info-row">
                ${ctx.avatarUrl ? `<div class="lm-ph-ch-ava"><img src="${escapeHtml(ctx.avatarUrl)}" alt=""></div>` : ''}
                <div class="lm-ph-info" style="padding:0">
                  <div class="lm-card-top">
                    <div class="lm-card-title-wrap">
                      ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                      ${titleHtml}
                    </div>
                    ${isEditing
                      ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                      : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
                    }
                  </div>
                  ${item.preview ? `<div class="lm-card-preview">${escapeHtml(item.preview)}</div>` : ''}
                  <div class="lm-card-meta">
                    <span class="lm-ph-channel">${escapeHtml(ctx.name)}</span>
                    <span>${escapeHtml(item.fileSizeStr)}</span>
                    <span>${escapeHtml(formatCompactDate(item.timestamp))}</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        `;
      },
    },
  };

  // === MODULE: themes/paper-journal.js ===
  // Flagship Theme 6: Paper Journal — Warm Cream Parchment, Espresso Serif Typography & Wax-Seal Crimson Accents
  LM.themes = LM.themes || {};
  LM.themes.paperJournal = {
    id: 'paper-journal',
    name: 'Paper Journal',
    description: '复古手账信笺 · 暖纸墨香衬线体 · 火漆红书签印记',
    icon: 'fa-solid fa-book-open',
    category: 'editorial',
    swatch: ['#9e3a32', '#d4b483'],
    timelineVariant: 'tabs',
    pickerMeta: {
      eyebrow: 'TABLE OF CONTENTS',
      title: '目录',
      placeholder: '翻找名字…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: journal index cards (No. + wax seal) ── */
  #st-lm-root[data-lm-theme="paper-journal"] .lm-picker-head {
    padding: 16px 18px 8px; border-bottom: 1px dashed var(--lm-line-strong);
  }
  #st-lm-root[data-lm-theme="paper-journal"] .lm-picker-eyebrow { color: var(--lm-accent); letter-spacing: 0.2em; }
  #st-lm-root[data-lm-theme="paper-journal"] .lm-picker-title {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 22px; font-weight: 600; letter-spacing: 0.04em;
  }
  #st-lm-root[data-lm-theme="paper-journal"] .lm-picker-search {
    border-radius: 2px; height: 36px; margin: 0 18px 8px;
    background: color-mix(in srgb, var(--lm-ink) 4%, transparent);
  }
  #st-lm-root[data-lm-theme="paper-journal"] .lm-picker-list { padding: 0 12px 10px; }

  .pk-row {
    display: flex; align-items: center; gap: 12px; width: 100%;
    margin-top: 10px; padding: 12px 14px 12px 12px;
    border: 1px solid var(--lm-line);
    border-left: 3px solid var(--lm-accent);
    border-radius: 3px;
    background:
      repeating-linear-gradient(180deg, transparent 0, transparent 27px, color-mix(in srgb, var(--lm-ink) 5%, transparent) 27px, color-mix(in srgb, var(--lm-ink) 5%, transparent) 28px),
      var(--lm-card);
    text-align: left; cursor: pointer;
  }
  .pk-row:active { transform: translateY(1px); }
  .pk-row.is-viewing {
    background:
      repeating-linear-gradient(180deg, transparent 0, transparent 27px, color-mix(in srgb, var(--lm-ink) 6%, transparent) 27px, color-mix(in srgb, var(--lm-ink) 6%, transparent) 28px),
      color-mix(in srgb, var(--lm-accent) 7%, var(--lm-card));
  }
  .pk-no {
    flex-shrink: 0; font-family: var(--lm-mono); font-size: 9px; letter-spacing: 0.08em;
    color: var(--lm-faint); writing-mode: vertical-rl; text-orientation: mixed;
    padding: 2px 0;
  }
  .pk-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .pk-title {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 15.5px; font-weight: 600; color: var(--lm-ink);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-sub {
    font-size: 10.5px; color: var(--lm-muted); font-style: italic;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-seal {
    flex-shrink: 0; width: 9px; height: 9px; border-radius: 50%;
    background: var(--lm-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--lm-accent) 22%, transparent);
  }
  #st-lm-root[data-lm-theme="paper-journal"] {
    --lm-radius-shell: 20px;
    --lm-radius-card: 10px;
  }

  #st-lm-root[data-lm-theme="paper-journal"][data-lm-mode="light"] {
    --lm-ink: #2c221b;
    --lm-muted: #6c5b4c;
    --lm-faint: #9b8876;
    --lm-accent: #9e3a32;
    --lm-bg: #f6f1e7;
    --lm-glass: #fbf8f1;
    --lm-drawer-bg: #f8f3e9;
    --lm-card: #fcf9f2;
    --lm-card-solid: #f6f1e7;
    --lm-card-hover: #fffdf8;
    --lm-recessed: #efe8da;
    --lm-pill: rgba(44, 34, 27, 0.06);
    --lm-pill-hover: rgba(44, 34, 27, 0.12);
    --lm-line: rgba(44, 34, 27, 0.12);
    --lm-line-strong: rgba(44, 34, 27, 0.24);
    --lm-solid: #9e3a32;
    --lm-solid-ink: #fdf9f3;
  }

  #st-lm-root[data-lm-theme="paper-journal"][data-lm-mode="dark"] {
    --lm-ink: #ebe1d1;
    --lm-muted: #a69682;
    --lm-faint: #786a5a;
    --lm-accent: #d96256;
    --lm-bg: #1a1613;
    --lm-glass: #221d19;
    --lm-drawer-bg: #1e1916;
    --lm-card: #241e1a;
    --lm-card-solid: #1a1613;
    --lm-card-hover: #2c2520;
    --lm-recessed: #211c18;
    --lm-pill: rgba(235, 225, 209, 0.07);
    --lm-pill-hover: rgba(235, 225, 209, 0.13);
    --lm-line: rgba(235, 225, 209, 0.11);
    --lm-line-strong: rgba(217, 98, 86, 0.4);
    --lm-solid: #d96256;
    --lm-solid-ink: #1a1613;
  }

  #st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="shell"] {
    background:
      radial-gradient(color-mix(in srgb, var(--lm-ink) 6%, transparent) 1px, transparent 0),
      var(--lm-bg);
    background-size: 18px 18px;
    border: 1px solid var(--lm-line-strong);
  }

  #st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="hero"] {
    padding: 14px 18px 0;
    border-bottom: 1px double var(--lm-line-strong);
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  /* Postage-Stamp / Red Ink Date Chops (手账日期印章) */
  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamps {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 4px 2px 10px;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamps::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 2px;
    border: 1px dashed var(--lm-line-strong);
    background: var(--lm-card);
    color: var(--lm-muted);
    font-family: var(--lm-serif);
    font-size: 11px;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.18s var(--lm-ease), color 0.16s ease, border-color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp:hover {
    color: var(--lm-accent);
    border-color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp.is-active {
    color: var(--lm-accent);
    border: 1.5px solid var(--lm-accent);
    background: color-mix(in srgb, var(--lm-accent) 10%, var(--lm-card));
    font-weight: 700;
    transform: rotate(-3deg);
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-search-box {
    border-radius: 0;
    border: none;
    border-bottom: 1.5px solid var(--lm-line-strong);
    background: transparent;
    padding-left: 4px;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-search-box:focus-within {
    border-bottom-color: var(--lm-accent);
    box-shadow: none;
    background: transparent;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-vol {
    font-family: var(--lm-serif);
    font-style: italic;
    font-size: 11px;
    color: var(--lm-accent);
    letter-spacing: 0.04em;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-name {
    font-family: var(--lm-serif);
    font-size: 21px;
    font-weight: 700;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-colophon {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--lm-serif);
    font-size: 11.5px;
    color: var(--lm-muted);
    padding-top: 6px;
    border-top: 1px dashed var(--lm-line);
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-pj-title-block {
    min-width: 0;
    flex: 1;
  }

  #st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="card"] {
    box-shadow: 0 2px 8px -4px rgba(44, 34, 27, 0.14);
  }

  #st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="card"].is-pinned::before {
    background: #9e3a32;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-card-title {
    font-family: var(--lm-serif);
    font-size: 14px;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-card-preview {
    font-family: var(--lm-serif);
    font-style: italic;
  }

  #st-lm-root[data-lm-theme="paper-journal"] .lm-card-active-dot {
    color: #9e3a32;
  }
  `,
    slots: {
      // Table of contents: numbered entries on ruled paper, wax-seal dot for favourites
      renderCharacterPicker({ entities, state, escapeHtml }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const rows = entities.map((e, i) => {
          const isSession = e.key === session;
          const sub = e.kind === 'group'
            ? `${e.memberCount || 0} 位成员`
            : (e.lastChat ? `最近 · ${e.lastChat}` : '尚无记录');
          return `<button type="button" class="pk-row${e.key === viewing ? ' is-viewing' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-no">No.${String(i + 1).padStart(2, '0')}</span>
            <span class="pk-main">
              <span class="pk-title">${escapeHtml(e.name)}${isSession ? ' · 当前' : ''}</span>
              <span class="pk-sub">${escapeHtml(sub)}</span>
            </span>
            ${e.fav ? '<span class="pk-seal" title="已收藏"></span>' : ''}
          </button>`;
        }).join('');
        return `<div class="pk-toc">${rows}</div>`;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const stamps = buckets.slice().reverse().map((b) =>
          `<button type="button" class="lm-pj-stamp ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 卷">${escapeHtml(b.label)} · ${b.count}卷</button>`
        ).join('');
        return `<div class="lm-pj-stamps" aria-label="日期印章">${stamps}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
        return `
          <div class="lm-pj-top">
            <div class="lm-pj-title-block">
              <div class="lm-pj-vol">Chronicle · Vol. ${stats.totalChats}</div>
              <div class="lm-pj-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</div>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-pj-colophon">
            <span>共收录 ${stats.totalChats} 卷 · ${formatCompactNumber(stats.totalMessages)} 段对话</span>
            <span>${escapeHtml(formatBytes(stats.totalBytes))}</span>
          </div>
          ${buckets.length > 1 ? timelineHtml : ''}
        `;
      },
    },
  };

  // === MODULE: themes/pica-comic.js ===
  // Flagship Theme: Pica Comic — Iconic PicACG Pink & White Manga Reader Aesthetic
  LM.themes = LM.themes || {};
  LM.themes.picaComic = {
    id: 'pica-comic',
    name: 'Pica Comic',
    description: '仿哔咔漫画站 · 粉白二次元本子库 · 竖版封面与页数标签',
    icon: 'fa-solid fa-heart',
    category: 'app',
    swatch: ['#f27aa9', '#e85c93'],
    timelineVariant: 'tabs',
    pickerMeta: {
      eyebrow: 'CHARACTER SHELF',
      title: '角色书架',
      placeholder: '搜索角色 / 群组…',
      tip: '点封面只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: 3-column manga shelf ── */
  #st-lm-root[data-lm-theme="pica-comic"] .lm-picker-head { padding: 16px 16px 6px; }
  #st-lm-root[data-lm-theme="pica-comic"] .lm-picker-eyebrow { color: var(--lm-accent); letter-spacing: 0.18em; }
  #st-lm-root[data-lm-theme="pica-comic"] .lm-picker-title {
    font-family: var(--lm-sans); font-size: 20px; font-weight: 800; letter-spacing: -0.01em;
  }
  #st-lm-root[data-lm-theme="pica-comic"] .lm-picker-search { border-radius: 999px; height: 38px; margin: 0 16px 6px; }
  #st-lm-root[data-lm-theme="pica-comic"] .lm-picker-list { padding: 2px 10px 10px; }

  .pk-shelf {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 9px; padding: 8px 2px 20px;
  }
  .pk-cell {
    display: flex; flex-direction: column; gap: 6px; padding: 0; border: none; background: none; cursor: pointer; text-align: left;
  }
  .pk-cover {
    position: relative; width: 100%; aspect-ratio: 3 / 4; border-radius: 8px; overflow: hidden;
    background: var(--lm-recessed); border: 1px solid var(--lm-line);
    box-shadow: 0 6px 14px -8px rgba(0, 0, 0, 0.45);
  }
  .pk-cell.is-viewing .pk-cover {
    border-color: var(--lm-accent); box-shadow: 0 0 0 2px rgba(237, 108, 158, 0.28), 0 6px 14px -8px rgba(0, 0, 0, 0.45);
  }
  .pk-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pk-vol {
    position: absolute; left: 0; bottom: 0; padding: 2px 6px;
    background: var(--lm-accent); color: #fff;
    font-family: var(--lm-mono); font-size: 8.5px; font-weight: 700; letter-spacing: 0.04em;
    border-top-right-radius: 6px;
  }
  .pk-now {
    position: absolute; right: 4px; top: 4px; padding: 1px 5px; border-radius: 3px;
    background: rgba(255, 255, 255, 0.92); color: #a3315c; font-size: 8.5px; font-weight: 800;
  }
  .pk-title {
    font-size: 11.5px; font-weight: 700; color: var(--lm-ink); line-height: 1.3;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; padding: 0 2px;
  }
  .pk-sub { font-size: 9.5px; color: var(--lm-faint); padding: 0 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #st-lm-root[data-lm-theme="pica-comic"] {
    --lm-radius-shell: 22px;
    --lm-radius-card: 12px;
  }

  #st-lm-root[data-lm-theme="pica-comic"][data-lm-mode="light"] {
    --lm-ink: #262228;
    --lm-muted: #6e6472;
    --lm-faint: #9d92a3;
    --lm-accent: #ed6c9e;
    --lm-bg: #f6f4f7;
    --lm-glass: #ffffff;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #f6f4f7;
    --lm-card-hover: #fff8fb;
    --lm-recessed: #f0ebf2;
    --lm-pill: rgba(237, 108, 158, 0.1);
    --lm-pill-hover: rgba(237, 108, 158, 0.18);
    --lm-line: rgba(38, 34, 40, 0.08);
    --lm-line-strong: rgba(237, 108, 158, 0.35);
    --lm-solid: #ed6c9e;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="pica-comic"][data-lm-mode="dark"] {
    --lm-ink: #f4edf6;
    --lm-muted: #b0a2b8;
    --lm-faint: #7d6e85;
    --lm-accent: #ff7eb3;
    --lm-bg: #151118;
    --lm-glass: #1f1924;
    --lm-drawer-bg: #1a151f;
    --lm-card: #211b27;
    --lm-card-solid: #151118;
    --lm-card-hover: #2a2232;
    --lm-recessed: #241d2a;
    --lm-pill: rgba(255, 126, 179, 0.12);
    --lm-pill-hover: rgba(255, 126, 179, 0.22);
    --lm-line: rgba(255, 255, 255, 0.08);
    --lm-line-strong: rgba(255, 126, 179, 0.42);
    --lm-solid: #ff7eb3;
    --lm-solid-ink: #1a1118;
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="shell"] {
    background: var(--lm-bg);
    border: 1px solid var(--lm-line-strong);
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="hero"] {
    padding: 0;
    border-bottom: 1px solid var(--lm-line);
    background: var(--lm-card);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }

  /* Manga Volume Shelf (单行本卷数条) */
  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vols {
    display: flex;
    align-items: stretch;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 2px 0;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vols::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vol {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 1px;
    padding: 4px 8px 4px 10px;
    border-radius: 5px;
    border: 1px solid var(--lm-line);
    border-left: 4px solid var(--lm-accent);
    background: var(--lm-recessed);
    color: var(--lm-ink);
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.14s ease, background-color 0.16s ease, border-color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vol:hover {
    transform: translateY(-1px);
    border-color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vol.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vol-d {
    font-family: var(--lm-mono);
    font-size: 10px;
    font-weight: 700;
    line-height: 1.2;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-vol-c {
    font-size: 9px;
    opacity: 0.72;
    line-height: 1.1;
  }

  /* Native Pica Compact Search Strip + Iconic Bottom Tab Bar */
  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="controls"] {
    padding: 7px 12px;
    gap: 6px;
    flex-wrap: nowrap;
    background: var(--lm-card);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-bottombar {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border-top: 1px solid var(--lm-line);
    background: var(--lm-card);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-btab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: none;
    background: transparent;
    color: var(--lm-faint);
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    padding: 2px 0;
    transition: color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-btab i {
    font-size: 15px;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-btab.is-active {
    color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-stats {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
    color: var(--lm-muted);
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-stats strong {
    color: var(--lm-accent);
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="card"] {
    padding: 10px;
    border-radius: 12px;
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
    box-shadow: 0 2px 8px -4px rgba(232, 92, 147, 0.14);
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="card"]:hover {
    border-color: var(--lm-line-strong);
    background: var(--lm-card-hover);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
    padding: 12px 16px;
    background: linear-gradient(135deg, #f27aa9 0%, #e85c93 100%);
    color: #ffffff;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-topbar [data-lm-part="toolbar"] {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.32);
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-topbar .lm-icon-btn {
    color: #ffffff;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-topbar .lm-icon-btn.is-active {
    background: #ffffff;
    color: #e85c93;
    border-color: #ffffff;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-brand {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    flex: 1;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-name {
    font-size: 17px;
    font-weight: 800;
    color: #ffffff;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-pill {
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.24);
    font-family: var(--lm-mono);
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.04em;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-sub {
    padding: 8px 16px 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-card {
    display: flex;
    gap: 11px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="feed"].is-grid .lm-pica-card {
    flex-direction: column;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-cover {
    position: relative;
    width: 72px;
    height: 96px;
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
    background: #f0ebf2;
    border: 1px solid rgba(237, 108, 158, 0.2);
  }

  #st-lm-root[data-lm-theme="pica-comic"] [data-lm-part="feed"].is-grid .lm-pica-cover {
    width: 100%;
    height: 116px;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 18%;
    display: block;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-ribbon {
    position: absolute;
    top: 4px;
    left: 4px;
    padding: 1px 5px;
    border-radius: 4px;
    background: #e85c93;
    color: #ffffff;
    font-size: 9px;
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-pages {
    position: absolute;
    right: 4px;
    bottom: 4px;
    padding: 1px 5px;
    border-radius: 4px;
    background: rgba(38, 34, 40, 0.78);
    color: #ffffff;
    font-family: var(--lm-mono);
    font-size: 9px;
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 5px;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-author {
    font-size: 11px;
    font-weight: 600;
    color: #e85c93;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-tags {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-tag {
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(237, 108, 158, 0.12);
    color: #d44d82;
    font-size: 9.5px;
    font-weight: 600;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--lm-mono);
    font-size: 10px;
    color: #9d92a3;
  }

  #st-lm-root[data-lm-theme="pica-comic"] .lm-pica-heart {
    color: #ed6c9e;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-weight: 700;
  }
  `,
    slots: {
      // Bookshelf: portrait covers with a volume badge, 3 per row
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const cells = entities.map((e, i) => {
          const isSession = e.key === session;
          const sub = e.kind === 'group' ? `${e.memberCount || 0} 位成员` : (e.lastChat || '角色');
          return `<button type="button" class="pk-cell${e.key === viewing ? ' is-viewing' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-cover">
              ${e.avatarUrl ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">` : icons.render(e.kind === 'group' ? 'group' : 'character')}
              <span class="pk-vol">No.${String(i + 1).padStart(2, '0')}</span>
              ${isSession ? '<span class="pk-now">当前</span>' : ''}
            </span>
            <span class="pk-title">${escapeHtml(e.name)}</span>
            <span class="pk-sub">${escapeHtml(sub)}</span>
          </button>`;
        }).join('');
        return `<div class="pk-shelf">${cells}</div>`;
      },
      renderControls({ state: s, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-search-box" style="height:34px">
            <span class="lm-search-icon" style="color:var(--lm-accent)">${icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '')}</span>
            <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? '搜索全部剧情正文…' : '搜索本子 / 标题…'}" autocomplete="off" spellcheck="false">
            ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search">${icons.render('clear')}</button>` : ''}
            <button type="button" class="lm-icon-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="全文搜索">${icons.render('deepSearch')}</button>
          </div>
          <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'grid' ? 'list' : 'grid'}" title="${s.layout === 'grid' ? '当前：书架网格（点击切回列表）' : '当前：列表视图（点击切换网格）'}">${icons.render(s.layout === 'grid' ? 'viewGrid' : 'viewList')}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换速览">${icons.render('viewSplit')}</button>
        `;
      },
      renderChrome({ state: s, stats, icons }) {
        return `
          <nav class="lm-pica-bottombar" aria-label="哔咔底栏">
            <button type="button" class="lm-pica-btab ${s.filter === 'all' && !s.backupsOpen ? 'is-active' : ''}" data-action="filter" data-filter="all">${icons.render('filterAll')}<span>全部 (${stats.totalChats})</span></button>
            <button type="button" class="lm-pica-btab ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">${icons.render('filterPinned')}<span>收藏 (${stats.pinnedCount})</span></button>
            <button type="button" class="lm-pica-btab ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">${icons.render('filterLong')}<span>长篇 (${stats.longCount})</span></button>
            <button type="button" class="lm-pica-btab ${s.backupsOpen ? 'is-active' : ''}" data-action="toggle-backups">${icons.render('backups')}<span>备份</span></button>
          </nav>
        `;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const vols = buckets.slice().reverse().map((b, i) => `
          <button type="button" class="lm-pica-vol ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 话">
            <span class="lm-pica-vol-d">${escapeHtml(b.label)}</span>
            <span class="lm-pica-vol-c">${b.count}话 · ${b.messages}P</span>
          </button>
        `).join('');
        return `<div class="lm-pica-vols" aria-label="连载卷数">${vols}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
        return `
          <div class="lm-pica-topbar">
            <div class="lm-pica-brand">
              <span class="lm-pica-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-pica-pill">PicACG</span>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-pica-sub">
            <div class="lm-pica-stats">
              <span>共收录 <strong>${stats.totalChats}</strong> 本 · <strong>${formatCompactNumber(stats.totalMessages)}P</strong></span>
              <span>${escapeHtml(formatBytes(stats.totalBytes))}</span>
            </div>
            ${buckets.length > 1 ? timelineHtml : ''}
          </div>
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, coverUrl, state, escapeHtml, formatCompactDate, icons }) {
        const ctx = state.ctx;
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

        const tags = [];
        if (isCurrent) tags.push('正在看');
        if (isPinned) tags.push('收藏置顶');
        if (item.messageCount >= 50) tags.push('长篇');
        tags.push(item.fileSizeStr);

        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-pica-card">
              <div class="lm-pica-cover">
                ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : ''}
                ${isCurrent ? '<span class="lm-pica-ribbon">连载中</span>' : (item.messageCount >= 50 ? '<span class="lm-pica-ribbon">完结</span>' : '')}
                <span class="lm-pica-pages">${item.messageCount}P</span>
              </div>
              <div class="lm-pica-info">
                <div class="lm-card-top">
                  <div class="lm-card-title-wrap">
                    ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                    ${titleHtml}
                  </div>
                  ${isEditing
                    ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                    : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
                  }
                </div>
                <div class="lm-pica-author">${escapeHtml(ctx.name)}</div>
                ${item.preview ? `<div class="lm-card-preview">${escapeHtml(item.preview)}</div>` : ''}
                <div class="lm-pica-tags">${tags.map((t) => `<span class="lm-pica-tag">${escapeHtml(t)}</span>`).join('')}</div>
                <div class="lm-pica-foot">
                  <span class="lm-pica-heart"><i class="fa-fw fa-solid fa-heart" aria-hidden="true"></i>${item.messageCount}</span>
                  <span>${escapeHtml(formatCompactDate(item.timestamp))}</span>
                </div>
              </div>
            </div>
          </article>
        `;
      },
    },
  };

  // === MODULE: themes/nature-journal.js ===
  // Flagship Theme: Nature Journal — Iconic Academic Journal Aesthetic (Clean White, Serif Masthead, Crimson & Scholar Blue)
  LM.themes = LM.themes || {};
  LM.themes.natureJournal = {
    id: 'nature-journal',
    name: 'Nature',
    description: '仿 Nature 学术顶刊 · 极简纯白衬线刊头 · 论文摘要与发表时间轴',
    icon: 'fa-solid fa-graduation-cap',
    category: 'app',
    swatch: ['#1a1a1a', '#c41230'],
    timelineVariant: 'tabs',
    supportsGrid: false,
    pickerMeta: {
      eyebrow: 'AUTHOR INDEX',
      title: 'Authors',
      placeholder: 'Search authors…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: journal author index (three-line table) ── */
  #st-lm-root[data-lm-theme="nature-journal"] .lm-picker-head { padding: 16px 18px 6px; border-bottom: 2px solid var(--lm-ink); }
  #st-lm-root[data-lm-theme="nature-journal"] .lm-picker-eyebrow {
    color: var(--lm-accent); letter-spacing: 0.22em;
  }
  #st-lm-root[data-lm-theme="nature-journal"] .lm-picker-title {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 22px; font-weight: 700; letter-spacing: -0.01em;
  }
  #st-lm-root[data-lm-theme="nature-journal"] .lm-picker-search {
    border: none; border-bottom: 1px solid var(--lm-line); border-radius: 0;
    height: 38px; margin: 10px 18px 12px; background: transparent; padding-left: 2px;
  }
  #st-lm-root[data-lm-theme="nature-journal"] .lm-picker-list { padding: 0 8px 8px; }

  .pk-tbl { display: flex; flex-direction: column; padding: 0 4px; }
  .pk-th {
    display: grid; grid-template-columns: 44px minmax(0, 1fr) 84px; gap: 10px;
    padding: 8px 6px 5px; border-bottom: 1px solid var(--lm-ink);
    font-family: var(--lm-serif); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--lm-muted);
  }
  .pk-th span:last-child { text-align: right; }
  .pk-tr {
    display: grid; grid-template-columns: 44px minmax(0, 1fr) 84px; gap: 10px; align-items: center;
    width: 100%; padding: 9px 6px; border: none; border-bottom: 1px solid var(--lm-line);
    background: transparent; text-align: left; cursor: pointer;
  }
  .pk-tr:active { background: var(--lm-recessed); }
  .pk-tr.is-viewing { box-shadow: inset 2px 0 0 var(--lm-accent); }
  .pk-portrait {
    width: 34px; height: 44px; border-radius: 2px; overflow: hidden; background: var(--lm-recessed);
    display: flex; align-items: center; justify-content: center; color: var(--lm-faint); font-size: 12px;
  }
  .pk-portrait img { width: 100%; height: 100%; object-fit: cover; display: block; filter: grayscale(0.25); }
  .pk-author { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .pk-name {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 14px; font-weight: 600; color: var(--lm-ink);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-aff { font-size: 10px; color: var(--lm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pk-ref {
    text-align: right; font-family: var(--lm-mono); font-size: 9px; color: var(--lm-faint);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-tr.is-viewing .pk-ref { color: var(--lm-accent); font-weight: 700; }
  #st-lm-root[data-lm-theme="nature-journal"] {
    --lm-radius-shell: 4px;
    --lm-radius-card: 2px;
  }

  #st-lm-root[data-lm-theme="nature-journal"][data-lm-mode="light"] {
    --lm-ink: #1a1a1a;
    --lm-muted: #555555;
    --lm-faint: #767676;
    --lm-accent: #c41230;
    --lm-nat-link: #006699;
    --lm-bg: #ffffff;
    --lm-glass: #f8f8f8;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #ffffff;
    --lm-card-hover: #fafafa;
    --lm-recessed: #f3f3f3;
    --lm-pill: rgba(26, 26, 26, 0.06);
    --lm-pill-hover: rgba(26, 26, 26, 0.12);
    --lm-line: #e2e2e2;
    --lm-line-strong: #1a1a1a;
    --lm-solid: #1a1a1a;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="nature-journal"][data-lm-mode="dark"] {
    --lm-ink: #e8eaed;
    --lm-muted: #9aa0a6;
    --lm-faint: #737980;
    --lm-accent: #ff4d6d;
    --lm-nat-link: #66b2ff;
    --lm-bg: #111317;
    --lm-glass: #181b21;
    --lm-drawer-bg: #14171c;
    --lm-card: #16191f;
    --lm-card-solid: #111317;
    --lm-card-hover: #1d2129;
    --lm-recessed: #1c2028;
    --lm-pill: rgba(232, 234, 237, 0.08);
    --lm-pill-hover: rgba(232, 234, 237, 0.14);
    --lm-line: #2a2f38;
    --lm-line-strong: #e8eaed;
    --lm-solid: #e8eaed;
    --lm-solid-ink: #111317;
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="shell"] {
    background: var(--lm-bg);
    border: 1px solid var(--lm-line);
    border-top: 4px solid var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="hero"] {
    padding: 0;
    border-bottom: 2px solid var(--lm-line-strong);
    background: var(--lm-bg);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }

  /* Academic Sharp Rectangular Controls (Zero round app pills!) */
  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="controls"] {
    padding: 8px 18px;
    gap: 8px;
    flex-direction: column;
    align-items: stretch;
    background: var(--lm-recessed);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-search-row {
    display: flex;
    align-items: stretch;
    height: 34px;
    border: 1px solid var(--lm-line-strong);
    background: var(--lm-bg);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-search-row .lm-search-input {
    padding: 0 10px;
    font-family: var(--lm-serif);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-search-btn {
    padding: 0 12px;
    border: none;
    background: var(--lm-accent);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    cursor: pointer;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-filter-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-family: var(--lm-serif);
    font-size: 12px;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-flinks {
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-flink {
    border: none;
    background: transparent;
    padding: 2px 0;
    color: var(--lm-muted);
    font-family: var(--lm-serif);
    font-size: 12px;
    cursor: pointer;
    border-bottom: 2px solid transparent;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-flink.is-active {
    color: var(--lm-ink);
    font-weight: 700;
    border-bottom-color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-oa {
    color: #16803c;
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-doi {
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-nat-link);
  }

  /* Fig. 1 — Scientific Publication Histogram (sharp 0px bars, dotted gridline, academic baseline) */
  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-fig {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 6px;
    border-top: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-fig-cap {
    font-family: var(--lm-serif);
    font-size: 10px;
    color: var(--lm-muted);
    display: flex;
    justify-content: space-between;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-fig-cap strong {
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-hist {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: 36px;
    padding: 4px 2px 0;
    border-bottom: 1.5px solid var(--lm-ink);
    background: linear-gradient(to bottom, transparent 48%, var(--lm-line) 49%, transparent 50%);
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-hist::-webkit-scrollbar {
    display: none;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-col {
    flex: 1 0 28px;
    max-width: 48px;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-bar {
    width: 60%;
    min-height: 3px;
    border-radius: 0;
    background: var(--lm-ink);
    opacity: 0.32;
    transition: opacity 0.16s ease, background-color 0.16s ease;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-col:hover .lm-nat-bar {
    opacity: 0.72;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-col.is-active .lm-nat-bar {
    background: var(--lm-accent);
    opacity: 1;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-dates {
    display: flex;
    gap: 6px;
    padding: 0 2px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-date-lbl {
    flex: 1 0 28px;
    max-width: 48px;
    text-align: center;
    font-family: var(--lm-mono);
    font-size: 8.5px;
    color: var(--lm-faint);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-date-lbl.is-active {
    color: var(--lm-accent);
    font-weight: 700;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-logo {
    font-family: var(--lm-serif);
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.04em;
    color: var(--lm-ink);
    line-height: 1;
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-subject {
    font-family: var(--lm-serif);
    font-size: 14px;
    color: var(--lm-muted);
    border-left: 1px solid var(--lm-line);
    padding-left: 10px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-metrics {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-muted);
    flex-wrap: wrap;
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
    border-radius: 0;
    border: none;
    border-bottom: 1px solid var(--lm-line);
    padding: 14px 4px;
    background: transparent;
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:hover {
    background: var(--lm-card-hover);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-card-title {
    font-family: var(--lm-serif);
    font-size: 15.5px;
    font-weight: 700;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="card"]:hover .lm-card-title {
    color: var(--lm-nat-link);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-card-preview {
    font-family: var(--lm-sans);
    font-size: 12.5px;
    line-height: 1.55;
    color: var(--lm-muted);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-cite {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--lm-faint);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-authors {
    font-weight: 600;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 18px;
    background: #1a1a1a;
    color: #e5e5e5;
    font-family: var(--lm-mono);
    font-size: 9.5px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-main {
    padding: 12px 18px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-masthead {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  /* Academic Paper Feed */
  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) {
    gap: 0;
  }

  #st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="card"].is-pinned::before {
    background: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: var(--lm-sans);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lm-muted);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker .is-red {
    color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker .is-open {
    color: var(--lm-nat-link);
  }

  @media (max-width: 720px) {
    #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-main {
      padding: 10px 12px;
    }
    #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-logo {
      font-size: 21px;
    }
  }
  `,
    slots: {
      // Author index table: portrait · name/affiliation · last reference
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const rows = entities.map((e) => {
          const isSession = e.key === session;
          const aff = e.kind === 'group'
            ? `${e.memberCount || 0} members`
            : (e.tags?.length ? e.tags.slice(0, 2).join(', ') : 'Independent');
          const ref = isSession ? 'CURRENT' : (e.lastChat || '—');
          return `<button type="button" class="pk-tr${e.key === viewing ? ' is-viewing' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-portrait">${e.avatarUrl
              ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
              : icons.render(e.kind === 'group' ? 'group' : 'character')}</span>
            <span class="pk-author">
              <span class="pk-name">${escapeHtml(e.name)}</span>
              <span class="pk-aff">${escapeHtml(aff)}</span>
            </span>
            <span class="pk-ref">${escapeHtml(ref.length > 18 ? `${ref.slice(0, 18)}…` : ref)}</span>
          </button>`;
        }).join('');
        return `<div class="pk-tbl">
          <div class="pk-th"><span></span><span>Author</span><span>Last ref.</span></div>
          ${rows}
        </div>`;
      },
      renderControls({ state: s, stats, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-nat-search-row">
            <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? 'Full-text search across articles…' : 'Search articles by title or abstract…'}" autocomplete="off" spellcheck="false">
            ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search" style="align-self:center">${icons.render('clear')}</button>` : ''}
            <button type="button" class="lm-nat-search-btn" data-action="toggle-deep" title="切换全文检索">${s.deepSearch ? 'Full Text' : 'Search'}</button>
          </div>
          <div class="lm-nat-filter-row">
            <div class="lm-nat-flinks">
              <button type="button" class="lm-nat-flink ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">All (${stats.totalChats})</button>
              <button type="button" class="lm-nat-flink ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Featured (${stats.pinnedCount})</button>
              <button type="button" class="lm-nat-flink ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">Reviews (${stats.longCount})</button>
            </div>
            <div style="display:inline-flex;gap:4px">
              <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
              <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换双栏速览">${icons.render('viewSplit')}</button>
            </div>
          </div>
        `;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const cols = buckets.map((b) => {
          const h = Math.max(3, Math.round(3 + b.ratio * 24));
          return `<button type="button" class="lm-nat-col ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} articles (${b.messages} citations)"><span class="lm-nat-bar" style="height:${h}px"></span></button>`;
        }).join('');
        const labels = buckets.map((b) =>
          `<span class="lm-nat-date-lbl ${activeKey === b.key ? 'is-active' : ''}">${escapeHtml(b.label)}</span>`
        ).join('');
        return `
          <div class="lm-nat-fig" aria-label="Publication Distribution">
            <div class="lm-nat-fig-cap"><span><strong>Fig. 1</strong> · Archive distribution by date</span><span>${activeKey ? `Filtered: ${escapeHtml(activeKey)}` : 'Click bar to filter'}</span></div>
            <div class="lm-nat-hist">${cols}</div>
            <div class="lm-nat-dates">${labels}</div>
          </div>
        `;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
        const year = new Date().getFullYear();
        return `
          <div class="lm-nat-strip">
            <span>NATURE PORTFOLIO · ARCHIVE</span>
            <span>VOL. ${year} · ${stats.totalChats} ARTICLES</span>
          </div>
          <div class="lm-nat-main">
            <div class="lm-nat-top">
              <div class="lm-nat-masthead">
                <span class="lm-nat-logo">nature</span>
                <span class="lm-nat-subject" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              </div>
              ${toolbarHtml}
            </div>
            <div class="lm-nat-metrics">
              <span>Articles: ${stats.totalChats} · Citations (msg): ${formatCompactNumber(stats.totalMessages)}</span>
              <span>Dataset: ${escapeHtml(formatBytes(stats.totalBytes))}</span>
            </div>
            ${buckets.length > 1 ? timelineHtml : ''}
          </div>
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, state, escapeHtml, formatCompactDate, icons }) {
        const ctx = state.ctx;
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-nat-kicker">
              <span class="${isPinned ? 'is-red' : ''}">${isPinned ? 'FEATURED ARTICLE' : 'ARTICLE'}</span>
              ${isCurrent ? '<span class="lm-nat-oa">· Open Access</span>' : ''}
              ${item.messageCount >= 50 ? '<span>· REVIEW</span>' : ''}
              <span class="lm-nat-doi">doi:10.st/${String(idx + 1).padStart(4, '0')}</span>
            </div>
            <div class="lm-card-top">
              <div class="lm-card-title-wrap">
                ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                ${titleHtml}
              </div>
              ${isEditing
                ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
              }
            </div>
            ${item.preview ? `<div class="lm-card-preview">${escapeHtml(item.preview)}</div>` : ''}
            <div class="lm-nat-cite">
              <span class="lm-nat-authors">${escapeHtml(ctx.name)} et al.</span>
              <span>Published ${escapeHtml(formatCompactDate(item.timestamp))}</span>
              <span>· ${item.messageCount} msgs</span>
              <span>· ${escapeHtml(item.fileSizeStr)}</span>
            </div>
          </article>
        `;
      },
    },
  };

  // === MODULE: themes/ao3-archive.js ===
  // Flagship Theme: AO3 Archive — Iconic Archive of Our Own Brick-Red Header + Work Blurb + 2x2 Rating Matrix
  LM.themes = LM.themes || {};
  LM.themes.ao3Archive = {
    id: 'ao3-archive',
    name: 'AO3 Archive',
    description: '仿 AO3 同人文库 · 标志性砖红顶栏 · 四格分级徽标与作品条目',
    icon: 'fa-solid fa-feather-pointed',
    category: 'app',
    swatch: ['#990000', '#5a0000'],
    timelineVariant: 'tabs',
    supportsGrid: false,
    pickerMeta: {
      eyebrow: 'AUTHOR INDEX',
      title: '作者目录',
      placeholder: '搜索作者…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: AO3 author index (tags as links) ── */
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-head {
    padding: 14px 16px 10px;
    background: var(--lm-ao3-bar);
    color: #fff;
  }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-head .lm-icon-btn { color: #fff; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-eyebrow { color: rgba(255, 255, 255, 0.72); letter-spacing: 0.16em; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-title {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 19px; font-weight: 700; color: #fff;
  }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-search {
    border: none; border-bottom: 1px solid var(--lm-line-strong);
    border-radius: 0; background: transparent;
    height: 38px; margin: 8px 16px 10px; padding-left: 2px;
  }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-picker-list { padding: 0 6px 8px; }

  .pk-list { display: flex; flex-direction: column; padding: 0 6px; }
  .pk-row {
    display: flex; align-items: flex-start; gap: 10px; width: 100%;
    padding: 12px 10px; border: none; border-bottom: 1px dotted var(--lm-line-strong);
    background: transparent; text-align: left; cursor: pointer;
  }
  .pk-row:active { background: var(--lm-card-hover); }
  .pk-row.is-viewing { box-shadow: inset 2px 0 0 var(--lm-ao3-bar); }
  .pk-av {
    flex-shrink: 0; width: 30px; height: 30px; border-radius: 2px; overflow: hidden;
    border: 1px solid var(--lm-line); background: var(--lm-recessed);
    display: flex; align-items: center; justify-content: center;
    color: var(--lm-faint); font-size: 12px; filter: grayscale(0.2);
  }
  .pk-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pk-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .pk-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
  .pk-name {
    font-family: Georgia, "Noto Serif SC", serif; font-size: 14.5px; font-weight: 700;
    color: var(--lm-ao3-link); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-row.is-viewing .pk-name { text-decoration: underline; text-underline-offset: 3px; }
  .pk-meta {
    margin-left: auto; flex-shrink: 0; max-width: 46%;
    font-size: 10px; color: var(--lm-faint);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-tags { font-size: 10.5px; color: var(--lm-faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pk-tag { color: var(--lm-ao3-link); opacity: 0.85; }
  .pk-dot { color: var(--lm-faint); }
  .pk-now {
    flex-shrink: 0; align-self: center; padding: 1px 6px; border-radius: 2px;
    background: var(--lm-ao3-bar); color: #fff; font-size: 9px; font-weight: 700;
  }
  #st-lm-root[data-lm-theme="ao3-archive"] {
    --lm-radius-shell: 4px;
    --lm-radius-card: 3px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"][data-lm-mode="light"] {
    --lm-ink: #2a2a2a;
    --lm-muted: #595959;
    --lm-faint: #777777;
    --lm-accent: #990000;
    --lm-ao3-bar: #990000;
    --lm-ao3-head: #f4f4f4;
    --lm-ao3-link: #990000;
    --lm-bg: #ffffff;
    --lm-glass: #f6f6f6;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #ffffff;
    --lm-card-hover: #fcfafa;
    --lm-recessed: #f2f2f2;
    --lm-pill: rgba(153, 0, 0, 0.08);
    --lm-pill-hover: rgba(153, 0, 0, 0.14);
    --lm-line: #d4d4d4;
    --lm-line-strong: #990000;
    --lm-solid: #990000;
    --lm-solid-ink: #ffffff;
  }

  /* Authentic AO3 Official "Reversi" Dark Skin! */
  #st-lm-root[data-lm-theme="ao3-archive"][data-lm-mode="dark"] {
    --lm-ink: #e0e0e0;
    --lm-muted: #b0b0b0;
    --lm-faint: #888888;
    --lm-accent: #c84b4b;
    --lm-ao3-bar: #6b1515;
    --lm-ao3-head: #2a2a2a;
    --lm-ao3-link: #e06c6c;
    --lm-bg: #222222;
    --lm-glass: #2c2c2c;
    --lm-drawer-bg: #252525;
    --lm-card: #2c2c2c;
    --lm-card-solid: #222222;
    --lm-card-hover: #333333;
    --lm-recessed: #303030;
    --lm-pill: rgba(255, 255, 255, 0.08);
    --lm-pill-hover: rgba(255, 255, 255, 0.14);
    --lm-line: #444444;
    --lm-line-strong: #c84b4b;
    --lm-solid: #990000;
    --lm-solid-ink: #ffffff;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] [data-lm-part="shell"] {
    background: var(--lm-bg);
    border: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] [data-lm-part="hero"] {
    padding: 0;
    border-bottom: 1px solid var(--lm-line);
    background: var(--lm-bg);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }

  /* Authentic AO3 Classic Inset Search + Beveled Controls (Zero round app pills!) */
  #st-lm-root[data-lm-theme="ao3-archive"] [data-lm-part="controls"] {
    padding: 8px 16px;
    gap: 8px;
    flex-direction: column;
    align-items: stretch;
    background: var(--lm-ao3-head);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-search-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-input {
    flex: 1;
    min-width: 0;
    height: 30px;
    padding: 0 8px;
    border-radius: 2px;
    border: 1px solid var(--lm-line) !important;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.1) !important;
    background: var(--lm-bg) !important;
    color: var(--lm-ink) !important;
    font-family: var(--lm-serif);
    font-size: 12.5px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-btn {
    height: 30px;
    padding: 0 10px;
    border-radius: 3px;
    border: 1px solid var(--lm-line);
    background: var(--lm-card);
    color: var(--lm-ink);
    font-family: var(--lm-serif);
    font-size: 11.5px;
    cursor: pointer;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-btn.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-subbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-family: var(--lm-serif);
    font-size: 11.5px;
  }

  /* Authentic AO3 Inline Underlined Link Filter Box (Zero modern pills!) */
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-filterbox {
    font-family: var(--lm-serif);
    font-size: 11.5px;
    line-height: 1.6;
    color: var(--lm-muted);
    padding: 5px 8px;
    border: 1px solid var(--lm-line);
    background: var(--lm-card);
    border-radius: 2px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-filter-lbl {
    font-weight: 700;
    color: var(--lm-ink);
    margin-right: 6px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-link {
    border: none;
    background: transparent;
    padding: 0 2px;
    margin: 0 2px;
    font-family: var(--lm-serif);
    font-size: 11.5px;
    color: var(--lm-ao3-link);
    border-bottom: 1px dotted var(--lm-faint);
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-link:hover {
    border-bottom-style: solid;
    border-bottom-color: var(--lm-ao3-link);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-link.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    padding: 0 5px;
    border-bottom: none;
    border-radius: 2px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 10px;
    padding: 10px 16px;
    background: var(--lm-ao3-bar);
    color: #ffffff;
    box-shadow: inset 0 -4px 8px rgba(0, 0, 0, 0.22);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-heading {
    padding: 9px 16px 10px;
    background: var(--lm-ao3-head);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-heading-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-family: var(--lm-serif);
    font-size: 13px;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] [data-lm-part="card"] {
    padding: 12px 14px;
    border-radius: 3px;
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-card-title {
    font-family: var(--lm-serif);
    font-size: 14.5px;
    font-weight: 700;
    color: var(--lm-ao3-link);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-byline {
    font-size: 11.5px;
    color: var(--lm-muted);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-tags {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--lm-ink);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-tag.is-strong {
    font-weight: 700;
    background: var(--lm-recessed);
    padding: 1px 5px;
    border-radius: 2px;
    border-bottom: none;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-summary {
    font-family: var(--lm-serif);
    font-size: 12.5px;
    line-height: 1.55;
    color: var(--lm-ink);
    opacity: 0.88;
    border-left: 2px solid var(--lm-line);
    padding-left: 10px;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-stats {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--lm-muted);
    padding-top: 4px;
    border-top: 1px solid var(--lm-line);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-stats dt {
    display: inline;
    color: var(--lm-faint);
    margin-right: 3px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-stats dd {
    display: inline;
    margin: 0;
    font-weight: 600;
    color: var(--lm-ink);
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-bar [data-lm-part="toolbar"] {
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.28);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-bar .lm-icon-btn {
    color: #ffffff;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-bar .lm-icon-btn.is-active {
    background: #ffffff;
    color: #990000;
    border-color: #ffffff;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-brand {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    flex: 1;
    overflow: hidden;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-logo {
    font-family: var(--lm-serif);
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #ffffff;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sub {
    font-family: var(--lm-serif);
    font-size: 11px;
    opacity: 0.85;
    flex-shrink: 0;
  }

  @media (max-width: 720px) {
    #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sub {
      display: none;
    }
  }

  #st-lm-root[data-lm-theme="ao3-archive"] [data-lm-part="card"]:hover {
    border-color: var(--lm-accent);
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-header {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
  }

  /* Iconic AO3 2x2 Four-Square Rating / Category / Warning / Complete Matrix */
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-matrix {
    display: grid;
    grid-template-columns: repeat(2, 16px);
    grid-template-rows: repeat(2, 16px);
    gap: 2px;
    flex-shrink: 0;
    margin-top: 2px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq {
    width: 16px;
    height: 16px;
    border-radius: 2px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 9px;
    font-weight: 800;
    color: #ffffff;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq.is-rating { background: #990000; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq.is-cat { background: #2c6e9b; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq.is-warn { background: #d17a17; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq.is-done { background: #2f7d32; }
  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-sq.is-wip { background: #b54545; }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-title-col {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  #st-lm-root[data-lm-theme="ao3-archive"] .lm-ao3-tag {
    border-bottom: 1px dotted var(--lm-faint);
    padding-bottom: 1px;
  }
  `,
    slots: {
      // Author index: serif names in brick red, tags rendered as AO3-style tag links
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const rows = entities.map((e) => {
          const isSession = e.key === session;
          const tags = (e.tags?.length ? e.tags : [e.kind === 'group' ? 'Group' : 'Character']).slice(0, 3);
          const meta = e.kind === 'group' ? `${e.memberCount || 0} members` : (e.lastChat || '');
          return `<button type="button" class="pk-row${e.key === viewing ? ' is-viewing' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-av">${e.avatarUrl
              ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
              : icons.render(e.kind === 'group' ? 'group' : 'character')}</span>
            <span class="pk-main">
              <span class="pk-head">
                <span class="pk-name">${escapeHtml(e.name)}</span>
                <span class="pk-meta">${escapeHtml(meta)}</span>
              </span>
              <span class="pk-tags">${tags.map((t) => `<span class="pk-tag">${escapeHtml(t)}</span>`).join('<span class="pk-dot"> · </span>')}</span>
            </span>
            ${isSession ? '<span class="pk-now">当前</span>' : ''}
          </button>`;
        }).join('');
        return `<div class="pk-list">${rows}</div>`;
      },
      renderControls({ state: s, stats, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-ao3-search-row">
            <input type="text" class="lm-search-input lm-ao3-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? 'Search within work text…' : 'Search within results…'}" autocomplete="off" spellcheck="false">
            <button type="button" class="lm-ao3-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="切换全文检索">${s.deepSearch ? 'Full Text' : 'Search'}</button>
          </div>
          <div class="lm-ao3-subbar">
            <div>
              <span style="font-weight:700;margin-right:4px">Include:</span>
              <button type="button" class="lm-ao3-link ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">All (${stats.totalChats})</button> ·
              <button type="button" class="lm-ao3-link ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Bookmarks (${stats.pinnedCount})</button> ·
              <button type="button" class="lm-ao3-link ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">Longfic (${stats.longCount})</button>
            </div>
            <div style="display:inline-flex;gap:4px">
              <button type="button" class="lm-ao3-btn" data-action="cycle-sort" title="${sortInfo.title}" style="height:24px;padding:0 7px">${icons.render(sortInfo.icon)}</button>
              <button type="button" class="lm-ao3-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换预览" style="height:24px;padding:0 7px">${icons.render('viewSplit')}</button>
            </div>
          </div>
        `;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const links = [
          `<button type="button" class="lm-ao3-link ${!activeKey ? 'is-active' : ''}" data-action="timeline" data-bucket="">All Dates</button>`,
          ...buckets.slice().reverse().map((b) =>
            `<button type="button" class="lm-ao3-link ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}">${escapeHtml(b.label)} (${b.count})</button>`
          ),
        ].join(', ');
        return `<div class="lm-ao3-filterbox"><span class="lm-ao3-filter-lbl">Dates:</span>${links}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
        return `
          <div class="lm-ao3-bar">
            <div class="lm-ao3-brand">
              <span class="lm-ao3-logo" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-ao3-sub">Archive of Our Own</span>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-ao3-heading">
            <div class="lm-ao3-heading-row">
              <span><strong>${stats.totalChats}</strong> Works in ${escapeHtml(ctx.name)}</span>
              <span style="font-size:11px;color:#666">${formatCompactNumber(stats.totalMessages)} Msgs · ${escapeHtml(formatBytes(stats.totalBytes))}</span>
            </div>
            ${buckets.length > 1 ? timelineHtml : ''}
          </div>
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, state, escapeHtml, formatCompactDate, icons }) {
        const ctx = state.ctx;
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-ao3-header">
              <div class="lm-ao3-matrix" aria-hidden="true">
                <span class="lm-ao3-sq is-rating">${item.messageCount >= 50 ? 'E' : 'T'}</span>
                <span class="lm-ao3-sq is-cat"><i class="fa-solid fa-heart"></i></span>
                <span class="lm-ao3-sq is-warn">${isPinned ? '!' : '—'}</span>
                <span class="lm-ao3-sq ${isCurrent ? 'is-wip' : 'is-done'}"><i class="fa-solid ${isCurrent ? 'fa-pen' : 'fa-check'}"></i></span>
              </div>
              <div class="lm-ao3-title-col">
                <div class="lm-card-top">
                  <div class="lm-card-title-wrap">
                    ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                    ${titleHtml}
                  </div>
                  ${isEditing
                    ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                    : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
                  }
                </div>
                <div class="lm-ao3-byline">by <strong>${escapeHtml(ctx.name)}</strong></div>
              </div>
            </div>

            <div class="lm-ao3-tags">
              ${isCurrent ? '<span class="lm-ao3-tag is-strong">Current Session</span>' : ''}
              ${isPinned ? '<span class="lm-ao3-tag is-strong">Bookmarked</span>' : ''}
              ${item.messageCount >= 50 ? '<span class="lm-ao3-tag">Longfic</span>' : '<span class="lm-ao3-tag">One-Shot</span>'}
              <span class="lm-ao3-tag">${escapeHtml(item.fileSizeStr)}</span>
            </div>

            ${item.preview ? `<div class="lm-ao3-summary">${escapeHtml(item.preview)}</div>` : ''}

            <dl class="lm-ao3-stats">
              <span><dt>Msgs:</dt><dd>${item.messageCount}</dd></span>
              <span><dt>Chapters:</dt><dd>${isCurrent ? '1/?' : '1/1'}</dd></span>
              <span><dt>Updated:</dt><dd>${escapeHtml(formatCompactDate(item.timestamp))}</dd></span>
            </dl>
          </article>
        `;
      },
    },
  };

  // === MODULE: themes/jjwxc.js ===
  // Flagship Theme: 晋江文学城 (JJWXC) — Author Column (List) + 3-Col Bookshelf (Grid) + Iconic Red Plum-Blossom Timeline
  LM.themes = LM.themes || {};
  LM.themes.jjwxc = {
    id: 'jjwxc',
    name: '晋江文学城',
    description: '仿晋江文学城 · 作者专栏 + 3列书架 + 标志性小红花时间轴',
    icon: 'fa-solid fa-book-bookmark',
    category: 'app',
    swatch: ['#269f7d', '#e55656'],
    pickerMeta: {
      eyebrow: 'AUTHOR COLUMN',
      title: '作者专栏',
      placeholder: '搜索作者 / 专栏…',
      tip: '点选只切换浏览 · 不会离开当前聊天',
    },
    css: `
  /* ── Character switcher: author column list (square cover + green action) ── */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-head {
    padding: 14px 16px 8px; background: var(--lm-jj-green); color: #fff;
  }
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-head .lm-icon-btn { color: #fff; }
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-eyebrow { color: rgba(255, 255, 255, 0.78); letter-spacing: 0.16em; }
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-title {
    font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 19px; font-weight: 700; color: #fff;
  }
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-search {
    border: none; border-bottom: 1px solid var(--lm-line-strong); border-radius: 0;
    background: transparent; height: 38px; margin: 8px 16px 10px; padding-left: 2px;
  }
  #st-lm-root[data-lm-theme="jjwxc"] .lm-picker-list { padding: 0 8px 8px; }
  
  .pk-row {
    display: flex; align-items: center; gap: 11px; width: 100%;
    padding: 11px 8px; border: none; border-bottom: 1px solid var(--lm-line);
    background: transparent; text-align: left; cursor: pointer;
  }
  .pk-row:active { background: var(--lm-recessed); }
  .pk-cover {
    width: 44px; height: 58px; border-radius: 3px; overflow: hidden; background: var(--lm-recessed);
    border: 1px solid var(--lm-line); flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; color: var(--lm-faint);
  }
  .pk-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pk-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .pk-name {
    font-size: 14.5px; font-weight: 700; color: var(--lm-ink);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-sub {
    font-size: 10.5px; color: var(--lm-faint);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pk-go {
    flex-shrink: 0; padding: 4px 9px; border-radius: 3px;
    border: 1px solid var(--lm-jj-green); color: var(--lm-jj-green);
    font-size: 10.5px; font-weight: 700;
  }
  .pk-row.is-viewing .pk-go { background: var(--lm-jj-green); color: #fff; }
  .pk-row.is-session .pk-name::after {
    content: "当前"; margin-left: 6px; padding: 0 4px; border-radius: 2px;
    background: var(--lm-jj-flower); color: #fff; font-size: 9px; vertical-align: 1px;
  }
  #st-lm-root[data-lm-theme="jjwxc"] {
    --lm-jj-green: #269f7d;
    --lm-jj-green-deep: #1b8869;
    --lm-jj-flower: #e55656;
    --lm-jj-orange: #f27c38;
    --lm-jj-update: #5eb95e;
    --lm-jj-pink: #e46f96;
    --lm-radius-shell: 20px;
    --lm-radius-card: 10px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="light"] {
    --lm-ink: #222625;
    --lm-muted: #66706d;
    --lm-faint: #949e9b;
    --lm-accent: #269f7d;
    --lm-bg: #f6f8f7;
    --lm-glass: #ffffff;
    --lm-drawer-bg: #ffffff;
    --lm-card: #ffffff;
    --lm-card-solid: #ffffff;
    --lm-card-hover: #f3fbf8;
    --lm-recessed: #edf4f1;
    --lm-pill: rgba(38, 159, 125, 0.09);
    --lm-pill-hover: rgba(38, 159, 125, 0.16);
    --lm-line: #e4ece9;
    --lm-line-strong: rgba(38, 159, 125, 0.35);
    --lm-solid: #269f7d;
    --lm-solid-ink: #ffffff;
    --lm-jj-sky: linear-gradient(180deg, rgba(38, 159, 125, 0.14) 0%, rgba(255, 255, 255, 0) 100%);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] {
    --lm-ink: #b8bab9;
    --lm-muted: #808482;
    --lm-faint: #585c5a;
    --lm-accent: #3a9b82;
    --lm-jj-green: #141414;
    --lm-jj-green-deep: #3a9b82;
    --lm-jj-flower: #d9382e;
    --lm-jj-orange: #e06a2c;
    --lm-jj-update: #658b35;
    --lm-jj-pink: #c96488;
    --lm-bg: #141414;
    --lm-glass: #1b1c1b;
    --lm-drawer-bg: #181918;
    --lm-card: #1b1c1b;
    --lm-card-solid: #141414;
    --lm-card-hover: #222423;
    --lm-recessed: #171817;
    --lm-pill: rgba(58, 155, 130, 0.14);
    --lm-pill-hover: rgba(58, 155, 130, 0.24);
    --lm-line: rgba(255, 255, 255, 0.08);
    --lm-line-strong: #276d5b;
    --lm-solid: #3a9b82;
    --lm-solid-ink: #101413;
    --lm-jj-sky: #1b1c1b;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] .lm-jj-topbar {
    border-bottom: 1px solid #245f50;
    color: #c8cac9;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] .lm-jj-top-name {
    color: #c8cac9;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] .lm-jj-topbar [data-lm-part="toolbar"] {
    background: rgba(255, 255, 255, 0.07);
    border-color: rgba(255, 255, 255, 0.12);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] .lm-jj-topbar .lm-icon-btn {
    color: #b8bab9;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"][data-lm-mode="dark"] .lm-jj-topbar .lm-icon-btn.is-active {
    background: #3a9b82;
    color: #101413;
    border-color: #3a9b82;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="shell"] {
    background: var(--lm-bg);
    border: 1px solid var(--lm-line);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="hero"] {
    padding: 0;
    background: var(--lm-card);
    border-bottom: 1px solid var(--lm-line);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }
  
  /* Signature JJWXC Emerald Top Bar — strict single-row no-overlap */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 8px;
    padding: 10px 14px;
    background: var(--lm-jj-green);
    color: #ffffff;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-topbar [data-lm-part="toolbar"] {
    background: rgba(255, 255, 255, 0.18);
    border-color: rgba(255, 255, 255, 0.3);
    flex-shrink: 0;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-topbar .lm-icon-btn {
    color: #ffffff;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-topbar .lm-icon-btn.is-active {
    background: #ffffff;
    color: #1b8869;
    border-color: #ffffff;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-top-title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-top-name {
    font-size: 16px;
    font-weight: 700;
    color: #ffffff;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-v {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #f59e0b;
    color: #ffffff;
    font-size: 9px;
    font-weight: 900;
    flex-shrink: 0;
  }
  
  /* Author Column Strip */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-author {
    padding: 10px 14px 8px;
    background: var(--lm-jj-sky);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-author-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-ava {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    overflow: hidden;
    border: 2px solid var(--lm-card);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
    flex-shrink: 0;
    background: var(--lm-recessed);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-ava img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-author-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-stat-line {
    font-size: 11.5px;
    color: var(--lm-muted);
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-stat-line strong {
    color: var(--lm-jj-green-deep);
    font-weight: 700;
  }
  
  /* Iconic JJWXC Red Plum-Blossom ("小红花") Update Calendar Timeline */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flowers {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 2px 0;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flowers::-webkit-scrollbar {
    display: none;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn {
    position: relative;
    width: 36px;
    height: 36px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--lm-jj-flower);
    transition: transform 0.14s var(--lm-ease);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn:hover {
    transform: scale(1.08);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn svg {
    width: 34px;
    height: 34px;
    display: block;
    overflow: visible;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn .lm-jj-f-path {
    fill: color-mix(in srgb, var(--lm-jj-flower) 10%, transparent);
    stroke: var(--lm-jj-flower);
    stroke-width: 1.9;
    stroke-linejoin: round;
    transition: fill 0.14s ease;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn.is-active .lm-jj-f-path {
    fill: var(--lm-jj-flower);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-text {
    font-family: var(--lm-mono);
    font-size: 11.5px;
    font-weight: 800;
    fill: var(--lm-jj-flower);
    user-select: none;
    pointer-events: none;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-flower-btn.is-active .lm-jj-flower-text {
    fill: #ffffff;
  }
  
  /* Native JJWXC Bookshelf Utility Bar */
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="controls"] {
    padding: 7px 14px;
    gap: 8px;
    flex-wrap: nowrap;
    background: var(--lm-card);
    border-bottom: 1px solid var(--lm-line);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-search {
    flex: 1;
    min-width: 0;
    height: 32px;
    border-radius: 999px;
  }
  
  /* List Mode = Author Column Works */
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--lm-card);
    border: 1px solid var(--lm-line);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-list-card {
    display: flex;
    gap: 11px;
    min-width: 0;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-cover {
    position: relative;
    width: 64px;
    height: 86px;
    border-radius: 6px;
    overflow: hidden;
    flex-shrink: 0;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  
  /* Authentic Diagonal Corner Ribbon (完结 / 有更新) */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-ribbon {
    position: absolute;
    top: 7px;
    right: -18px;
    width: 64px;
    padding: 1.5px 0;
    text-align: center;
    font-size: 8.5px;
    font-weight: 800;
    color: #ffffff;
    transform: rotate(45deg);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-ribbon.is-done {
    background: var(--lm-jj-orange);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-ribbon.is-new {
    background: var(--lm-jj-update);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 4px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-card-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--lm-jj-green-deep);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-tags {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    font-size: 10px;
    color: var(--lm-jj-pink);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-tag-chip {
    padding: 1px 6px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--lm-jj-pink) 11%, transparent);
  }
  
  /* Grid Mode = Authentic 3-Column JJWXC Bookshelf! */
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px 9px;
  }
  
  @media (min-width: 721px) {
    #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid {
      grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
    }
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid [data-lm-part="card"] {
    padding: 0;
    background: transparent;
    border: none;
    box-shadow: none;
    gap: 5px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid .lm-jj-shelf-cover {
    position: relative;
    width: 100%;
    aspect-ratio: 3 / 4;
    border-radius: 6px;
    overflow: hidden;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    box-shadow: 0 3px 10px -4px rgba(0, 0, 0, 0.18);
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid .lm-jj-shelf-cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid .lm-jj-shelf-more {
    position: absolute;
    right: 4px;
    bottom: 4px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.56);
    color: #ffffff;
    font-size: 11px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] [data-lm-part="feed"].is-grid .lm-jj-shelf-title {
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--lm-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-all;
  }
  
  /* JJWXC 4-Tab Bottom Navigation Bar */
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-bottombar {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border-top: 1px solid var(--lm-line);
    background: var(--lm-card);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
    flex-shrink: 0;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-btab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: none;
    background: transparent;
    color: var(--lm-faint);
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-btab i {
    font-size: 15px;
  }
  
  #st-lm-root[data-lm-theme="jjwxc"] .lm-jj-btab.is-active {
    color: var(--lm-jj-green-deep);
  }
  `,
    slots: {
      // Author column: square cover, name + latest update, green "进入专栏"
      renderCharacterPicker({ entities, state, escapeHtml, icons }) {
        const viewing = state.ctx?.key;
        const session = state.sessionCtx?.key;
        const rows = entities.map((e) => {
          const isSession = e.key === session;
          const sub = e.kind === 'group'
            ? `${e.memberCount || 0} 位成员`
            : (e.lastChat ? `最近更新 · ${e.lastChat}` : '暂无作品');
          return `<button type="button" class="pk-row${e.key === viewing ? ' is-viewing' : ''}${isSession ? ' is-session' : ''}"
            data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
            <span class="pk-cover">${e.avatarUrl
              ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
              : icons.render(e.kind === 'group' ? 'group' : 'character')}</span>
            <span class="pk-main">
              <span class="pk-name">${escapeHtml(e.name)}</span>
              <span class="pk-sub">${escapeHtml(sub)}</span>
            </span>
            <span class="pk-go">${isSession ? '专栏' : '进专栏'}</span>
          </button>`;
        }).join('');
        return `<div class="pk-list">${rows}</div>`;
      },
      renderTimeline({ buckets, activeKey, escapeHtml }) {
        if (!buckets.length) return '';
        const flowerPath = 'M15.06 13.2 C13.41 3.68 26.59 3.68 24.94 13.2 C33.48 8.69 37.56 21.23 27.99 22.6 C34.93 29.33 24.26 37.08 20 28.4 C15.74 37.08 5.07 29.33 12.01 22.6 C2.44 21.23 6.52 8.69 15.06 13.2 Z';
        const items = buckets.slice().reverse().map((b) => {
          const dayNum = b.label.split('.').pop() || b.label;
          const active = activeKey === b.key;
          return `
            <button type="button" class="lm-jj-flower-btn ${active ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 本 (${b.messages} 条)">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path class="lm-jj-f-path" d="${flowerPath}"/>
                <text class="lm-jj-flower-text" x="20" y="20.6" text-anchor="middle" dominant-baseline="central">${escapeHtml(dayNum)}</text>
              </svg>
            </button>
          `;
        }).join('');
        return `<div class="lm-jj-flowers" aria-label="小红花更新日历">${items}</div>`;
      },
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
        return `
          <div class="lm-jj-topbar">
            <div class="lm-jj-top-title">
              <span class="lm-jj-top-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-jj-v" title="签约专栏">V</span>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-jj-author">
            <div class="lm-jj-author-row">
              <div class="lm-jj-ava">${ctx.avatarUrl ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">` : ''}</div>
              <div class="lm-jj-author-meta">
                <div class="lm-jj-stat-line">
                  <span>共 <strong>${stats.totalChats}</strong> 本作品</span>
                  <span>累计 <strong>${formatCompactNumber(stats.totalMessages)}</strong> 章/条</span>
                  <span>${escapeHtml(formatBytes(stats.totalBytes))}</span>
                </div>
                ${buckets.length > 1 ? timelineHtml : ''}
              </div>
            </div>
          </div>
        `;
      },
      renderControls({ state: s, sortInfo, escapeHtml, icons }) {
        return `
          <div class="lm-search-box lm-jj-search">
            <span class="lm-search-icon" style="color:var(--lm-jj-green-deep)">${icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '')}</span>
            <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? '搜索全部正文…' : '搜索书名 / 简介…'}" autocomplete="off" spellcheck="false">
            ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search">${icons.render('clear')}</button>` : ''}
            <button type="button" class="lm-icon-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="全文搜索">${icons.render('deepSearch')}</button>
          </div>
          <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'grid' ? 'list' : 'grid'}" title="${s.layout === 'grid' ? '当前：3列书架（点击切回专栏列表）' : '当前：专栏列表（点击切换3列书架）'}">${icons.render(s.layout === 'grid' ? 'viewGrid' : 'viewList')}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换速览">${icons.render('viewSplit')}</button>
        `;
      },
      renderChrome({ state: s, stats, icons }) {
        return `
          <nav class="lm-jj-bottombar" aria-label="晋江底栏">
            <button type="button" class="lm-jj-btab ${s.filter === 'all' && !s.backupsOpen ? 'is-active' : ''}" data-action="filter" data-filter="all">${icons.render('filterAll')}<span>书架 (${stats.totalChats})</span></button>
            <button type="button" class="lm-jj-btab ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">${icons.render('filterPinned')}<span>收藏 (${stats.pinnedCount})</span></button>
            <button type="button" class="lm-jj-btab ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">${icons.render('filterLong')}<span>长篇 (${stats.longCount})</span></button>
            <button type="button" class="lm-jj-btab ${s.backupsOpen ? 'is-active' : ''}" data-action="toggle-backups">${icons.render('backups')}<span>备份</span></button>
          </nav>
        `;
      },
      renderCard({ item, idx, isCurrent, isPinned, isSelected, isEditing, isFocused, coverUrl, state, escapeHtml, formatCompactDate, icons }) {
        const classes = [
          isCurrent ? 'is-current' : '',
          isPinned ? 'is-pinned' : '',
          isSelected ? 'is-selected' : '',
          isEditing ? 'is-editing' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');
  
        const ribbonHtml = isCurrent
          ? '<span class="lm-jj-ribbon is-new">有更新</span>'
          : (item.messageCount >= 50 ? '<span class="lm-jj-ribbon is-done">完结</span>' : '');
  
        // 3-Column Bookshelf Grid Mode (Screenshot 1!)
        if (state.layout === 'grid' && !isEditing) {
          return `
            <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
              <div class="lm-jj-shelf-cover">
                ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : ''}
                ${ribbonHtml}
                ${state.batchMode ? `<span class="lm-card-check" style="position:absolute;left:5px;top:5px;background:var(--lm-card)">${isSelected ? icons.render('check') : ''}</span>` : ''}
                <button type="button" class="lm-jj-shelf-more" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>
              </div>
              <div class="lm-jj-shelf-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</div>
            </article>
          `;
        }
  
        // Author Column List Mode (Screenshot 3!)
        const titleHtml = isEditing
          ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
          : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;
  
        return `
          <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
            <div class="lm-jj-list-card">
              <div class="lm-jj-cover">
                ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : ''}
                ${ribbonHtml}
              </div>
              <div class="lm-jj-info">
                <div class="lm-card-top">
                  <div class="lm-card-title-wrap">
                    ${state.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
                    ${titleHtml}
                  </div>
                  ${isEditing
                    ? `<div style="display:inline-flex;gap:2px"><button type="button" class="lm-icon-btn is-active" data-action="rename-save">${icons.render('check')}</button><button type="button" class="lm-icon-btn" data-action="rename-cancel">${icons.render('close')}</button></div>`
                    : `<button type="button" class="lm-icon-btn" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作">${icons.render('more')}</button>`
                  }
                </div>
                ${item.preview ? `<div class="lm-card-preview">${escapeHtml(item.preview)}</div>` : ''}
                <div class="lm-jj-tags">
                  ${isCurrent ? '<span class="lm-jj-tag-chip">连载中</span>' : ''}
                  ${isPinned ? '<span class="lm-jj-tag-chip">已收藏</span>' : ''}
                  <span class="lm-jj-tag-chip">${item.messageCount} 章/条</span>
                  <span class="lm-jj-tag-chip">${escapeHtml(item.fileSizeStr)}</span>
                  <span style="margin-left:auto;font-family:var(--lm-mono);font-size:10px;color:var(--lm-faint)">${escapeHtml(formatCompactDate(item.timestamp))}</span>
                </div>
              </div>
            </div>
          </article>
        `;
      },
    },
  };

  // === MODULE: ui/dialogs.js ===
  // Confirm / prompt dialogs, self-drawn (never the browser's native confirm).
  // Extracted from renderer.js verbatim; the renderer only needs isOpen() plus the three
  // entry points, so the resolve state can live here instead of in the view layer.
  LM.dialogs = ({ getRoot, deps }) => {
    let confirmResolver = null;
    let confirmMode = 'confirm'; // 'confirm' | 'prompt'
  
    function close(accepted = false) {
      const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
      let result = accepted === 'extra' ? 'extra' : Boolean(accepted);
      if (confirmMode === 'prompt') {
        const input = slot?.querySelector('.lm-confirm-input');
        result = accepted ? (input ? input.value : '') : null;
      }
      if (slot) {
        slot.classList.remove('is-open');
        slot.innerHTML = '';
      }
      const resolve = confirmResolver;
      confirmResolver = null;
      confirmMode = 'confirm';
      if (resolve) resolve(result);
    }
  
    function confirm({ title = '请确认', message = '', confirmLabel = '确认', cancelLabel = '取消', danger = false, warn = '', extraLabel = '' } = {}) {
      if (confirmResolver) close(false);
      const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
      if (!slot) return Promise.resolve(true);
  
      return new Promise((resolve) => {
        confirmResolver = resolve;
        confirmMode = 'confirm';
        slot.innerHTML = `
          <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
          <div class="lm-confirm-card" role="alertdialog" aria-modal="true" aria-label="${deps.escapeHtml(title)}">
            <div class="lm-confirm-title">${deps.escapeHtml(title)}</div>
            <div class="lm-confirm-msg">${deps.escapeHtml(message)}</div>
            ${warn ? `<div class="lm-confirm-warn">${deps.escapeHtml(warn)}</div>` : ''}
            <div class="lm-confirm-actions">
              <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${deps.escapeHtml(cancelLabel)}</button>
              ${extraLabel ? `<button type="button" class="lm-confirm-btn" data-action="confirm-extra">${deps.escapeHtml(extraLabel)}</button>` : ''}
              <button type="button" class="lm-confirm-btn ${danger ? 'is-danger' : 'is-primary'}" data-action="confirm-ok">${deps.escapeHtml(confirmLabel)}</button>
            </div>
          </div>
        `;
        slot.classList.add('is-open');
      });
    }
  
    function prompt({ title = '请输入', message = '', placeholder = '', defaultValue = '', confirmLabel = '确定', cancelLabel = '取消' } = {}) {
      if (confirmResolver) close(false);
      const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
      if (!slot) return Promise.resolve(null);
  
      return new Promise((resolve) => {
        confirmResolver = resolve;
        confirmMode = 'prompt';
        slot.innerHTML = `
          <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
          <div class="lm-confirm-card" role="dialog" aria-modal="true" aria-label="${deps.escapeHtml(title)}">
            <div class="lm-confirm-title">${deps.escapeHtml(title)}</div>
            ${message ? `<div class="lm-confirm-msg">${deps.escapeHtml(message)}</div>` : ''}
            <input type="text" class="lm-confirm-input" value="${deps.escapeHtml(defaultValue)}" placeholder="${deps.escapeHtml(placeholder)}" autocomplete="off" spellcheck="false">
            <div class="lm-confirm-actions">
              <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${deps.escapeHtml(cancelLabel)}</button>
              <button type="button" class="lm-confirm-btn is-primary" data-action="confirm-ok">${deps.escapeHtml(confirmLabel)}</button>
            </div>
          </div>
        `;
        slot.classList.add('is-open');
        const input = slot.querySelector('.lm-confirm-input');
        if (input) {
          input.focus();
          input.select();
          input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') { ev.preventDefault(); close(true); }
          });
        }
      });
    }

    function isOpen() {
      return Boolean(confirmResolver);
    }

    return { confirm, prompt, close, isOpen };
  };

  // === MODULE: core/guard.js ===
  // Takes over the chat operations OTHER scripts perform on our behalf.
  //
  // The tavern exposes exactly one public surface to extensions (`globalThis.SillyTavern`),
  // and `getContext()` hands out `renameChat`. Deleting is not in there at all, so the only
  // hook for a delete is the HTTP request itself.
  //
  // Two rules keep this honest:
  //   1. Nothing is intercepted while our panel is off screen. A dialog nobody can see must
  //      never sit in front of someone else's action.
  //   2. A cancelled delete still answers the caller with a success-shaped no-op, because
  //      there is no way to say "vetoed" over HTTP without making the caller show an error.
  //      Nothing was deleted, so the caller's own refresh shows the truth.
  LM.guard = (() => {
    const { host, toast } = LM.env;
    const ROOT_ID = 'st-lm-root';
    const DELETE_RE = /\/api\/(?:chats|backups)\/delete\b/;

    let originalGetContext = null;
    let originalFetch = null;
    let depth = 0;           // our own requests must never bounce back into a dialog
    let ask = null;          // the renderer's dialog instance, lent to us once it exists
    let ops = null;          // how to actually rename, so the result looks like ours

    /** Pure: is this a chat-deletion request? Exported for the tests. */
    function isChatDelete(url, method) {
      return String(method || '').toUpperCase() === 'DELETE' && DELETE_RE.test(String(url || ''));
    }

    /** Pure: `Save 12.jsonl` and `Save 12` must land on the same new name. */
    function normalizeChatName(name) {
      return String(name || '').trim().replace(/\.jsonl$/i, '').trim();
    }

    function enabled() {
      const s = (LM.store && LM.store.state) || {};
      return { rename: s.takeoverRename !== false, remove: Boolean(s.takeoverDelete) };
    }

    /** The dialogs are a factory: the renderer owns the instance and lends it to us here. */
    function useDialogs(instance) {
      ask = instance || null;
    }

    /** The renderer's own rename path (pins, covers, cache), preferred over the tavern's. */
    function useChatOps(next) {
      ops = next || null;
    }

    /** Dialogs mount inside the panel, so they only exist (and are only visible) while it is open. */
    function canAsk() {
      if (!ask || typeof ask.confirm !== 'function' || typeof ask.prompt !== 'function') return false;
      const root = host.document ? host.document.getElementById(ROOT_ID) : null;
      return Boolean(root && root.classList && root.classList.contains('is-open'));
    }

    /**
     * Renaming has to land in the folder the caller means. The tavern renames in the *session*
     * character, while our own path renames in whatever entity the panel is showing — so while
     * the user is browsing another character the two disagree and we must not take over.
     */
    function viewingSession() {
      const s = (LM.store && LM.store.state) || {};
      return Boolean(s.ctx?.valid && s.sessionCtx?.valid && s.ctx.key === s.sessionCtx.key);
    }

    function patchContext() {
      const api = host.SillyTavern;
      if (!api || typeof api.getContext !== 'function' || api.getContext.__lmGuarded) return false;
      originalGetContext = api.getContext;
      const patched = function patchedGetContext(...args) {
        const ctx = originalGetContext.apply(this, args);
        if (!ctx || typeof ctx.renameChat !== 'function' || ctx.renameChat.__lmGuarded) return ctx;
        const rename = ctx.renameChat;
        const wrapped = async function patchedRenameChat(oldFileName, newName) {
          if (!enabled().rename || !canAsk() || !viewingSession()) return rename.call(ctx, oldFileName, newName);
          // The tavern speaks in bare names (it appends .jsonl itself), so accept either form
          const current = normalizeChatName(newName);
          const oldBase = normalizeChatName(oldFileName);
          const answer = await ask.prompt({
            title: '其他脚本要重命名聊天存档',
            message: `「${oldBase}」→ 输入新的名字。取消则这条请求不会执行。`,
            defaultValue: current,
            confirmLabel: '重命名',
            cancelLabel: '取消',
          });
          if (answer === null || answer === undefined) {
            toast('info', '已取消其他脚本的重命名请求');
            return undefined;
          }
          const finalName = normalizeChatName(answer) || current;
          // Prefer our own rename so pins, covers and the cached list stay in sync, and so the
          // tavern's "Renaming chat…" loader never covers the panel. Fall back to the tavern if
          // our path refuses (a chat we do not own) or throws.
          if (finalName !== current && ops && typeof ops.renameTo === 'function') {
            try {
              const res = await ops.renameTo(oldBase, finalName);
              if (res && res.ok !== false) return res;
            } catch (err) {
              console.warn('[LogManager:guard] own rename failed, handing over to the tavern:', err);
            }
          }
          return rename.call(ctx, oldBase, finalName);
        };
        wrapped.__lmGuarded = true;
        ctx.renameChat = wrapped;
        return ctx;
      };
      patched.__lmGuarded = true;
      api.getContext = patched;
      return true;
    }

    function patchFetch() {
      if (typeof host.fetch !== 'function' || host.fetch.__lmGuarded) return false;
      originalFetch = host.fetch;
      const patched = function patchedFetch(input, init) {
        let url = '';
        let method = 'GET';
        if (typeof input === 'string') url = input;
        else if (input && typeof input === 'object') {
          url = input.url || '';
          method = input.method || method;
        }
        if (init && init.method) method = init.method;
        if (depth > 0 || !isChatDelete(url, method) || !enabled().remove || !canAsk()) {
          return originalFetch.call(this, input, init);
        }
        return (async () => {
          const ok = await ask.confirm({
            title: '其他脚本要删除聊天存档',
            message: `请求删除：${url.split('/').pop()}。取消则不会删除，也不会报错。`,
            confirmLabel: '删除',
            cancelLabel: '不删',
            danger: true,
          });
          if (!ok) {
            toast('info', '已取消其他脚本的删除请求');
            const body = JSON.stringify({ ok: true, cancelled: 'logmanager' });
            return new host.Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
          }
          depth += 1;
          try {
            return await originalFetch.call(host, input, init);
          } finally {
            depth -= 1;
          }
        })();
      };
      patched.__lmGuarded = true;
      host.fetch = patched;
      return true;
    }

    /** Install or remove both hooks to match the current preferences. Idempotent. */
    function sync() {
      const p = enabled();
      if (p.rename && !host.SillyTavern?.getContext?.__lmGuarded) patchContext();
      if (p.remove && host.fetch && !host.fetch.__lmGuarded) patchFetch();
      if (!p.rename && host.SillyTavern?.getContext?.__lmGuarded && originalGetContext) {
        host.SillyTavern.getContext = originalGetContext;
        originalGetContext = null;
      }
      if (!p.remove && host.fetch?.__lmGuarded && originalFetch) {
        host.fetch = originalFetch;
        originalFetch = null;
      }
    }

    function destroy() {
      if (host.SillyTavern?.getContext?.__lmGuarded && originalGetContext) {
        host.SillyTavern.getContext = originalGetContext;
      }
      if (host.fetch?.__lmGuarded && originalFetch) host.fetch = originalFetch;
      originalGetContext = null;
      originalFetch = null;
      depth = 0;
      ask = null;
      ops = null;
    }

    return { sync, destroy, useDialogs, useChatOps, isChatDelete, normalizeChatName };
  })();

  // === MODULE: ui/picker.js ===
  // Cross-entity switcher: a self-contained page inside the shell. It renders into its own
  // slot and only reads entity metadata, so it was extracted verbatim from renderer.js.
  LM.pickerPanel = ({ getRoot, deps }) => {
    function pickerRowHtml(entity, idx, s) {
      const isViewing = s.ctx?.key === entity.key;
      const isSession = s.sessionCtx?.key === entity.key;
      const meta = [];
      if (entity.kind === 'group') meta.push(`${entity.memberCount || 0} 位成员`);
      else if (entity.tags?.length) meta.push(entity.tags.slice(0, 2).join(' · '));
      if (entity.lastChat) meta.push(`最近 · ${entity.lastChat}`);
      return `
        <button type="button" class="lm-pick-row ${isViewing ? 'is-viewing' : ''} ${isSession ? 'is-session' : ''}"
          data-action="pick-entity" data-key="${deps.escapeHtml(entity.key)}" role="option" aria-selected="${isViewing}">
          <span class="lm-pick-idx">${String(idx + 1).padStart(2, '0')}</span>
          <span class="lm-pick-portrait">${entity.avatarUrl
            ? `<img src="${deps.escapeHtml(entity.avatarUrl)}" alt="" loading="lazy" decoding="async">`
            : deps.icons.render(entity.kind === 'group' ? 'group' : 'character')}</span>
          <span class="lm-pick-main">
            <span class="lm-pick-name-row">
              <span class="lm-pick-name">${deps.escapeHtml(entity.name)}</span>
              ${entity.fav ? `<i class="lm-pick-star fa-solid fa-star" title="已收藏" aria-label="收藏"></i>` : ''}
            </span>
            <span class="lm-pick-sub">${deps.escapeHtml(meta.join(' · ') || (entity.kind === 'group' ? '群组' : '角色'))}</span>
          </span>
          ${isSession
            ? `<span class="lm-pick-badge">当前</span>`
            : isViewing
              ? `<span class="lm-pick-badge is-soft">浏览中</span>`
              : `<span class="lm-pick-go">${deps.icons.render('chevronRight')}</span>`}
        </button>
      `;
    }
  
    // A freshly opened picker rises in; filtering inside it must not blink, so the class is
    // only applied on the open transition and removed again once the last row has landed.
    let wasOpen = false;
  
    function staggerRows(listEl) {
      const rows = [...new Set([...listEl.children, ...listEl.querySelectorAll('button')])];
      rows.forEach((el, i) => {
        el.style.animationDelay = `${Math.min(i, 14) * 24}ms`;
      });
      listEl.classList.add('is-fresh');
      LM.env.host.setTimeout(() => {
        listEl.classList.remove('is-fresh');
        rows.forEach((el) => { el.style.animationDelay = ''; });
      }, 900);
    }
  
    function render() {
      const slot = getRoot()?.querySelector('[data-lm-part="picker-slot"]');
      if (!slot) return;
      const s = deps.store.state;
  
      if (!s.pickerOpen) {
        wasOpen = false;
        slot.classList.remove('is-open');
        slot.innerHTML = '';
        return;
      }
  
      const fresh = !wasOpen;
      wasOpen = true;
  
      slot.classList.add('is-open');
  
      const activeTheme = deps.themeEngine.getActiveTheme();
      const all = Array.isArray(s.entities) ? s.entities : [];
      const q = s.pickerQuery.trim().toLowerCase();
      const favCount = all.filter((e) => e.fav).length;
      const list = all.filter((e) => {
        if (s.pickerFavOnly && !e.fav) return false;
        if (!q) return true;
        return e.name.toLowerCase().includes(q) || String(e.lastChat || '').toLowerCase().includes(q);
      });
      const previewing = deps.isAway(s) && Boolean(s.sessionCtx?.valid);
  
      // Mount the shell ONCE so the search input survives filtering (no IME / focus loss)
      let card = slot.querySelector('[data-lm-part="picker"]');
      if (!card) {
        const meta = activeTheme?.pickerMeta || {};
        slot.innerHTML = `
          <div class="lm-picker-scrim" data-action="close-picker"></div>
          <div data-lm-part="picker" role="dialog" aria-modal="true" aria-label="${deps.escapeHtml(meta.title || '切换角色')}">
            <div class="lm-picker-head">
              <div class="lm-picker-heading">
                <span class="lm-picker-eyebrow">${deps.escapeHtml(meta.eyebrow || 'SELECT PORTRAIT · 档案目录')}</span>
                <span class="lm-picker-title">${deps.escapeHtml(meta.title || '切换角色')}</span>
              </div>
              <button type="button" class="lm-icon-btn" data-action="close-picker" title="关闭" aria-label="关闭">${deps.icons.render('close')}</button>
            </div>
            <div class="lm-picker-search">
              ${deps.icons.render('search')}
              <input type="text" class="lm-picker-input" placeholder="${deps.escapeHtml(meta.placeholder || '搜索角色 / 群组…')}" autocomplete="off" spellcheck="false" value="${deps.escapeHtml(s.pickerQuery)}">
              <button type="button" class="lm-icon-btn lm-picker-clear" data-action="clear-picker-query" title="清空搜索" aria-label="清空搜索">${deps.icons.render('clear')}</button>
            </div>
            <div class="lm-picker-chips"></div>
            <div class="lm-picker-return-slot"></div>
            <div class="lm-picker-list" data-lm-part="picker-list" role="listbox" aria-label="角色与群组"></div>
            <div class="lm-picker-foot"><span class="lm-picker-count"></span><span class="lm-picker-tip">${deps.escapeHtml(meta.tip || '点选只切换浏览 · 不会离开当前聊天')}</span></div>
          </div>
        `;
        card = slot.querySelector('[data-lm-part="picker"]');
      }
  
      const returnSlot = card.querySelector('.lm-picker-return-slot');
      if (returnSlot) {
        returnSlot.innerHTML = previewing ? `
          <button type="button" class="lm-picker-return" data-action="back-to-session">
            <span class="lm-pick-portrait is-tiny">${s.sessionCtx.avatarUrl ? `<img src="${deps.escapeHtml(s.sessionCtx.avatarUrl)}" alt="">` : ''}</span>
            <span class="lm-picker-return-text">正在预览「${deps.escapeHtml(s.ctx.name || '')}」· 回到「${deps.escapeHtml(s.sessionCtx.name || '')}」</span>
            <span class="lm-picker-return-go">${deps.icons.render('chevronRight')}</span>
          </button>` : '';
      }
  
      const chipsEl = card.querySelector('.lm-picker-chips');
      if (chipsEl) {
        chipsEl.innerHTML = favCount
          ? `<button type="button" class="lm-pick-chip ${s.pickerFavOnly ? '' : 'is-active'}" data-action="picker-fav-filter" data-fav="0">全部 <b>${all.length}</b></button>
             <button type="button" class="lm-pick-chip ${s.pickerFavOnly ? 'is-active' : ''}" data-action="picker-fav-filter" data-fav="1"><i class="fa-fw fa-solid fa-star" aria-hidden="true"></i>收藏 <b>${favCount}</b></button>`
          : '';
      }
  
      const listEl = card.querySelector('[data-lm-part="picker-list"]');
      if (listEl) {
        listEl.innerHTML = typeof activeTheme?.slots?.renderCharacterPicker === 'function'
          ? activeTheme.slots.renderCharacterPicker({ entities: list, state: s, escapeHtml: deps.escapeHtml, icons: deps.icons })
          : (list.length
            ? list.map((entity, idx) => pickerRowHtml(entity, idx, s)).join('')
            : `<div class="lm-picker-empty">${deps.icons.render('empty')}<span>${q ? '没有匹配的角色' : (s.pickerFavOnly ? '还没有收藏任何角色' : '还没有任何角色')}</span></div>`);
        if (fresh) staggerRows(listEl);
      }
  
      const countEl = card.querySelector('.lm-picker-count');
      if (countEl) countEl.textContent = s.pickerFavOnly
        ? `收藏 ${favCount} · 共 ${all.length}`
        : `${all.length} 个角色 / 群组`;
      const clearBtn = card.querySelector('.lm-picker-clear');
      if (clearBtn) clearBtn.style.display = q ? '' : 'none';
    }
  
    /** Switch the panel to browse another entity (never touches the live session). */
  
    return { render };
  };

  // === MODULE: ui/peek.js ===
  // Live story peek and the backup preview that replaces it. Both render message lists into
  // their own slots; the peek module keeps no state of its own, it only reads store.state.
  LM.peekPanel = ({ getRoot, deps }) => {
    function peekMsgHtml(m) {
      const ts = deps.parseTimestamp(m.sendDate);
      const dateLabel = ts ? deps.formatCompactDate(ts) : (m.sendDate || '');
      // Defensive: one 200KB message must never bloat the DOM
      const text = m.mes.length > 2000 ? `${m.mes.slice(0, 2000)}…` : m.mes;
      return `
        <div class="lm-peek-msg ${m.isUser ? 'is-user' : ''}">
          <div class="lm-peek-msg-head">
            <span class="lm-peek-msg-name">${deps.escapeHtml(m.name)}</span>
            <span class="lm-peek-msg-date">${deps.escapeHtml(dateLabel)}</span>
          </div>
          <div class="lm-peek-msg-text">${deps.escapeHtml(text)}</div>
        </div>
      `;
    }
  
    function render() {
      const slot = getRoot().querySelector('[data-lm-part="peek-slot"]');
      if (!slot) return;
      const s = deps.store.state;
      const isMobile = deps.host.innerWidth <= 720;
      // A backup preview owns a full-cover sheet of its own, so the inline peek must step aside
      const shouldShow = !(s.peekIsBackup && s.peekFile)
        && (Boolean(s.peekFile) || (s.layout === 'split' && !isMobile));
  
      if (!shouldShow) {
        slot.classList.remove('is-visible');
        slot.innerHTML = '';
        return;
      }
  
      slot.classList.add('is-visible');
  
      // Mount outer <aside> ONCE so switching chats or finishing load NEVER replays slide-in animation (zero flicker!)
      let aside = slot.querySelector('[data-lm-part="peek"]');
      if (!aside) {
        slot.innerHTML = `
          <aside data-lm-part="peek">
            <div class="lm-peek-head">
              <div class="lm-peek-head-left">
                <span class="lm-peek-title"></span>
                <span class="lm-peek-sub"></span>
              </div>
              <div class="lm-peek-actions" style="display:inline-flex;gap:4px;flex-shrink:0"></div>
            </div>
            <div class="lm-peek-body"></div>
          </aside>
        `;
        aside = slot.querySelector('[data-lm-part="peek"]');
      }
  
      const titleEl = aside.querySelector('.lm-peek-title');
      const subEl = aside.querySelector('.lm-peek-sub');
      const actionsEl = aside.querySelector('.lm-peek-actions');
      const bodyEl = aside.querySelector('.lm-peek-body');
  
      if (!s.peekFile) {
        titleEl.textContent = '剧情速览';
        titleEl.title = '剧情速览';
        subEl.textContent = '选择左侧任意存档即可预览';
        actionsEl.innerHTML = `<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${deps.icons.render('close')}</button>`;
        bodyEl.innerHTML = `
          <div class="lm-empty" style="border:none;margin:auto 0">
            ${deps.icons.render('peek')}
            <span>点选左侧存档即可速览末尾对话</span>
          </div>
        `;
        return;
      }
  
      titleEl.textContent = s.peekFile;
      titleEl.title = s.peekFile;
      const away = deps.isAway(s);
      subEl.textContent = (s.peekLoading
        ? '正在读取对话正文…'
        : (s.peekData ? `末尾 ${s.peekData.messages?.length || 0} / 共 ${s.peekData.total || 0} 条消息` : ''))
        + (away ? ' · 预览，未切换' : '');
  
      const primaryAction = `<button type="button" class="lm-icon-btn is-active" data-action="open-peeked" data-file="${deps.escapeHtml(s.peekFile)}" title="${away ? '切换到该角色并加载此对话' : '加载此对话'}">${deps.icons.render(away ? 'switchChar' : 'openArrow')}</button>`;
  
      actionsEl.innerHTML = `${primaryAction}<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭速览">${deps.icons.render('close')}</button>`;
  
      const bodyHtml = s.peekLoading
        ? `${s.peekSeed
          ? `<div class="lm-peek-msg is-seed">
               <div class="lm-peek-msg-head"><span class="lm-peek-msg-name">最后一条</span><span class="lm-peek-msg-date">读取中…</span></div>
               <div class="lm-peek-msg-text">${deps.escapeHtml(s.peekSeed)}</div>
             </div>`
          : ''}<div class="lm-skeleton"></div>`
        : (s.peekData?.messages?.length
          ? s.peekData.messages.map(peekMsgHtml).join('')
          : `<div class="lm-empty" style="border:none;margin:auto 0">${deps.icons.render('empty')}<span>该存档暂无消息正文</span></div>`);
  
      bodyEl.innerHTML = bodyHtml;
    }
  
    // ═══════════════════════════════════════════════════════════════════════
    // Backup preview: its own opaque full-cover sheet (header = the backup's
    // facts, body = the last messages). Never shares the translucent peek pane,
    // which is why it used to read as frosted glass over the drawer.
    // ═══════════════════════════════════════════════════════════════════════
    function renderBackup() {
      const slot = getRoot()?.querySelector('[data-lm-part="bpeek-slot"]');
      if (!slot) return;
      const s = deps.store.state;
      const active = Boolean(s.peekIsBackup && s.peekFile);
      if (!active) {
        if (slot.classList.contains('is-open')) {
          slot.classList.remove('is-open');
          slot.innerHTML = '';
        }
        return;
      }
  
      const meta = (s.backups || []).find((b) => b.fileName === s.peekFile) || null;
      const bits = [];
      if (meta?.timestamp) bits.push(deps.formatCompactDate(meta.timestamp));
      if (meta?.fileSizeStr) bits.push(meta.fileSizeStr);
      if (meta?.messageCount) bits.push(`${meta.messageCount} 条消息`);
      const subText = s.peekLoading
        ? '正在读取备份正文…'
        : (bits.length ? bits.join(' · ') : `${s.peekData?.messages?.length || 0} 条消息`);
  
      let sheet = slot.querySelector('.lm-bpeek');
      if (!sheet) {
        slot.innerHTML = `
          <section class="lm-bpeek" role="dialog" aria-label="备份预览">
            <header class="lm-bpeek-head">
              <div class="lm-bpeek-head-main">
                <div class="lm-bpeek-eyebrow">备份预览</div>
                <div class="lm-bpeek-title"></div>
                <div class="lm-bpeek-sub"></div>
              </div>
              <div class="lm-bpeek-actions"></div>
            </header>
            <div class="lm-peek-body lm-bpeek-body"></div>
          </section>
        `;
        sheet = slot.querySelector('.lm-bpeek');
        slot.classList.add('is-open');
      } else if (!slot.classList.contains('is-open')) {
        slot.classList.add('is-open');
      }
  
      const titleEl = sheet.querySelector('.lm-bpeek-title');
      if (titleEl) {
        titleEl.textContent = s.peekFile;
        titleEl.title = s.peekFile;
      }
      const subEl = sheet.querySelector('.lm-bpeek-sub');
      if (subEl) subEl.textContent = subText;
  
      const actionsEl = sheet.querySelector('.lm-bpeek-actions');
      actionsEl.innerHTML = `
        <button type="button" class="lm-icon-btn" data-action="backup-download" data-backup="${deps.escapeHtml(s.peekFile)}" title="下载 JSONL 备份">${deps.icons.render('exportJsonl')}</button>
        <button type="button" class="lm-icon-btn is-active" data-action="backup-restore" data-backup="${deps.escapeHtml(s.peekFile)}" title="还原为一份新存档">${deps.icons.render('restore')}</button>
        <button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${deps.icons.render('close')}</button>
      `;
  
      const bodyEl = sheet.querySelector('.lm-bpeek-body');
      bodyEl.innerHTML = s.peekLoading
        ? '<div class="lm-skeleton"></div><div class="lm-skeleton"></div><div class="lm-skeleton"></div>'
        : (s.peekData?.messages?.length
          ? s.peekData.messages.map(peekMsgHtml).join('')
          : `<div class="lm-empty" style="border:none;margin:auto 0">${deps.icons.render('empty')}<span>该备份里没有可预览的消息正文</span></div>`);
    }

    return { render, renderBackup };
  };

  // === MODULE: ui/studio.js ===
  // Theme & patch studio drawer: rendered into its own slot, with no view of the list.
  // Extracted from renderer.js verbatim; only the module-scope bindings were rebound.
  LM.studioPanel = ({ getRoot, deps }) => {
    let category = 'all';
  
    // Each preference switch, mapped to the state key it mirrors.
    // tests/run.mjs fails if a role="switch" action in this file is missing here.
    const SWITCH_STATE = {
      'toggle-scrollbars': 'hideScrollbars',
      'toggle-confirm-switch': 'confirmBeforeSwitch',
      'toggle-confirm-new-chat': 'confirmBeforeNewChat',
      'toggle-confirm-char-switch': 'confirmBeforeCharacterSwitch',
      'toggle-remember-browsed': 'rememberBrowsed',
      'toggle-merge-notices': 'mergeTavernNotices',
      'toggle-switch-timing': 'showSwitchTiming',
      'toggle-takeover-rename': 'takeoverRename',
      'toggle-takeover-delete': 'takeoverDelete',
    };
  
    function switchValue(s, key) {
      // This one defaults to ON when it was never written, so it reads as "not false"
      if (key === 'takeoverRename') return s.takeoverRename !== false;
      return Boolean(s[key]);
    }
  
    /** Repaint just the switches. A preference change must not rebuild the theme lists. */
    function renderSwitches() {
      const slot = getRoot().querySelector('[data-lm-part="studio-slot"]');
      if (!slot) return;
      const s = deps.store.state;
      for (const [action, key] of Object.entries(SWITCH_STATE)) {
        const el = slot.querySelector(`[data-action="${action}"]`);
        if (!el) continue;
        const on = switchValue(s, key);
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-checked', String(on));
      }
    }
  
    function render() {
      const slot = getRoot().querySelector('[data-lm-part="studio-slot"]');
      if (!slot) return;
      const s = deps.store.state;
      if (!s.studioOpen) {
        slot.innerHTML = '';
        return;
      }
  
      const activeTheme = deps.themeEngine.getActiveTheme();
      const allThemes = deps.themeEngine.listThemes();
      const filteredThemes = category === 'all'
        ? allThemes
        : allThemes.filter((t) => t.category === category);
      const patches = deps.themeEngine.listPatches();
  
      const catsHtml = `
        <div class="lm-theme-cats">
          <button type="button" class="lm-theme-cat ${category === 'all' ? 'is-active' : ''}" data-action="studio-cat" data-cat="all">全部 (${allThemes.length})</button>
          <button type="button" class="lm-theme-cat ${category === 'editorial' ? 'is-active' : ''}" data-action="studio-cat" data-cat="editorial">高定</button>
          <button type="button" class="lm-theme-cat ${category === 'app' ? 'is-active' : ''}" data-action="studio-cat" data-cat="app">仿 APP</button>
        </div>
      `;
  
      const themesHtml = filteredThemes.map((t) => {
        const [c1, c2] = t.swatch || ['#18181b', '#71717a'];
        const isAct = activeTheme?.id === t.id;
        return `
          <button type="button" class="lm-theme-row ${isAct ? 'is-active' : ''}" data-action="select-theme" data-theme="${deps.escapeHtml(t.id)}">
            <span class="lm-theme-swatch" style="background:linear-gradient(135deg, ${deps.escapeHtml(c1)}, ${deps.escapeHtml(c2)})"><i class="fa-fw ${deps.escapeHtml(t.icon)}" aria-hidden="true"></i></span>
            <span class="lm-theme-row-info">
              <span class="lm-theme-row-name">${deps.escapeHtml(t.name)}</span>
              <span class="lm-theme-row-desc">${deps.escapeHtml(t.description)}</span>
            </span>
            <span class="lm-theme-row-check">${isAct ? deps.icons.render('check') : ''}</span>
          </button>
        `;
      }).join('');
  
      const patchesHtml = patches.length
        ? patches.map((p) => `
          <div class="lm-patch-item">
            <div class="lm-patch-meta">
              <span class="lm-patch-name">${deps.escapeHtml(p.name)}</span>
              <span class="lm-patch-sub">${deps.escapeHtml(p.type.toUpperCase())} · ${p.source === 'url' ? deps.escapeHtml(p.url) : 'Inline'}</span>
            </div>
            <button type="button" class="lm-icon-btn ${p.enabled ? 'is-active' : ''}" data-action="patch-toggle" data-patch-id="${deps.escapeHtml(p.id)}" title="${p.enabled ? '已启用（点击停用）' : '已停用（点击启用）'}">${deps.icons.render('check')}</button>
            <button type="button" class="lm-icon-btn is-danger" data-action="patch-remove" data-patch-id="${deps.escapeHtml(p.id)}" title="移除补丁">${deps.icons.render('delete')}</button>
          </div>
        `).join('')
        : `<div style="font-size:11.5px;color:var(--lm-faint);padding:4px 2px">暂无自定义补丁，可在下方添加远程链接或 CSS 片段。</div>`;
  
      const existingAside = slot.querySelector('[data-lm-part="studio"]');
      if (existingAside) {
        const catsWrap = existingAside.querySelector('.lm-theme-cats-wrap');
        const themeList = existingAside.querySelector('.lm-theme-list');
        const patchList = existingAside.querySelector('.lm-patch-list');
        if (catsWrap) catsWrap.innerHTML = catsHtml;
        if (themeList) themeList.innerHTML = themesHtml;
        if (patchList) patchList.innerHTML = patchesHtml;
        renderSwitches();
        return;
      }
  
      slot.innerHTML = `
        <div class="lm-drawer-scrim" data-action="toggle-studio"></div>
        <aside data-lm-part="studio">
          <div class="lm-studio-head">
            <span class="lm-studio-title">
              <span class="lm-icon-medallion">${deps.icons.render('themes')}</span>
              <span>外观主题与补丁工坊</span>
            </span>
            <button type="button" class="lm-icon-btn" data-action="toggle-studio" title="关闭">${deps.icons.render('close')}</button>
          </div>
          <div class="lm-studio-body">
            <div>
              <div class="lm-studio-section-title">Themes · 外观主题 (${allThemes.length})</div>
              <div class="lm-theme-cats-wrap">${catsHtml}</div>
              <div class="lm-theme-list">${themesHtml}</div>
            </div>
  
            <div>
              <div class="lm-studio-section-title">Display · 显示与交互偏好</div>
              <div style="display:flex;flex-direction:column;gap:6px">
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">隐藏全局滚动条</span>
                    <span class="lm-pref-desc">关闭后将在列表与抽屉中显示原生滚动条</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.hideScrollbars)}" class="lm-switch ${s.hideScrollbars ? 'is-on' : ''}" data-action="toggle-scrollbars" title="切换隐藏滚动条"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">跳转聊天前二次确认</span>
                    <span class="lm-pref-desc">防止滑动列表时误触切走当前对话</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeSwitch)}" class="lm-switch ${s.confirmBeforeSwitch ? 'is-on' : ''}" data-action="toggle-confirm-switch" title="切换跳转二次确认"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">新建聊天前二次确认</span>
                    <span class="lm-pref-desc">点击新建对话按钮前先弹窗确认</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeNewChat)}" class="lm-switch ${s.confirmBeforeNewChat ? 'is-on' : ''}" data-action="toggle-confirm-new-chat" title="切换新建聊天二次确认"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">切换角色前二次确认</span>
                    <span class="lm-pref-desc">跨角色跳转会切换当前角色并加载对方存档，操作前先弹窗确认</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeCharacterSwitch)}" class="lm-switch ${s.confirmBeforeCharacterSwitch ? 'is-on' : ''}" data-action="toggle-confirm-char-switch" title="切换角色二次确认"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">记住上次浏览的角色</span>
                    <span class="lm-pref-desc">关闭面板时若正在预览其他角色，下次打开回到该角色；关闭此选项则始终回到当前聊天角色</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.rememberBrowsed)}" class="lm-switch ${s.rememberBrowsed ? 'is-on' : ''}" data-action="toggle-remember-browsed" title="记住上次浏览的角色"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">合并酒馆的用户设定提示</span>
                    <span class="lm-pref-desc">酒馆切换聊天时会弹出“已自动选择用户设定”的提示；开启后由本面板统一显示，不再重复弹窗</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.mergeTavernNotices)}" class="lm-switch ${s.mergeTavernNotices ? 'is-on' : ''}" data-action="toggle-merge-notices" title="合并酒馆的用户设定提示"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">显示切换耗时日志</span>
                    <span class="lm-pref-desc">排查卡顿时开启：每次切换后额外提示一条耗时（角色 / 加载各多少毫秒），平时保持关闭</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.showSwitchTiming)}" class="lm-switch ${s.showSwitchTiming ? 'is-on' : ''}" data-action="toggle-switch-timing" title="显示切换耗时日志"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">接管其他脚本的重命名</span>
                    <span class="lm-pref-desc">其他脚本通过酒馆接口重命名聊天时，改由本面板询问新名字；只在面板打开时生效</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${s.takeoverRename !== false}" class="lm-switch ${s.takeoverRename !== false ? 'is-on' : ''}" data-action="toggle-takeover-rename" title="接管其他脚本的重命名"></button>
                </div>
                <div class="lm-pref-row">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">接管其他脚本的删除</span>
                    <span class="lm-pref-desc">其他脚本发起删除时先由本面板确认。注意：取消只能让请求「成功但什么也没删」，因为无法向调用方说明「被否决」</span>
                  </div>
                  <button type="button" role="switch" aria-checked="${Boolean(s.takeoverDelete)}" class="lm-switch ${s.takeoverDelete ? 'is-on' : ''}" data-action="toggle-takeover-delete" title="接管其他脚本的删除"></button>
                </div>
                <div class="lm-pref-row lm-pref-row-stack">
                  <div class="lm-pref-info">
                    <span class="lm-pref-title">隐藏指定标签内的内容</span>
                    <span class="lm-pref-desc">填入标签名（逗号分隔），标签里的内容不会出现在列表预览、剧情速览、搜索上下文里，也不参与全文搜索。支持 <code>think</code>、<code>&lt;details&gt;</code>、<code>.thought</code> 三种写法</span>
                  </div>
                  <div class="lm-hide-row">
                    <input type="text" class="lm-field lm-hide-tags" value="${deps.escapeHtml(s.hiddenTags)}" placeholder="例如：think, details, .thought" autocomplete="off" spellcheck="false">
                    ${s.hiddenTags ? `<button type="button" class="lm-icon-btn" data-action="clear-hide-tags" title="清空过滤规则" aria-label="清空过滤规则">${deps.icons.render('clear')}</button>` : ''}
                  </div>
                </div>
              </div>
            </div>
  
            <div>
              <div class="lm-studio-section-title">Patches · 已加载补丁</div>
              <div class="lm-patch-list">${patchesHtml}</div>
            </div>
  
            <div>
              <div class="lm-studio-section-title">Add Patch · 添加远程或本地补丁</div>
              <form class="lm-patch-form" data-form="add-patch">
                <input type="text" class="lm-field" name="name" placeholder="补丁名称（可选）">
                <div style="display:flex;gap:6px">
                  <select class="lm-field" name="type" style="flex:1">
                    <option value="css">CSS 样式补丁</option>
                    <option value="js">JS 主题/脚本补丁</option>
                  </select>
                  <select class="lm-field" name="source" style="flex:1">
                    <option value="url">远程 URL</option>
                    <option value="inline">内联代码</option>
                  </select>
                </div>
                <input type="url" class="lm-field" name="url" placeholder="https://raw.githubusercontent.com/.../patch.css">
                <textarea class="lm-textarea" name="content" placeholder="内联 CSS / JS 代码（选择内联模式时填写）" style="display:none"></textarea>
                <div style="display:flex;justify-content:flex-end">
                  <button type="submit" class="lm-icon-btn is-active" title="添加并立即应用" aria-label="添加并立即应用">${deps.icons.render('plus')}</button>
                </div>
              </form>
            </div>
          </div>
          <div class="lm-studio-footer">
            <span>v${deps.escapeHtml(deps.version)} · #${deps.escapeHtml(deps.buildHash)}</span>
            <button type="button" class="lm-icon-btn" data-action="hot-reload" title="从 GitHub 实时热重载最新版本">${deps.icons.render('hotReload')}</button>
          </div>
        </aside>
      `;
  
      const form = slot.querySelector('[data-form="add-patch"]');
      const srcSelect = form?.querySelector('[name="source"]');
      const urlInput = form?.querySelector('[name="url"]');
      const codeInput = form?.querySelector('[name="content"]');
      srcSelect?.addEventListener('change', () => {
        const isInline = srcSelect.value === 'inline';
        urlInput.style.display = isInline ? 'none' : '';
        codeInput.style.display = isInline ? '' : 'none';
      });
    }
  
    function setCategory(next) {
      category = next;
      render();
    }
  
    return { render, renderSwitches, setCategory };
  };

  // === MODULE: ui/renderer.js ===
  // High-performance, mobile-first, icon-first UI Renderer & Interaction Controller
  LM.renderer = (() => {
    const {
      host, doc, escapeHtml, formatCompactDate, formatBytes, formatCompactNumber, debounce, toast,
    } = LM.env;
    const { icons, store, bridge, themeEngine, hotReload } = LM;

    // The studio drawer lives in its own module; it only needs a way back to the live root
    const studio = LM.studioPanel({
      getRoot: () => rootEl,
      deps: { store, themeEngine, icons, escapeHtml, version: LM.VERSION, buildHash: LM.BUILD_HASH },
    });

    const dialogs = LM.dialogs({ getRoot: () => rootEl, deps: { escapeHtml } });
    // The guard answers other scripts' rename/delete requests with these same dialogs, and
    // performs the rename through our own path so the result looks like one of ours.
    LM.guard.useDialogs(dialogs);
    LM.guard.useChatOps({ renameTo: applyRename });
    const picker = LM.pickerPanel({
      getRoot: () => rootEl,
      deps: { store, themeEngine, icons, escapeHtml, isAway },
    });
    const peekPanel = LM.peekPanel({
      getRoot: () => rootEl,
      deps: { store, host, icons, escapeHtml, formatCompactDate, isAway, parseTimestamp: LM.env.parseTimestamp },
    });

    const ROOT_ID = 'st-lm-root';
    const LAST_VIEW_KEY = 'last-view-v1';
    const SORT_ORDER = ['recent', 'messages', 'size', 'name'];
    const COLOR_MODE_ORDER = ['auto', 'light', 'dark'];
    const COLOR_MODE_META = {
      auto: { icon: 'modeAuto', title: '日夜模式：自动跟随系统（点击切换日间）' },
      light: { icon: 'modeLight', title: '日夜模式：日间（点击切换夜间）' },
      dark: { icon: 'modeDark', title: '日夜模式：夜间（点击切换自动）' },
    };
    const darkMedia = typeof host.matchMedia === 'function'
      ? host.matchMedia('(prefers-color-scheme: dark)')
      : null;

    function resolveEffectiveMode(pref = store.state.colorMode) {
      if (pref === 'dark') return 'dark';
      if (pref === 'light') return 'light';
      return darkMedia?.matches ? 'dark' : 'light';
    }

    /** True when the panel is showing an entity other than the live chat session (or the tavern is on its home screen). */
    function isAway(s = store.state) {
      return Boolean(s.ctx?.valid && (!s.sessionCtx?.valid || s.ctx.key !== s.sessionCtx.key));
    }

    /** True when this file is the very chat the tavern is currently sitting in. */
    function isCurrentChatOf(s, fileName) {
      return Boolean(
        s.sessionCtx?.valid
        && s.ctx?.key === s.sessionCtx.key
        && fileName
        && fileName === s.sessionCtx.currentChat,
      );
    }

    function syncColorModeAttr() {
      if (!rootEl) return;
      rootEl.dataset.lmMode = resolveEffectiveMode();
    }
    const SORT_META = {
      recent: { icon: 'sortRecent', title: '排序：最近活跃（点击切换）' },
      messages: { icon: 'sortMessages', title: '排序：消息数量（点击切换）' },
      size: { icon: 'sortSize', title: '排序：文件大小（点击切换）' },
      name: { icon: 'sortName', title: '排序：文件名称（点击切换）' },
    };

    let rootEl = null;

    /** 外部脚本请求时，切档卡片挂到独立浮层，不唤起整个面板。 */
    let standaloneSwitch = false;
    let standaloneRoot = null;

    function ensureStandaloneSwitchRoot() {
      if (standaloneRoot?.isConnected) return standaloneRoot;
      standaloneRoot = host.document.getElementById('st-lm-switch-overlay');
      if (!standaloneRoot) {
        standaloneRoot = host.document.createElement('div');
        standaloneRoot.id = 'st-lm-switch-overlay';
        host.document.body.appendChild(standaloneRoot);
      }
      syncStandaloneTheme();
      return standaloneRoot;
    }

    /**
     * 主题（ao3-archive 等）把真正的 --lm-card-solid 定义在
     * `#st-lm-root[data-lm-theme=...][data-lm-mode=...]` 上——选择器写死了 root 的 id，
     * 浮层不是它的后代，加 data 属性也没用，永远匹配不到那些规则。
     * 所以这里把 root 上「已经计算完成」的变量值原样复制到浮层内联样式：
     * 拿到的就是当前主题的实际颜色，不做任何猜测或兜底。
     */
    const SWITCH_THEME_VARS = [
      '--lm-ink', '--lm-muted', '--lm-faint', '--lm-accent', '--lm-bg', '--lm-glass',
      '--lm-drawer-bg', '--lm-card', '--lm-card-solid', '--lm-card-hover', '--lm-recessed',
      '--lm-pill', '--lm-pill-hover', '--lm-line', '--lm-line-strong',
      '--lm-shadow', '--lm-shadow-deep', '--lm-solid', '--lm-solid-ink',
      '--lm-radius-card', '--lm-serif', '--lm-mono', '--lm-sans', '--lm-ease',
    ];

    function syncStandaloneTheme() {
      if (!standaloneRoot) return;
      const root = rootEl || host.document.getElementById('st-lm-root');
      if (!root) return;
      const computed = host.getComputedStyle(root);
      for (const name of SWITCH_THEME_VARS) {
        const value = computed.getPropertyValue(name).trim();
        if (value) standaloneRoot.style.setProperty(name, value);
        else standaloneRoot.style.removeProperty(name);
      }
    }

    function showStandaloneSwitchCard(entity) {
      const root = ensureStandaloneSwitchRoot();
      syncStandaloneTheme();
      if (!root.querySelector('.lm-switch-card')) {
        root.innerHTML = `
          <div class="lm-switch-card" role="status" aria-live="polite">
            <span class="lm-switch-av">${entity?.avatarUrl
              ? `<img src="${escapeHtml(entity.avatarUrl)}" alt="">`
              : icons.render(entity?.kind === 'group' ? 'group' : 'character')}</span>
            <span class="lm-switch-title">正在切换… <b>${escapeHtml(entity?.name || '')}</b></span>
            <span class="lm-switch-bar"><i></i></span>
            <span class="lm-switch-hint">正在加载聊天记录，请稍候…</span>
          </div>
        `;
      }
      root.classList.add('is-on');
    }

    function hideStandaloneSwitchCard() {
      if (!standaloneRoot) return;
      standaloneRoot.classList.remove('is-on');
      standaloneRoot.innerHTML = '';
    }
    /**
     * 所有跳转（面板内点击 / 外部脚本请求）统一用这一张浮层卡片。
     * 配色靠 CSS：浮层和面板根节点共享同一套 `--lm-*` 变量定义（含 @supports 里的不透明覆盖），
     * 不需要 JS 逐个拷贝计算样式——那反而会让浮层的颜色取决于面板是否打开。
     */
    function showStandaloneCardNow(entity) {
      standaloneSwitch = true;
      showStandaloneSwitchCard(entity);
    }

    function hideStandaloneCardNow() {
      standaloneSwitch = false;
      hideStandaloneSwitchCard();
    }

    let switchRenderCount = 0;
    let switchLastRenderAt = 0;

    /** 只读诊断：手机没有控制台时，由相册的「复制诊断信息」带出来。 */
    function switchDebug() {
      const overlay = host.document?.getElementById('st-lm-switch-overlay');
      return {
        standaloneSwitch,
        renderCount: switchRenderCount,
        lastRenderAt: switchLastRenderAt,
        switching: store.state.switching ? JSON.parse(JSON.stringify(store.state.switching)) : null,
        overlayExists: Boolean(overlay),
        isOn: Boolean(overlay?.classList.contains('is-on')),
        cardExists: Boolean(overlay?.querySelector('.lm-switch-card')),
        display: overlay ? host.getComputedStyle(overlay).display : '',
        zIndex: overlay ? host.getComputedStyle(overlay).zIndex : '',
      };
    }

    let fileInputEl = null;
    let coverInputEl = null;
    let coverTargetFile = null;
    let uiAbort = null;
    const FEED_PAGE = 80;
    let feedLimit = FEED_PAGE;
    let feedSig = '';
    let heroSigCache = '';
    let feedObserver = null;
    let fetchAbort = null;
    let deepAbort = null;
    let backupsAbort = null;
    let pendingDeleteFile = null;
    let pendingBackupDelete = null;
    let sheetConfirmDelete = false;
    let dragDepth = 0;

    const triggerDeepSearch = debounce(async (query) => {
      const s = store.state;
      if (!s.open || !s.deepSearch || !query.trim()) {
        store.update({ deepResults: null, deepSearching: false }, 'deep');
        return;
      }
      deepAbort?.abort();
      deepAbort = new host.AbortController();
      const { signal } = deepAbort;

      // The tavern's own endpoint re-parses every chat file on every query (seconds, and
      // worst when nothing matches). Scan a local text index instead, built once per chat.
      const items = store.state.items;
      if (!LM.searchIndex.isReady(items)) {
        store.update({ deepSearching: true }, 'deep');
        setIndexStatus({ state: 'building', done: 0, total: items.length });
        await LM.searchIndex.ensure(store.state.ctx, items, {
          onProgress: (done, total) => {
            if (signal.aborted) return;
            setIndexStatus({ state: 'building', done, total });
          },
        });
        if (signal.aborted) return;
        if (!store.state.deepSearch) {
          setIndexStatus({ state: 'idle' });
          store.update({ deepSearching: false }, 'deep');
          return;
        }
      }

      const indexed = LM.searchIndex.stats(items);
      const matched = LM.searchIndex.search(items, query);
      const byName = new Map(items.map((it) => [it.fileName, it]));
      const results = matched.map((f) => byName.get(f)).filter(Boolean);

      // A build that read no text at all (or failed on most chats) cannot answer for the
      // bodies it never saw — its "no results" would really mean "only titles matched".
      // Ask the tavern in that case instead of returning a confidently wrong empty list.
      if (!LM.searchIndex.isTrusted(items)) {
        if (!results.length) setIndexStatus({ state: 'native' });
        try {
          const rows = await bridge.searchChats(store.state.ctx, query, signal);
          if (signal.aborted) return;
          const seen = new Set(results.map((r) => r.fileName));
          for (const row of rows) {
            if (seen.has(row.fileName)) continue;
            seen.add(row.fileName);
            results.push(byName.get(row.fileName) || row);
          }
        } catch {
          // keep whatever the local index found
        }
        if (signal.aborted) return;
      }
      // chars === 0 means the index never really held text — say so instead of "ready"
      setIndexStatus({
        state: indexed.chars === 0 ? 'warn' : 'ready',
        total: items.length,
        chars: indexed.chars,
        failed: indexed.failed,
      });
      store.update({ deepResults: results, deepSearching: false }, 'deep');
    }, 180);

    // Typing waits until the user pauses: filtering on every keystroke makes the list jump
    // around mid-word (and, in deep mode, started a scan per letter).
    const applySearchQuery = debounce((value) => {
      if (store.state.query === value) return;
      clearContext();
      store.update({ query: value, focusedIndex: -1 }, 'search');
      if (store.state.deepSearch) triggerDeepSearch(value);
    }, 350);

    // Full-text index progress, shown as a strip under the search row instead of a toast:
    // the user needs to see how far along it is and whether it finished.
    let indexStatus = { state: 'idle' };
    let indexReadyTimer = 0;

    function renderIndexStrip() {
      const el = rootEl?.querySelector('[data-lm-part="index-strip"]');
      if (!el) return;
      const st = indexStatus;
      if (st.state === 'idle') {
        el.classList.remove('is-on', 'is-ready', 'is-warn');
        el.innerHTML = '';
        return;
      }
      el.classList.add('is-on');
      if (st.state === 'building') {
        el.classList.remove('is-ready', 'is-warn');
        const pct = st.total ? Math.min(100, Math.round((st.done / st.total) * 100)) : 0;
        el.innerHTML = `
          <span class="lm-idx-label">${icons.render('refresh', 'fa-spin')}<span>建立全文索引 ${st.done}/${st.total} · 建好后查询就是秒出</span></span>
          <span class="lm-idx-bar"><i style="width:${pct}%"></i></span>
        `;
        return;
      }
      if (st.state === 'native') {
        el.classList.remove('is-ready', 'is-warn');
        el.innerHTML = `
          <span class="lm-idx-label">${icons.render('refresh', 'fa-spin')}<span>正在用酒馆原生搜索 · 会慢一点</span></span>
        `;
        return;
      }
      if (st.state === 'warn') {
        el.classList.add('is-warn');
        el.classList.remove('is-ready');
        el.innerHTML = `
          <span class="lm-idx-label">${icons.render('warn')}<span>正文索引读取失败 · 已改用酒馆原生搜索（较慢）</span></span>
        `;
        return;
      }
      // ready: the size of the indexed text is the honest signal that bodies really went in
      el.classList.add('is-ready');
      el.classList.remove('is-warn');
      const size = st.chars ? formatBytes(st.chars) : '0 B';
      const bad = st.failed ? ` · ${st.failed} 个读取失败` : '';
      el.innerHTML = `
        <span class="lm-idx-label">${icons.render('check')}<span>全文索引已就绪 · ${st.total} 个存档 · 正文 ${size}${bad}</span></span>
      `;
    }

    function setIndexStatus(next) {
      indexStatus = next;
      if (indexReadyTimer) {
        host.clearTimeout(indexReadyTimer);
        indexReadyTimer = 0;
      }
      if (next.state === 'ready' || next.state === 'warn') {
        indexReadyTimer = host.setTimeout(() => {
          indexReadyTimer = 0;
          indexStatus = { state: 'idle' };
          renderIndexStrip();
        }, 3200);
      }
      renderIndexStrip();
    }

    function ensureRoot() {
      if (rootEl && rootEl.isConnected) return rootEl;
      doc.getElementById(ROOT_ID)?.remove();
      // A fresh root carries no markup, so every render guard must start over
      heroSigCache = '';
      feedSig = '';
      feedLimit = FEED_PAGE;

      uiAbort?.abort();
      uiAbort = new host.AbortController();
      const { signal } = uiAbort;

      rootEl = doc.createElement('div');
      rootEl.id = ROOT_ID;
      rootEl.dataset.lmTheme = themeEngine.getActiveTheme()?.id || 'veil-atelier';
      rootEl.dataset.insSub = store.state.insSubMode || 'ins';
      rootEl.dataset.lmMode = resolveEffectiveMode();
      rootEl.dataset.lmScrollbar = store.state.hideScrollbars ? 'hidden' : 'visible';
      rootEl.innerHTML = `
        <div data-lm-part="backdrop"></div>
        <div data-lm-part="shell" role="dialog" aria-modal="true" aria-label="Chat Log Manager" tabindex="-1">
          <div data-lm-part="hero"></div>
          <div data-lm-part="session-banner"></div>
          <div data-lm-part="controls"></div>
          <div data-lm-part="index-strip"></div>
          <div data-lm-part="workspace">
            <div data-lm-part="feed-scroll">
              <div data-lm-part="feed"></div>
            </div>
            <div data-lm-part="peek-slot"></div>
          </div>
          <div data-lm-part="chrome-slot"></div>
          <div data-lm-part="batch-slot"></div>
          <div data-lm-part="sheet-slot"></div>
          <div data-lm-part="backups-slot"></div>
          <div data-lm-part="bpeek-slot"></div>
          <div data-lm-part="studio-slot"></div>
          <div data-lm-part="confirm-slot"></div>
          <div data-lm-part="picker-slot"></div>
          <div data-lm-part="switch-slot"></div>
          <div data-lm-part="dropzone">
            ${icons.render('uploadCloud')}
            <span>松开以导入聊天文件</span>
          </div>
          <input type="file" id="st-lm-file-input" accept=".json,.jsonl" multiple style="display:none">
          <input type="file" id="st-lm-cover-input" accept="image/*" style="display:none">
        </div>
      `;
      doc.body.appendChild(rootEl);
      fileInputEl = rootEl.querySelector('#st-lm-file-input');
      coverInputEl = rootEl.querySelector('#st-lm-cover-input');

      bindEvents(signal);

      // Auto-append the next page of cards as the user approaches the bottom
      if (typeof host.IntersectionObserver === 'function') {
        feedObserver?.disconnect();
        feedObserver = new host.IntersectionObserver((entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          if (store.getVisibleItems().length > feedLimit) {
            feedLimit += FEED_PAGE;
            renderFeed();
          }
        }, { root: rootEl.querySelector('[data-lm-part="feed-scroll"]'), rootMargin: '800px' });
      }

      return rootEl;
    }

    function buildToolbarHtml(s) {
      const collapsed = !s.toolbarExpanded;
      const cm = COLOR_MODE_META[s.colorMode] || COLOR_MODE_META.auto;
      // Cross-entity browsing: the switch button doubles as a "you are away from home" indicator
      const previewing = isAway(s);
      return `
        <div class="lm-tool-group ${collapsed ? 'is-collapsed' : ''}" data-lm-part="toolbar">
          <button type="button" class="lm-icon-btn lm-tool-toggle" data-action="toggle-toolbar" title="${collapsed ? '展开工具栏' : '收起工具栏'}" aria-label="${collapsed ? '展开工具栏' : '收起工具栏'}" aria-expanded="${!collapsed}"><i class="fa-fw fa-solid fa-chevron-left" aria-hidden="true"></i></button>
          <button type="button" class="lm-icon-btn lm-char-switch ${previewing ? 'is-previewing' : ''}" data-action="open-picker" title="${previewing ? `正在预览「${escapeHtml(s.ctx.name || '')}」· 点击切换角色` : '切换角色 / 群组'}" aria-label="切换角色 / 群组">${previewing && s.ctx.avatarUrl ? `<img src="${escapeHtml(s.ctx.avatarUrl)}" alt="" aria-hidden="true">` : icons.render('switchChar')}</button>
          <div class="lm-tool-extras">
            <div class="lm-tool-extras-inner">
              <button type="button" class="lm-icon-btn ${s.studioOpen ? 'is-active' : ''}" data-action="toggle-studio" title="主题与补丁工坊" aria-label="主题与补丁工坊">${icons.render('themes')}</button>
              <button type="button" class="lm-icon-btn" data-action="cycle-color-mode" title="${cm.title}" aria-label="${cm.title}">${icons.render(cm.icon)}</button>
              <button type="button" class="lm-icon-btn ${s.batchMode ? 'is-active' : ''}" data-action="toggle-batch" title="批量多选" aria-label="批量多选">${icons.render('batch')}</button>
              <button type="button" class="lm-icon-btn" data-action="new-chat" title="新建聊天" aria-label="新建聊天">${icons.render('newChat')}</button>
              <button type="button" class="lm-icon-btn" data-action="import" title="导入聊天 (.jsonl / .json)" aria-label="导入聊天">${icons.render('import')}</button>
              <button type="button" class="lm-icon-btn ${s.backupsOpen ? 'is-active' : ''}" data-action="toggle-backups" title="聊天备份" aria-label="聊天备份">${icons.render('backups')}</button>
              <button type="button" class="lm-icon-btn ${s.revalidating ? 'is-spinning' : ''}" data-action="refresh" title="刷新列表并检查热更新（Shift+点击强制重载）" aria-label="刷新与热更新">${icons.render('refresh')}</button>
            </div>
          </div>
          <button type="button" class="lm-icon-btn" data-action="close" title="关闭 (Esc)" aria-label="关闭">${icons.render('close')}</button>
        </div>
      `;
    }

    function buildTimelineHtml(buckets, activeKey, variant = 'pulse') {
      if (!buckets.length) return '';
      if (variant === 'tabs') {
        const items = [
          `<button type="button" class="lm-tl-tab ${!activeKey ? 'is-active' : ''}" data-action="timeline" data-bucket="">全部</button>`,
          ...buckets.slice().reverse().map((b) => {
            const isActive = activeKey === b.key;
            const tip = `${b.key} · ${b.count} 档 / ${b.messages} 条消息`;
            return `<button type="button" class="lm-tl-tab ${isActive ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(tip)}"><span>${escapeHtml(b.label)}</span><span class="lm-tl-tab-n">${b.count}</span></button>`;
          }),
        ].join('');
        return `<div data-lm-part="timeline" class="is-tabs" aria-label="按时间筛选">${items}</div>`;
      }
      const bars = buckets.map((b) => {
        const h = Math.max(4, Math.round(4 + b.ratio * 18));
        const isActive = activeKey === b.key;
        const tip = `${b.key} · ${b.count} 档 / ${b.messages} 条消息（点击筛选）`;
        return `
          <button type="button" class="lm-pulse-btn ${isActive ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}">
            <span class="lm-pulse-bar" style="height:${h}px"></span>
            <span class="lm-pulse-lbl">${escapeHtml(b.label)}</span>
          </button>
        `;
      }).join('');
      return `<div data-lm-part="timeline" aria-label="归档时间脉搏">${bars}</div>`;
    }

    /** True on phones/tablets where the hover action row is hidden by CSS. */
    function isTouchUi() {
      try {
        return host.innerWidth <= 720 || Boolean(host.matchMedia?.('(hover: none)')?.matches);
      } catch {
        return host.innerWidth <= 720;
      }
    }

    function renderHero() {
      const heroEl = rootEl.querySelector('[data-lm-part="hero"]');
      if (!heroEl) return;
      const s = store.state;
      const ctx = s.ctx;
      const stats = store.getStats();
      const activeTheme = themeEngine.getActiveTheme();

      rootEl.dataset.insSub = s.insSubMode || 'ins';
      syncColorModeAttr();

      // The hero carries a big avatar image; rebuilding it for a pin toggle re-decodes
      // that image and can flash. Skip the rebuild when nothing it shows has changed.
      const heroSig = [
        ctx?.key, s.sessionCtx?.key, stats.totalChats, stats.totalMessages, stats.totalBytes,
        s.timelineBucket || '', s.filter, s.insSubMode, s.insTab, s.colorMode, s.batchMode,
        s.toolbarExpanded, activeTheme?.id, activeTheme?.timelineVariant || '',
      ].join('|');
      if (heroSig === heroSigCache) return;
      heroSigCache = heroSig;

      const buckets = store.getTimelineBuckets();
      const toolbarHtml = buildToolbarHtml(s);
      const timelineHtml = typeof activeTheme?.slots?.renderTimeline === 'function'
        ? activeTheme.slots.renderTimeline({ buckets, activeKey: s.timelineBucket, escapeHtml, icons })
        : buildTimelineHtml(buckets, s.timelineBucket, activeTheme?.timelineVariant || 'pulse');

      if (typeof activeTheme?.slots?.renderHero === 'function') {
        heroEl.innerHTML = activeTheme.slots.renderHero({
          ctx, stats, buckets, state: s, toolbarHtml, timelineHtml,
          escapeHtml, formatBytes, formatCompactNumber, icons,
        });
        const storiesBar = heroEl.querySelector('.lm-ins-stories');
        if (storiesBar) {
          storiesBar.addEventListener('wheel', (ev) => {
            if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
              ev.preventDefault();
              storiesBar.scrollLeft += ev.deltaY;
            }
          }, { passive: false });
        }
        return;
      }

      // Default Editorial Hero (Veil Atelier)
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const coverSrc = ctx.hdAvatarUrl || ctx.avatarUrl || '';
      const kickerIcon = icons.render(ctx.isGroup ? 'group' : 'character');
      const kickerText = ctx.isGroup ? `GROUP ARCHIVE · ${mm}.${dd}` : `ARCHIVE · ${mm}.${dd}`;
      const sizeParts = formatBytes(stats.totalBytes).split(' ');

      heroEl.innerHTML = `
        <div class="lm-hero-media">
          ${coverSrc ? `<img class="lm-hero-bg" src="${escapeHtml(coverSrc)}" alt="">` : ''}
        </div>
        <div class="lm-hero-top">
          <div style="min-width:0">
            <div class="lm-hero-kicker">${kickerIcon}<span>${kickerText}</span></div>
            <div class="lm-hero-name" title="${escapeHtml(ctx.name || '')}">${escapeHtml(ctx.name || 'Chat Archive')}</div>
          </div>
          ${toolbarHtml}
        </div>
        <div class="lm-hero-divider"></div>
        <div class="lm-hero-bottom">
          <div class="lm-hero-stats">
            <span class="lm-stat-pair" title="存档总数">
              <span class="lm-stat-num">${stats.totalChats}</span>
              <span class="lm-stat-unit">LOGS</span>
            </span>
            <span class="lm-stat-pair" title="累计消息数">
              <span class="lm-stat-num">${formatCompactNumber(stats.totalMessages)}</span>
              <span class="lm-stat-unit">MSG</span>
            </span>
            <span class="lm-stat-pair" title="占用体积">
              <span class="lm-stat-num">${escapeHtml(sizeParts[0])}</span>
              <span class="lm-stat-unit">${escapeHtml(sizeParts[1] || 'B')}</span>
            </span>
          </div>
          ${timelineHtml}
        </div>
      `;

      const img = heroEl.querySelector('.lm-hero-bg');
      if (img && ctx.avatarUrl && ctx.hdAvatarUrl !== ctx.avatarUrl) {
        img.onerror = () => {
          img.onerror = null;
          img.src = ctx.avatarUrl;
        };
      }
    }

    function renderControls() {
      const el = rootEl.querySelector('[data-lm-part="controls"]');
      if (!el) return;
      const s = store.state;
      const activeTheme = themeEngine.getActiveTheme();

      // A pack that ships its own stats board replaces the controls while it is showing
      if (activeTheme?.capabilities?.statsBoard && s.insTab === 'stats') {
        el.style.display = 'none';
        return;
      }
      el.style.display = '';

      const stats = store.getStats();
      const sortInfo = SORT_META[s.sort] || SORT_META.recent;

      const existingInput = el.querySelector('.lm-search-input');
      const keepFocus = existingInput && doc.activeElement === existingInput;
      const selStart = keepFocus ? existingInput.selectionStart : null;
      const selEnd = keepFocus ? existingInput.selectionEnd : null;

      if (typeof activeTheme?.slots?.renderControls === 'function') {
        el.innerHTML = activeTheme.slots.renderControls({
          state: s, stats, sortInfo, escapeHtml, icons,
        });
      } else {
        el.innerHTML = `
        <div class="lm-search-box">
          <span class="lm-search-icon">${icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '')}</span>
          <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? '搜索全部聊天正文…' : '搜索聊天记录…'}" autocomplete="off" spellcheck="false">
          ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search" title="清空搜索" aria-label="清空搜索">${icons.render('clear')}</button>` : ''}
          <button type="button" class="lm-icon-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="${s.deepSearch ? '当前：正文搜索（点击切回标题搜索）' : '切换为正文搜索'}" aria-label="切换正文搜索">${icons.render('deepSearch')}</button>
        </div>

        <div class="lm-controls-right">
          <div class="lm-filter-chips" role="tablist" aria-label="筛选">
            <button type="button" class="lm-chip ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all" title="全部存档">
              ${icons.render('filterAll')}<span class="lm-chip-count">${stats.totalChats}</span>
            </button>
            <button type="button" class="lm-chip ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned" title="已置顶">
              ${icons.render('filterPinned')}<span class="lm-chip-count">${stats.pinnedCount}</span>
            </button>
            <button type="button" class="lm-chip ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long" title="长对话 (≥50条消息)">
              ${icons.render('filterLong')}<span class="lm-chip-count">${stats.longCount}</span>
            </button>
          </div>

          <div class="lm-tool-group">
            <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}" aria-label="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
            <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'grid' ? 'list' : 'grid'}" title="${s.layout === 'grid' ? '当前：网格视图（点击切回列表）' : '当前：列表视图（点击切换网格）'}" aria-label="切换列表与网格视图">${icons.render(s.layout === 'grid' ? 'viewGrid' : 'viewList')}</button>
            <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="双栏速览视图" aria-label="双栏速览视图">${icons.render('viewSplit')}</button>
          </div>
        </div>
      `;
      }

      if (keepFocus) {
        const nextInput = el.querySelector('.lm-search-input');
        if (nextInput) {
          nextInput.focus({ preventScroll: true });
          if (selStart !== null && selEnd !== null) {
            try { nextInput.setSelectionRange(selStart, selEnd); } catch {}
          }
        }
      }
    }

    /** The input and the clear button are the only parts of the controls that follow typing. */
    function syncSearchChrome() {
      const s = store.state;
      const input = rootEl?.querySelector('.lm-search-input');
      const box = input?.parentElement;
      if (!box) return;
      // Never rewrite the value of the box the user is typing in — that would jump the caret
      if (input && doc.activeElement !== input && input.value !== s.query) input.value = s.query;
      if (input) {
        const ph = s.deepSearch ? '搜索全部聊天正文…' : '搜索聊天记录…';
        if (input.getAttribute('placeholder') !== ph) input.setAttribute('placeholder', ph);
      }

      const existing = box.querySelector('[data-action="clear-search"]');
      const want = Boolean(s.query);
      if (want && !existing) {
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'lm-icon-btn';
        btn.dataset.action = 'clear-search';
        btn.title = '清空搜索';
        btn.setAttribute('aria-label', '清空搜索');
        btn.innerHTML = icons.render('clear');
        input?.after(btn);
      } else if (!want && existing) {
        existing.remove();
      }

      // Search/deep mode state is patched in place: rebuilding the row would drop focus
      // and collapse the on-screen keyboard after a single character.
      const icon = box.querySelector('.lm-search-icon');
      if (icon) icon.innerHTML = icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '');

      const deepBtn = box.querySelector('[data-action="toggle-deep"]');
      if (deepBtn && deepBtn.classList.contains('lm-icon-btn')) {
        deepBtn.classList.toggle('is-active', Boolean(s.deepSearch));
        const title = s.deepSearch ? '当前：正文搜索（点击切回标题搜索）' : '切换为正文搜索';
        if (deepBtn.title !== title) {
          deepBtn.title = title;
          deepBtn.setAttribute('aria-label', title);
        }
      }
    }

    // ── Matched context for full-text hits ────────────────────────────────────
    // A deep-search card can be expanded in place to show the floor that matched plus its
    // neighbours. The windows are fetched on demand (one worker parse of that single chat),
    // so expanding costs nothing while typing and never touches the search path.
    const ctxCache = new Map();   // `${query}\0${fileName}` -> { status, matches, windows, error }
    const ctxOpen = new Set();
    // Windows are small, but a long session can visit hundreds of distinct queries; an
    // unbounded map would keep every one of them alive until the panel is closed.
    const CTX_CACHE_MAX = 24;

    function ctxSet(key, value) {
      ctxCache.delete(key);
      ctxCache.set(key, value);
      while (ctxCache.size > CTX_CACHE_MAX) {
        const oldest = ctxCache.keys().next();
        if (oldest.done || oldest.value === key) break;
        ctxCache.delete(oldest.value);
        ctxOpen.delete(oldest.value);
      }
    }

    function contextKey(fileName, query = store.state.query.trim()) {
      return `${query}\u0000${fileName}`;
    }

    function clearContext() {
      ctxCache.clear();
      ctxOpen.clear();
    }

    /** Escape first, then wrap the escaped fragments — both sides match the same way. */
    function highlightHtml(text, query) {
      const safe = escapeHtml(text);
      const frags = String(query || '').trim().split(/\s+/).filter(Boolean);
      if (!frags.length) return safe;
      const parts = frags.map((f) => escapeHtml(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      try {
        return safe.replace(new RegExp(`(${parts.join('|')})`, 'gi'), '<mark>$1</mark>');
      } catch {
        return safe;
      }
    }

    function contextPanelHtml(entry, query) {
      if (!entry || entry.status === 'loading') {
        return `<div class="lm-ctx-body is-loading">${icons.render('refresh', 'fa-spin')}<span>读取上下文…</span></div>`;
      }
      if (entry.status === 'error') {
        return `<div class="lm-ctx-body is-error">${icons.render('warn')}<span>${escapeHtml(entry.error || '上下文读取失败')}</span></div>`;
      }
      if (!entry.windows?.length) {
        return `<div class="lm-ctx-body"><span>这份存档里没有找到这一句</span></div>`;
      }
      const hidden = entry.matches > entry.windows.length
        ? ` · 还有 ${entry.matches - entry.windows.length} 处`
        : '';
      return `
        <div class="lm-ctx-body">
          <div class="lm-ctx-head">命中 ${entry.matches} 处${hidden}</div>
          ${entry.windows.map((w) => `
            <div class="lm-ctx-window">
              ${w.messages.map((m) => `
                <div class="lm-ctx-msg${m.hit ? ' is-hit' : ''}">
                  <span class="lm-ctx-who"><i>${escapeHtml(m.name || '')}</i><b>${m.floor} 楼</b></span>
                  <p class="lm-ctx-text">${highlightHtml(m.text, query)}</p>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      `;
    }

    function contextHtml(fileName, query) {
      const key = contextKey(fileName, query);
      const open = ctxOpen.has(key);
      const entry = ctxCache.get(key);
      return `
        <button type="button" class="lm-ctx-chip${open ? ' is-open' : ''}" data-action="toggle-context" data-file="${escapeHtml(fileName)}">
          ${icons.render('search')}<span>上下文</span>
        </button>
        ${open ? contextPanelHtml(entry, query) : ''}
      `;
    }

    function paintContextCard(fileName) {
      const cardEl = rootEl?.querySelector(`[data-lm-part="card"][data-file="${CSS.escape(fileName)}"]`);
      const slot = cardEl?.querySelector(':scope > .lm-ctx');
      if (!slot) return;
      slot.innerHTML = contextHtml(fileName, store.state.query.trim());
    }

    /** Deep results are the only place a hit can be inspected, so only they get the chip. */
    function decorateDeepCards(feedEl, s) {
      if (!s.deepSearch || !Array.isArray(s.deepResults) || !s.query.trim()) return;
      const query = s.query.trim();
      for (const card of feedEl.querySelectorAll('[data-lm-part="card"]')) {
        const wrap = doc.createElement('div');
        wrap.className = 'lm-ctx';
        wrap.innerHTML = contextHtml(card.dataset.file, query);
        card.appendChild(wrap);
      }
    }

    async function loadContext(fileName) {
      const query = store.state.query.trim();
      const key = contextKey(fileName, query);
      const ctx = store.state.ctx;
      ctxSet(key, { status: 'loading' });
      paintContextCard(fileName);
      try {
        const res = await bridge.fetchChatContext(ctx, fileName, query, { radius: 2, maxMatches: 3 });
        // The query may have moved on while this read was in flight
        if (store.state.ctx !== ctx || store.state.query.trim() !== query) return;
        ctxSet(key, { status: 'ready', matches: res.matches, windows: res.windows });
      } catch (err) {
        if (store.state.ctx !== ctx || store.state.query.trim() !== query) return;
        ctxSet(key, { status: 'error', error: `上下文读取失败：${err?.message || err}` });
      }
      paintContextCard(fileName);
    }

    // Changing which tags are hidden invalidates every derived text: previews, the snippet
    // cache, the full-text index and any running search. Rebuilding those is instant
    // (previews are re-derived from the raw string), so no refetch is needed.
    function applyHiddenTags(value) {
      const v = String(value || '').trim();
      if (store.state.hiddenTags === v) return;
      // Preview text is derived from the unfiltered string, so no chat has to be refetched
      LM.textFilter.set(v);
      const nextItems = store.state.items.map((it) => (
        typeof it.previewRaw === 'string'
          ? { ...it, preview: LM.textFilter.strip(it.previewRaw).trim() }
          : it
      ));
      LM.searchIndex.clear();
      clearContext();
      store.update({ hiddenTags: v, items: nextItems }, 'list');
      if (store.state.deepSearch && store.state.query.trim()) triggerDeepSearch(store.state.query.trim());
    }
    const applyHiddenTagsDebounced = debounce(applyHiddenTags, 500);

    // ── Keyboard & focus ──────────────────────────────────────────────────────
    // The panel is a modal dialog, so focus must not wander into the tavern behind it,
    // and closing must give focus back where it came from.
    let returnFocusEl = null;

    function focusablesIn(root) {
      const nodes = root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return [...nodes].filter((el) => el.getClientRects().length > 0);
    }

    function trapFocus(e) {
      if (e.key !== 'Tab' || !store.state.open || !rootEl) return;
      const list = focusablesIn(rootEl);
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      const active = doc.activeElement;
      const inside = rootEl.contains(active);
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    }

    /** Show the panel (reflow trick + class + initial focus), used by both open paths. */
    function showPanel() {
      returnFocusEl = doc.activeElement && typeof doc.activeElement.focus === 'function'
        ? doc.activeElement
        : null;
      // Force layout reflow and reliably activate visibility (avoids mobile WebView rAF throttling)
      void rootEl.offsetWidth;
      rootEl.classList.add('is-open');
      // The dialog itself takes focus, so the first Tab lands inside the panel. Focusing an
      // input here would pop the mobile keyboard before the user asked for a search.
      rootEl.querySelector('[data-lm-part="shell"]')?.focus({ preventScroll: true });
    }

    function restoreFocus() {
      const el = returnFocusEl;
      returnFocusEl = null;
      // Focus must never stay inside the hidden panel: a display:none node keeps DOM focus
      // and swallows every keystroke, so drop it before handing focus back.
      if (rootEl && rootEl.contains(doc.activeElement)) {
        try { doc.activeElement.blur(); } catch {}
      }
      // The opener is usually a native menu row that has just been hidden, so only restore
      // when it can actually take focus; otherwise hand focus back to the tavern's composer.
      const target = el && el.isConnected && el.getClientRects().length ? el : doc.getElementById('send_textarea');
      if (!target) return;
      try { target.focus({ preventScroll: true }); } catch {}
    }

    function renderCardHtml(item, idx, s) {
      // "Current chat" only means something for the entity you are actually chatting in
      const isHomeEntity = !s.sessionCtx?.valid || s.ctx.key === s.sessionCtx.key;
      const isCurrent = isHomeEntity && s.sessionCtx.currentChat === item.fileName;
      const isPinned = store.isPinned(item.fileName);
      const isSelected = s.selectedFiles.has(item.fileName);
      const isEditing = s.editingFile === item.fileName;
      const isConfirmDel = pendingDeleteFile === item.fileName;
      const isFocused = s.focusedIndex === idx;
      const isPeeking = s.peekFile === item.fileName;

      const activeTheme = themeEngine.getActiveTheme();
      const customCover = LM.covers.get(s.ctx.key, item.fileName);
      const coverUrl = customCover || s.ctx.avatarUrl || '';
      if (typeof activeTheme?.slots?.renderCard === 'function') {
        return activeTheme.slots.renderCard({
          item, idx, isCurrent, isPinned, isSelected, isEditing, isConfirmDel, isFocused, isPeeking,
          coverUrl, hasCustomCover: Boolean(customCover),
          state: s, escapeHtml, formatCompactDate, icons,
        });
      }

      const classes = [
        isCurrent ? 'is-current' : '',
        isPinned ? 'is-pinned' : '',
        isSelected ? 'is-selected' : '',
        isEditing ? 'is-editing' : '',
        isFocused ? 'is-focused' : '',
      ].filter(Boolean).join(' ');

      const titleHtml = isEditing
        ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
        : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

      // On touch screens these seven buttons are display:none and the sheet does the job.
      // Building them anyway meant 7 dead buttons per card — ~560 nodes for one screen.
      const touchUi = isTouchUi();
      const desktopActions = isEditing
        ? `
          <button type="button" class="lm-icon-btn is-active" data-action="rename-save" title="保存 (Enter)">${icons.render('check')}</button>
          <button type="button" class="lm-icon-btn" data-action="rename-cancel" title="取消 (Esc)">${icons.render('close')}</button>
        `
        : touchUi
          ? ''
          : isConfirmDel
            ? `
            <span class="lm-confirm-pill">
              <button type="button" class="lm-icon-btn lm-confirm-yes" data-action="delete-confirm" data-file="${escapeHtml(item.fileName)}" title="确认删除">${icons.render('check')}</button>
              <button type="button" class="lm-icon-btn" data-action="delete-cancel" title="取消">${icons.render('close')}</button>
            </span>
          `
            : `
            <button type="button" class="lm-icon-btn ${isPeeking ? 'is-active' : ''}" data-action="peek" data-file="${escapeHtml(item.fileName)}" title="剧情速览">${icons.render('peek')}</button>
            <button type="button" class="lm-icon-btn ${isPinned ? 'is-active is-pinned-active' : ''}" data-action="pin" data-file="${escapeHtml(item.fileName)}" title="${isPinned ? '取消置顶' : '置顶存档'}">${icons.render('pin')}</button>
            <button type="button" class="lm-icon-btn ${customCover ? 'is-active' : ''}" data-action="set-cover-file" data-file="${escapeHtml(item.fileName)}" title="设置此档专属封面图">${icons.render('cover')}</button>
            <button type="button" class="lm-icon-btn" data-action="rename" data-file="${escapeHtml(item.fileName)}" title="原地重命名">${icons.render('rename')}</button>
            <button type="button" class="lm-icon-btn" data-action="export-jsonl" data-file="${escapeHtml(item.fileName)}" title="导出 JSONL">${icons.render('exportJsonl')}</button>
            <button type="button" class="lm-icon-btn" data-action="export-txt" data-file="${escapeHtml(item.fileName)}" title="导出 TXT">${icons.render('exportTxt')}</button>
            <button type="button" class="lm-icon-btn is-danger" data-action="delete" data-file="${escapeHtml(item.fileName)}" title="删除存档">${icons.render('delete')}</button>
          `;

      return `
        <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
          <div class="lm-card-top">
            <div class="lm-card-title-wrap">
              ${s.batchMode ? `<span class="lm-card-check">${isSelected ? icons.render('check') : ''}</span>` : ''}
              ${isCurrent ? `<span class="lm-card-active-dot" title="当前对话">${icons.render('activeDot')}</span>` : ''}
              ${isPinned && !isEditing ? `<span class="lm-card-pin-mark" title="已置顶">${icons.render('pin')}</span>` : ''}
              ${titleHtml}
            </div>
            <div class="lm-card-actions">
              <div class="lm-card-hover-actions">${desktopActions}</div>
              <button type="button" class="lm-icon-btn lm-card-mobile-trigger" data-action="open-sheet" data-file="${escapeHtml(item.fileName)}" title="更多操作" aria-label="更多操作">${icons.render('more')}</button>
            </div>
          </div>
          ${item.preview ? `<div class="lm-card-preview">${escapeHtml(item.preview)}</div>` : ''}
          <div class="lm-card-meta">
            <span class="lm-meta-item" title="最后活跃">${icons.render('calendar')}<span>${escapeHtml(formatCompactDate(item.timestamp))}</span></span>
            <span class="lm-meta-item" title="消息数">${icons.render('messages')}<span>${item.messageCount}</span></span>
            <span class="lm-meta-item" title="文件大小">${icons.render('fileSize')}<span>${escapeHtml(item.fileSizeStr)}</span></span>
          </div>
        </article>
      `;
    }

    /** Same idea as paintContextCard: change only what changed. */
    function patchCoverImages(entityKey) {
      const feedEl = rootEl?.querySelector('[data-lm-part="feed"]');
      if (!feedEl || !entityKey) return;
      for (const card of feedEl.querySelectorAll('[data-lm-part="card"]')) {
        const cover = LM.covers.get(entityKey, card.dataset.file);
        if (!cover) continue;
        const img = card.querySelector('img');
        if (!img || img.getAttribute('src') === cover) continue;
        img.setAttribute('src', cover);
      }
    }

    function renderInsStatsBoard() {
      const s = store.state;
      const stats = store.getStats();
      const buckets = store.getTimelineBuckets();
      const sizeParts = formatBytes(stats.totalBytes).split(' ');
      const topLongest = [...s.items].sort((a, b) => b.messageCount - a.messageCount).slice(0, 5);

      const ticksHtml = buckets.map((b) => {
        const h = Math.max(5, Math.round(5 + b.ratio * 22));
        return `
          <button type="button" class="lm-ins-tick-btn" data-action="ins-story-bucket" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 档 / ${b.messages} 条消息">
            <span class="lm-ins-tick" style="height:${h}px"></span>
          </button>
        `;
      }).join('');

      const topHtml = topLongest.map((item, i) => renderCardHtml(item, i, s)).join('');

      return `
        <div class="lm-ins-board">
          <div class="lm-ins-board-hero">
            <div style="display:flex;align-items:center;justify-content:space-between;font-family:var(--lm-mono);font-size:10.5px;color:var(--lm-muted);letter-spacing:0.06em">
              <span>${icons.render('statsPulse')} ARCHIVE PULSE</span>
              <span>${stats.pinnedCount} PINNED · ${stats.longCount} LONG</span>
            </div>
            <div class="lm-ins-board-nums">
              <span><span class="lm-ins-big-num">${stats.totalChats}</span><span class="lm-ins-big-unit">LOGS</span></span>
              <span><span class="lm-ins-big-num">${formatCompactNumber(stats.totalMessages)}</span><span class="lm-ins-big-unit">MSG</span></span>
              <span><span class="lm-ins-big-num">${escapeHtml(sizeParts[0])}</span><span class="lm-ins-big-unit">${escapeHtml(sizeParts[1] || 'B')}</span></span>
            </div>
            ${buckets.length ? `<div class="lm-ins-ticks">${ticksHtml}</div>` : ''}
          </div>
          ${topLongest.length ? `<div class="lm-studio-section-title" style="margin:2px 4px -4px">LONGEST ARCHIVES · 最长对话排行</div>${topHtml}` : ''}
        </div>
      `;
    }

    function renderFeed() {
      const feedEl = rootEl.querySelector('[data-lm-part="feed"]');
      if (!feedEl) return;
      const s = store.state;
      const activeTheme = themeEngine.getActiveTheme();

      if (activeTheme?.capabilities?.statsBoard && s.insTab === 'stats') {
        feedEl.classList.remove('is-grid');
        rootEl.classList.toggle('is-split', Boolean(s.peekFile));
        feedEl.innerHTML = renderInsStatsBoard();
        return;
      }

      const useGrid = s.layout === 'grid' && activeTheme?.supportsGrid !== false;
      feedEl.classList.toggle('is-grid', useGrid);
      rootEl.classList.toggle('is-split', s.layout === 'split' || Boolean(s.peekFile));

      if (s.loading && !s.items.length) {
        feedEl.innerHTML = Array.from({ length: 5 }, () => '<div class="lm-skeleton"></div>').join('');
        return;
      }

      const visible = store.getVisibleItems();
      if (!visible.length) {
        const msg = s.query
          ? '没有匹配的聊天记录'
          : s.timelineBucket
            ? `时间段 ${s.timelineBucket} 内无匹配记录`
            : '暂无聊天记录';
        const canJump = isAway(s) && !s.loading;
        // A failed read must say what failed, on screen: a toast disappears before a user on
        // a phone can copy it, and "cannot read" alone tells nobody anything.
        const detail = s.error && !s.query ? `读取失败：${s.error}` : '';
        feedEl.innerHTML = `
          <div class="lm-empty">
            ${icons.render('empty')}
            <span>${escapeHtml(msg)}</span>
            ${detail ? `<span class="lm-empty-detail">${escapeHtml(detail)}</span>` : ''}
            ${canJump ? `<button type="button" class="lm-jump-here" data-action="jump-entity">切换到「${escapeHtml(s.ctx?.name || '')}」</button>` : ''}
          </div>
        `;
        return;
      }

      // Windowed feed: bound the cost per keystroke no matter how many chats exist
      const sig = [s.ctx?.key, s.query, s.filter, s.sort, s.timelineBucket, s.deepSearch, s.deepResults ? 1 : 0, visible.length].join('|');
      if (sig !== feedSig) {
        feedSig = sig;
        feedLimit = FEED_PAGE;
      }
      const shown = visible.length > feedLimit ? visible.slice(0, feedLimit) : visible;

      feedEl.innerHTML = shown.map((item, idx) => renderCardHtml(item, idx, s)).join('')
        + (visible.length > shown.length
          ? `<div class="lm-feed-more" data-action="feed-more">继续加载 ${visible.length - shown.length} 条 · 共 ${visible.length}</div>`
          : '');

      if (feedObserver) {
        feedObserver.disconnect();
        const more = feedEl.querySelector('.lm-feed-more');
        if (more) feedObserver.observe(more);
      }

      if (s.editingFile) {
        const input = feedEl.querySelector('.lm-inline-input');
        if (input) {
          input.focus();
          input.select();
        }
      }

      // Full-text hits get an inline context expander (last child of the card, so every
      // theme's own card markup still applies)
      decorateDeepCards(feedEl, s);
      syncCardTabStops(feedEl);
    }

    /** Keyboard focus is a class swap, never a re-render. */
    function ensureFeedWindow(index) {
      if (index < feedLimit) return;
      feedLimit = Math.ceil((index + 1) / FEED_PAGE) * FEED_PAGE;
      renderFeed();
    }

    function paintFocus() {
      const feedEl = rootEl?.querySelector('[data-lm-part="feed"]');
      if (!feedEl) return;
      feedEl.querySelectorAll('[data-lm-part="card"].is-focused').forEach((el) => el.classList.remove('is-focused'));
      const idx = store.state.focusedIndex;
      if (idx < 0) return;
      ensureFeedWindow(idx);
      feedEl.querySelector(`[data-lm-part="card"][data-idx="${idx}"]`)?.classList.add('is-focused');
      syncCardTabStops(feedEl);
    }

    /**
     * Roving tabindex: exactly one card is a tab stop, so Tab from the dialog lands on the
     * list instead of walking 80 rows. Arrow keys move the stop along with the focus ring.
     */
    function syncCardTabStops(feedEl = rootEl?.querySelector('[data-lm-part="feed"]')) {
      if (!feedEl) return;
      const current = store.state.focusedIndex;
      feedEl.querySelectorAll('[data-lm-part="card"]').forEach((card) => {
        const idx = Number(card.dataset.idx);
        card.tabIndex = (idx === current || (current < 0 && idx === 0)) ? 0 : -1;
      });
    }

    function moveCardFocus(index) {
      store.update({ focusedIndex: index }, 'nav');
      const card = rootEl?.querySelector(`[data-lm-part="card"][data-idx="${index}"]`);
      card?.scrollIntoView({ block: 'nearest' });
      card?.focus({ preventScroll: true });
    }

    function renderActionSheet() {
      const slot = rootEl.querySelector('[data-lm-part="sheet-slot"]');
      if (!slot) return;
      const file = store.state.actionSheetFile;
      if (!file) {
        slot.innerHTML = '';
        return;
      }
      const item = store.state.items.find((x) => x.fileName === file);
      if (!item) {
        slot.innerHTML = '';
        return;
      }
      const isPinned = store.isPinned(file);
      const customCover = LM.covers.get(store.state.ctx.key, file);
      const coverSrc = customCover || store.state.ctx.avatarUrl || '';
      const metaText = `${formatCompactDate(item.timestamp)} · ${item.messageCount} msg · ${item.fileSizeStr}`;

      const coverRowHtml = `
        ${coverSrc ? `<img class="lm-sheet-cover-preview" src="${escapeHtml(coverSrc)}" alt="">` : ''}
        <div style="flex:1;min-width:0;font-size:11.5px;color:var(--lm-muted)">
          <div style="font-weight:600;color:var(--lm-ink)">${customCover ? '已设专属封面' : '默认角色封面'}</div>
          <div style="font-size:10px;opacity:0.75">原画本地存储 · 秒级加载</div>
        </div>
        <button type="button" class="lm-icon-btn" data-action="set-cover-file" data-file="${escapeHtml(file)}" title="从相册/本地选图">${icons.render('cover')}</button>
        <button type="button" class="lm-icon-btn" data-action="set-cover-url" data-file="${escapeHtml(file)}" title="粘贴图片链接">${icons.render('import')}</button>
        ${customCover ? `<button type="button" class="lm-icon-btn is-danger" data-action="reset-cover" data-file="${escapeHtml(file)}" title="恢复默认头像">${icons.render('restore')}</button>` : ''}
      `;

      const gridHtml = `
        <button type="button" class="lm-sheet-tile" data-action="sheet-peek" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render('peek')}</span>
          <span>速览</span>
        </button>
        <button type="button" class="lm-sheet-tile ${isPinned ? 'is-active' : ''}" data-action="sheet-pin" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render(isPinned ? 'bookmarkSolid' : 'bookmark')}</span>
          <span>${isPinned ? '取消置顶' : '置顶'}</span>
        </button>
        <button type="button" class="lm-sheet-tile" data-action="sheet-rename" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render('rename')}</span>
          <span>重命名</span>
        </button>
        <button type="button" class="lm-sheet-tile" data-action="sheet-export-jsonl" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render('exportJsonl')}</span>
          <span>JSONL</span>
        </button>
        <button type="button" class="lm-sheet-tile" data-action="sheet-export-txt" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render('exportTxt')}</span>
          <span>TXT</span>
        </button>
        <button type="button" class="lm-sheet-tile is-danger" data-action="${sheetConfirmDelete ? 'sheet-delete-confirm' : 'sheet-delete-arm'}" data-file="${escapeHtml(file)}">
          <span class="lm-icon-medallion">${icons.render(sheetConfirmDelete ? 'check' : 'delete')}</span>
          <span>${sheetConfirmDelete ? '确认删除' : '删除'}</span>
        </button>
      `;

      // Update in-place when sheet is already open for the same file (zero slide-down/slide-up flash!)
      const existingSheet = slot.querySelector('[data-lm-part="sheet"]');
      if (existingSheet && existingSheet.dataset.sheetFile === file) {
        const coverRow = existingSheet.querySelector('.lm-sheet-cover-row');
        const gridEl = existingSheet.querySelector('.lm-sheet-grid');
        if (coverRow) coverRow.innerHTML = coverRowHtml;
        if (gridEl) gridEl.innerHTML = gridHtml;
        return;
      }

      slot.innerHTML = `
        <div data-lm-part="sheet-backdrop" data-action="close-sheet"></div>
        <div data-lm-part="sheet" data-sheet-file="${escapeHtml(file)}" role="dialog" aria-label="存档操作">
          <div class="lm-sheet-handle"></div>
          <div class="lm-sheet-header">
            <div style="min-width:0">
              <div class="lm-sheet-title">${escapeHtml(file)}</div>
              <div class="lm-sheet-sub">${escapeHtml(metaText)}</div>
            </div>
            <button type="button" class="lm-icon-btn" data-action="close-sheet" aria-label="关闭">${icons.render('close')}</button>
          </div>
          <div class="lm-sheet-cover-row">${coverRowHtml}</div>
          <div class="lm-sheet-grid">${gridHtml}</div>
        </div>
      `;
    }

    function renderBackupsDrawer() {
      const slot = rootEl.querySelector('[data-lm-part="backups-slot"]');
      if (!slot) return;
      const s = store.state;
      if (!s.backupsOpen) {
        slot.innerHTML = '';
        return;
      }

      const scopeName = s.ctx?.name || '当前角色';
      const q = s.backupsQuery.trim().toLowerCase();
      const list = q
        ? s.backups.filter((b) => b.fileName.toLowerCase().includes(q))
        : s.backups;

      const listHtml = (s.backupsLoading && !s.backups.length)
        ? '<div class="lm-skeleton"></div><div class="lm-skeleton"></div><div class="lm-skeleton"></div>'
        : (list.length
          ? list.map((b) => {
            const isConfirm = pendingBackupDelete === b.fileName;
            return `
              <div class="lm-backup-item">
                <div class="lm-patch-meta">
                  <span class="lm-patch-name" title="${escapeHtml(b.fileName)}">${escapeHtml(b.fileName)}</span>
                  <span class="lm-patch-sub">${escapeHtml(formatCompactDate(b.timestamp))} · ${b.messageCount} msg · ${escapeHtml(b.fileSizeStr)}</span>
                </div>
                ${isConfirm
                  ? `<span class="lm-confirm-pill">
                      <button type="button" class="lm-icon-btn lm-confirm-yes" data-action="backup-delete-confirm" data-backup="${escapeHtml(b.fileName)}" title="确认删除备份">${icons.render('check')}</button>
                      <button type="button" class="lm-icon-btn" data-action="backup-delete-cancel" title="取消">${icons.render('close')}</button>
                    </span>`
                  : `<div class="lm-backup-icons">
                      <button type="button" class="lm-icon-btn" data-action="backup-peek" data-backup="${escapeHtml(b.fileName)}" title="速览备份内容">${icons.render('peek')}</button>
                      <button type="button" class="lm-icon-btn" data-action="backup-restore" data-backup="${escapeHtml(b.fileName)}" title="还原为一份新存档">${icons.render('restore')}</button>
                      <button type="button" class="lm-icon-btn" data-action="backup-download" data-backup="${escapeHtml(b.fileName)}" title="下载 JSONL 备份">${icons.render('exportJsonl')}</button>
                      <button type="button" class="lm-icon-btn is-danger" data-action="backup-delete" data-backup="${escapeHtml(b.fileName)}" title="删除备份">${icons.render('delete')}</button>
                    </div>`
                }
              </div>
            `;
          }).join('')
          : `<div class="lm-empty">${icons.render('empty')}<span>「${escapeHtml(scopeName)}」还没有备份</span></div>`);

      // Mount the drawer ONCE, then only patch its list — a re-mount replays the slide-in and reads as a flash
      let aside = slot.querySelector('[data-lm-part="backups"]');
      if (!aside) {
        slot.innerHTML = `
          <div class="lm-drawer-scrim" data-action="toggle-backups"></div>
          <aside data-lm-part="backups">
            <div class="lm-studio-head">
              <span class="lm-studio-title">
                <span class="lm-icon-medallion">${icons.render('backups')}</span>
                <span class="lm-backups-title">聊天备份</span>
              </span>
              <div style="display:inline-flex;gap:4px">
                <button type="button" class="lm-icon-btn" data-action="backups-refresh" title="刷新备份列表">${icons.render('refresh')}</button>
                <button type="button" class="lm-icon-btn" data-action="toggle-backups" title="关闭">${icons.render('close')}</button>
              </div>
            </div>
            <div class="lm-studio-body">
              <input type="text" class="lm-field lm-backup-search" placeholder="搜索备份…" value="${escapeHtml(s.backupsQuery)}">
              <div class="lm-backup-list"></div>
            </div>
          </aside>
        `;
        aside = slot.querySelector('[data-lm-part="backups"]');
      }

      const titleEl = aside.querySelector('.lm-backups-title');
      if (titleEl) titleEl.textContent = `聊天备份 (${list.length})`;

      const listEl = aside.querySelector('.lm-backup-list');
      if (listEl) listEl.innerHTML = listHtml;

      const refreshBtn = aside.querySelector('[data-action="backups-refresh"]');
      if (refreshBtn) refreshBtn.classList.toggle('is-spinning', Boolean(s.backupsLoading));

      const search = aside.querySelector('.lm-backup-search');
      if (search && doc.activeElement !== search) search.value = s.backupsQuery;
    }
    function setViewEntity(entity) {
      if (!entity) return;
      const ctx = bridge.contextForEntity(entity);
      if (!ctx.valid) return;
      // A different entity gets its own index; drop the stale status line
      if (indexStatus.state !== 'idle') setIndexStatus({ state: 'idle' });
      store.update({
        ctx,
        pickerOpen: false,
        pickerQuery: '',
        pickerFavOnly: false,
        query: '',
        deepResults: null,
        timelineBucket: null,
        filter: 'all',
        selectedFiles: new Set(),
        batchMode: false,
        peekFile: null,
        peekData: null,
        editingFile: null,
      }, 'character');
      void refreshChats({ force: false, ctx });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════════
    // 切换耗时记录（设置里可开关，默认关闭）
    // 开发排查用：开启后手机上会多看一条耗时提示，控制台也会追加一条 [LM-SWITCH]
    // 复制完整日志：酒馆控制台执行  copy(JSON.stringify(window.__LM_SWITCH_LOG__))
    // ═══════════════════════════════════════════════════════════════════════
    window.__LM_SWITCH_LOG__ = window.__LM_SWITCH_LOG__ || [];
    function switchLog(phase, startedAt, extra) {
      if (!store.state.showSwitchTiming) return;
      const row = {
        at: new Date().toISOString().slice(11, 23),
        phase,
        sinceStart: startedAt == null ? null : Math.round(performance.now() - startedAt),
        ...(extra || {}),
      };
      window.__LM_SWITCH_LOG__.push(row);
      // Diagnostics only, but nobody wants an unbounded array in a long session either
      if (window.__LM_SWITCH_LOG__.length > 200) window.__LM_SWITCH_LOG__.shift();
      console.log('[LM-SWITCH]', row.phase, row.sinceStart + 'ms', (extra && extra.detail) || '');
    }

    /** Explicit, user-confirmed jump: select the character in SillyTavern and load the chat. */
    async function jumpToViewed(fileName, { confirmed = false, entity: entityOverride = null } = {}) {
      const s = store.state;
      const entity = entityOverride || (s.entities || []).find((e) => e.key === s.ctx.key);
      if (!entity) return false;
      const tSwitch = performance.now();
      const tMark = {};
      let jumped = false;
      switchLog('开始切换', tSwitch, { detail: entity.name + ' / ' + fileName });

      if (s.confirmBeforeCharacterSwitch && !confirmed) {
        const ok = await dialogs.confirm({
          title: '切换角色并加载',
          message: fileName
            ? `将切换到「${entity.name}」并打开「${fileName}」。当前对话会先由酒馆保存。`
            : `将切换到「${entity.name}」并进入该角色（它还没有任何存档）。当前对话会先由酒馆保存。`,
          confirmLabel: '切换并加载',
        });
        if (!ok) return;
      }

      // The tavern prints its own "persona auto-selected" toast on every load. When the
      // user keeps the merge on, we mute it and report the same fact inside our own one.
      const sameEntity = Boolean(s.sessionCtx?.valid && entity.key === s.sessionCtx.key);
      const wantChat = bridge.normalizeChatId(fileName);
      const personaBefore = bridge.personaState();
      if (s.mergeTavernNotices) bridge.mutePersonaNotice();

      // 面板内点击和外部脚本请求走同一张浮层卡片，不再有「面板里那套」和「独立那套」之分。
      showStandaloneCardNow(entity);

      store.update({
        pickerOpen: false,
        pickerQuery: '',
        pickerFavOnly: false,
        switching: {
          name: entity.name,
          avatarUrl: entity.avatarUrl,
          isGroup: entity.kind === 'group',
        },
      }, 'switching');

      // Which persona will this jump use? A chat-level lock beats a character binding, and
      // it only lives inside that chat's file header, so it may need a (worker) read.
      if (s.mergeTavernNotices) {
        const noteInfo = await resolvePersonaNote(s, entity, fileName, wantChat, personaBefore);
        if (noteInfo && store.state.switching) {
          store.update({ switching: { ...store.state.switching, ...noteInfo } }, 'switching');
        }
      }

      let timeoutId = null;
      try {
        // Never let a stuck tavern call keep the panel locked on the switching overlay
        await Promise.race([
          (async () => {
            if (!sameEntity) {
              // One pass: preset the chat id, then let the tavern load character + chat together
              await bridge.switchToEntity(entity, { chatFile: fileName });
              tMark.character = performance.now() - tSwitch;
              switchLog('角色已切换', tSwitch, { detail: entity.name });
            }
            const live = bridge.getActiveContext();
            const landed = live.valid && live.key === entity.key
              && (!wantChat || live.currentChat === wantChat);
            if (wantChat && !landed) {
              // Older taverns (or a stale chat id) ignore the preset — load it explicitly
              store.update({ switching: { ...store.state.switching, phase: '正在加载聊天记录…' } }, 'switching');
              await bridge.openChat(bridge.contextForEntity(entity), wantChat);
            }
            tMark.open = performance.now() - tSwitch;
            if (tMark.character == null) tMark.character = tMark.open;
            switchLog('聊天已加载', tSwitch, { detail: fileName });
          })(),
          new Promise((_, reject) => {
            timeoutId = host.setTimeout(() => reject(new Error('切换超时：酒馆没有响应，请重试')), 20000);
          }),
        ]);
        await settleJump(entity.name, personaBefore);
        jumped = true;
      } catch (err) {
        // A slow tavern often finishes the jump after our watchdog fired — never blame the
        // user for a switch that actually happened.
        const live = bridge.getActiveContext();
        const arrived = live.valid && live.key === entity.key
          && (!wantChat || live.currentChat === wantChat);
        if (arrived) {
          await settleJump(entity.name, personaBefore);
          jumped = true;
        } else {
          console.error('[LogManager:jump]', err);
          toast('error', `切换失败：${err.message}`);
        }
      } finally {
        if (timeoutId) host.clearTimeout(timeoutId);
        switchLog('面板收起', tSwitch);
        if (store.state.showSwitchTiming && tMark.open != null) {
          toast('info', `切换耗时 共 ${Math.round(performance.now() - tSwitch)}ms · 角色 ${Math.round(tMark.character || 0)}ms · 加载 ${Math.round((tMark.open || 0) - (tMark.character || 0))}ms`);
        }
        store.update({ switching: null }, 'switching');
        hideStandaloneCardNow();
      }
      return jumped;
    }

    /**
     * 同一角色下换聊天档：面板里的「打开聊天记录」走的是 bridge.openChat，
     * 以前不经过 jumpToViewed，所以完全没有切档卡片。这里统一包一层：显示卡片 → 切档 → 收起。
     */
    async function switchChatWithCard(fileName) {
      if (!fileName) return;
      const ctx = store.state.ctx;
      const entity = (store.state.entities || []).find((e) => e.key === ctx?.key) || null;
      store.update({
        switching: {
          name: entity?.name || ctx?.name || '',
          avatarUrl: entity?.avatarUrl || '',
          isGroup: Boolean(entity?.kind === 'group'),
        },
      }, 'switching');
      showStandaloneCardNow(entity);
      try {
        await bridge.openChat(ctx, fileName);
        await settleJump(entity?.name || ctx?.name || '', bridge.personaState());
      } catch (err) {
        console.error('[LogManager:switchChat]', err);
        toast('error', `切换失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        store.update({ switching: null }, 'switching');
        hideStandaloneCardNow();
      }
    }

    /** 给外部脚本用：按聊天档名 + 角色头像切档，走和面板点击完全相同的流程
     *  （遮罩动画、20s 看门狗、落地校验、失败提示），只吃一次请求。 */
    async function jumpToChatFile(chatId, opts = {}) {
      const fileName = bridge.normalizeChatId(chatId);
      if (!fileName) return false;
      const avatar = String(opts.avatar || '').trim();
      const current = store.state?.sessionCtx;
      if (current?.valid && bridge.normalizeChatId(current.currentChat) === fileName) return true;
      const entities = bridge.listEntities();
      const entity =
        (avatar && entities.find((e) => e.avatarId === avatar)) ||
        (opts.name && entities.find((e) => e.name === opts.name)) ||
        entities.find((e) => e.kind === 'char' && bridge.normalizeChatId(e.lastChat) === fileName) ||
        entities.find((e) => e.kind === 'group' && bridge.normalizeChatId(e.lastChat) === fileName) ||
        null;
      if (!entity) return false;
      // 外部请求只要那张切档卡片，不要面板和它的全屏底。
      // 卡片改挂到 body 下的独立浮层，面板保持关闭。
      return jumpToViewed(fileName, { confirmed: true, entity });
    }

    /**
     * Work out which persona the upcoming jump will use.
     * Priority: chat-level lock (only readable from the chat file header) → character binding.
     * Returns null when nothing will change, so the card never advertises a no-op.
     */
    async function resolvePersonaNote(s, entity, fileName, wantChat, personaBefore) {
      let avatar = '';
      if (fileName && s.peekFile === fileName && s.peekData?.persona) {
        avatar = s.peekData.persona;
      }
      if (!avatar && wantChat) {
        // The header read is bounded: a slow server must never hold up the switch
        avatar = await Promise.race([
          bridge.fetchChatPersona(bridge.contextForEntity(entity), wantChat).catch(() => ''),
          new Promise((resolve) => host.setTimeout(() => resolve(''), 2500)),
        ]);
      }
      if (!avatar) avatar = bridge.predictPersonaAvatarFor(entity);
      if (!avatar || avatar === personaBefore?.avatar) return null;
      return {
        note: `用户设定：${bridge.personaNameFor(avatar)}`,
        noteAvatar: bridge.personaAvatarUrl(avatar),
      };
    }

    /** Close the panel and say exactly one thing: where we are, and who we now speak as. */
    async function settleJump(entityName, personaBefore) {
      const live = bridge.getActiveContext();
      const personaAfter = bridge.personaState();
      const noteShown = Boolean(store.state.switching?.note);
      const avatarChanged = Boolean(
        store.state.mergeTavernNotices
        && personaBefore?.avatar
        && personaAfter.avatar
        && personaAfter.avatar !== personaBefore.avatar
      );
      const nameChanged = Boolean(
        personaBefore?.name
        && personaAfter.name
        && personaAfter.name !== personaBefore.name
      );

      // The card may already advertise the persona (predicted up front); only add a late
      // strip when the change is visible only after the fact.
      if (avatarChanged && !noteShown) {
        const sw = store.state.switching;
        if (sw) {
          store.update({
            switching: {
              ...sw,
              note: `用户设定：${personaAfter.name || personaAfter.avatar}`,
              noteAvatar: bridge.personaAvatarUrl(personaAfter.avatar),
            },
          }, 'switching');
          await new Promise((resolve) => host.setTimeout(resolve, 420));
        }
      }
      close();
      if (live.valid) store.update({ sessionCtx: live }, 'session');
      // Repeating a name that did not change would only add noise
      toast('success', nameChanged
        ? `已切换到「${entityName}」· 用户设定：${personaAfter.name}`
        : `已切换到「${entityName}」`);
    }

    /**
     * Slim, theme-agnostic strip that makes the "browsing someone else" state impossible to miss.
     * Hidden entirely in normal mode, so the default UI is untouched.
     */
    function renderSessionBanner() {
      const el = rootEl?.querySelector('[data-lm-part="session-banner"]');
      if (!el) return;
      const s = store.state;
      const previewing = isAway(s) && Boolean(s.sessionCtx?.valid);
      el.classList.toggle('is-on', previewing);
      if (!previewing) {
        el.innerHTML = '';
        return;
      }
      el.innerHTML = `
        <span class="lm-sb-eye">${icons.render('peek')}</span>
        <span class="lm-sb-text">正在预览 <b>${escapeHtml(s.ctx.name || '')}</b> 的存档 · 尚未切换</span>
        <button type="button" class="lm-sb-back" data-action="back-to-session">回到「${escapeHtml(s.sessionCtx.name || '')}」</button>
      `;
    }

    /**
     * Cover the panel while a jump is loading, so the user never sees the tavern's
     * own raw loading screen and cannot queue a second switch by tapping again.
     */
    function renderSwitchOverlay() {
      switchRenderCount += 1;
      switchLastRenderAt = Date.now();
      const inPanel = rootEl?.querySelector('[data-lm-part="switch-slot"]');
      const slot = standaloneSwitch ? ensureStandaloneSwitchRoot() : inPanel;
      if (!slot) return;
      const sw = store.state.switching;
      if (!sw) {
        for (const target of [slot, inPanel]) {
          if (!target) continue;
          target.classList.remove('is-on');
          target.innerHTML = '';
        }
        return;
      }
      // 不再清空面板内的那份：以前这里会把面板卡片 innerHTML 清掉，
      // 之后面板内再跳转就永远没弹窗了。两条路径各管各的显示状态。
      slot.classList.add('is-on');
      const existing = slot.querySelector('.lm-switch-card');
      if (existing) {
        const title = existing.querySelector('.lm-switch-title');
        if (title) title.innerHTML = `${escapeHtml(sw.phase || '正在切换…')} <b>${escapeHtml(sw.name || '')}</b>`;
        const hint = existing.querySelector('.lm-switch-hint');
        if (hint) {
          const noteText = sw.note || '正在加载聊天记录，请稍候…';
          hint.classList.toggle('is-note', Boolean(sw.note));
          hint.innerHTML = sw.note && sw.noteAvatar
            ? `<img src="${escapeHtml(sw.noteAvatar)}" alt=""><span>${escapeHtml(noteText)}</span>`
            : escapeHtml(noteText);
        }
        return;
      }
      slot.innerHTML = `
        <div class="lm-switch-card" role="status" aria-live="polite">
          <span class="lm-switch-av">${sw.avatarUrl
            ? `<img src="${escapeHtml(sw.avatarUrl)}" alt="">`
            : icons.render(sw.isGroup ? 'group' : 'character')}</span>
          <span class="lm-switch-title">${escapeHtml(sw.phase || '正在切换…')} <b>${escapeHtml(sw.name || '')}</b></span>
          <span class="lm-switch-bar"><i></i></span>
          <span class="lm-switch-hint ${sw.note ? 'is-note' : ''}">${sw.note && sw.noteAvatar
            ? `<img src="${escapeHtml(sw.noteAvatar)}" alt=""><span>${escapeHtml(sw.note)}</span>`
            : escapeHtml(sw.note || '正在加载聊天记录，请稍候…')}</span>
        </div>
      `;
    }

    function renderChrome() {
      const slot = rootEl.querySelector('[data-lm-part="chrome-slot"]');
      if (!slot) return;
      const activeTheme = themeEngine.getActiveTheme();
      if (typeof activeTheme?.slots?.renderChrome === 'function') {
        slot.innerHTML = activeTheme.slots.renderChrome({
          state: store.state,
          stats: store.getStats(),
          escapeHtml,
          icons,
        });
      } else {
        slot.innerHTML = '';
      }
    }

    function renderBatchDock() {
      const slot = rootEl.querySelector('[data-lm-part="batch-slot"]');
      if (!slot) return;
      const s = store.state;
      if (!s.batchMode) {
        if (slot.innerHTML) slot.innerHTML = '';
        return;
      }
      const count = s.selectedFiles.size;
      // Mount the dock once and only patch it afterwards: rebuilding it on every tap
      // replayed the entrance animation, so the pill visibly jumped while ticking rows.
      let dock = slot.querySelector('[data-lm-part="batch-dock"]');
      if (!dock) {
        slot.innerHTML = `
          <div data-lm-part="batch-dock">
            <span class="lm-batch-count"></span>
            <button type="button" class="lm-icon-btn" data-action="batch-select-all" title="全选 / 取消全选">${icons.render('selectAll')}</button>
            <button type="button" class="lm-icon-btn" data-action="batch-export" title="批量导出 JSONL">${icons.render('exportJsonl')}</button>
            <button type="button" class="lm-icon-btn is-danger" data-action="batch-delete" title="批量删除所选">${icons.render('delete')}</button>
            <button type="button" class="lm-icon-btn" data-action="toggle-batch" title="退出批量模式">${icons.render('close')}</button>
          </div>
        `;
        dock = slot.querySelector('[data-lm-part="batch-dock"]');
      }
      const countEl = dock.querySelector('.lm-batch-count');
      if (countEl) countEl.textContent = String(count);
      dock.querySelectorAll('[data-action="batch-export"], [data-action="batch-delete"]')
        .forEach((btn) => { btn.disabled = count === 0; });
    }

    /** Repaint only the selection decoration of the visible cards (no list rebuild, no scroll jump). */
    function paintSelection() {
      const selected = store.state.selectedFiles;
      rootEl.querySelectorAll('[data-lm-part="card"]').forEach((card) => {
        const fileName = card.dataset.file;
        if (!fileName) return;
        const on = selected.has(fileName);
        card.classList.toggle('is-selected', on);
        const check = card.querySelector('.lm-card-check');
        if (check) check.innerHTML = on ? icons.render('check') : '';
      });
    }

    function safeCall(fn, label) {
      try { fn(); } catch (err) { console.error(`[LogManager:render:${label}]`, err); }
    }

    // Reasons that only ever change the list area — never the drawers, peek or overlays.
    const LIST_REASONS = new Set([
      'pin', 'sort', 'filter', 'layout', 'theme', 'renamed', 'deleted',
      'batch', 'batch-deleted', 'timeline', 'ins-sub', 'ins-tab', 'loaded', 'cache-hit',
    ]);

    function renderAll(reason = 'update') {
      if (!rootEl) return;
      // A different entity means every cached context window belongs to another character
      if (reason === 'character') clearContext();
      if (reason === 'picker') {
        safeCall(picker.render, 'picker');
        return;
      }
      if (reason === 'switching') {
        safeCall(renderSwitchOverlay, 'switch');
        return;
      }
      if (reason === 'nav') {
        safeCall(paintFocus, 'focus');
        return;
      }
      if (reason === 'select') {
        safeCall(renderBatchDock, 'batch');
        safeCall(paintSelection, 'select');
        return;
      }
      if (LIST_REASONS.has(reason)) {
        safeCall(renderHero, 'hero');
        safeCall(renderControls, 'controls');
        safeCall(renderFeed, 'feed');
        safeCall(renderChrome, 'chrome');
        safeCall(renderBatchDock, 'batch');
        safeCall(renderSessionBanner, 'banner');
        safeCall(peekPanel.render, 'peek');
        safeCall(renderActionSheet, 'sheet');
        return;
      }
      if (reason === 'character' || reason === 'session') {
        safeCall(renderHero, 'hero');
        safeCall(renderControls, 'controls');
        safeCall(renderFeed, 'feed');
        safeCall(peekPanel.render, 'peek');
        safeCall(peekPanel.renderBackup, 'backup-peek');
        safeCall(renderChrome, 'chrome');
        safeCall(renderBatchDock, 'batch');
        safeCall(picker.render, 'picker');
        safeCall(renderSessionBanner, 'banner');
        safeCall(renderSwitchOverlay, 'switch');
        return;
      }
      if (reason === 'search') {
        // Typing must never rebuild the input element: on mobile that breaks IME
        // composition and costs a full controls re-render per keystroke.
        safeCall(renderFeed, 'feed');
        safeCall(syncSearchChrome, 'search');
        return;
      }
      if (reason === 'deep') {
        safeCall(renderFeed, 'feed');
        safeCall(syncSearchChrome, 'search');
        return;
      }
      if (reason === 'peek') {
        safeCall(peekPanel.render, 'peek');
        safeCall(peekPanel.renderBackup, 'backup-peek');
        safeCall(renderFeed, 'feed');
        return;
      }
      if (reason === 'sheet') {
        safeCall(renderActionSheet, 'sheet');
        return;
      }
      if (reason === 'backups') {
        safeCall(renderHero, 'hero');
        safeCall(renderBackupsDrawer, 'backups');
        safeCall(picker.render, 'picker');
        // Closing the drawer from a backup preview must clear both surfaces in one pass —
        // rendering only the drawer left a stale preview / drawer stuck over the panel.
        safeCall(peekPanel.render, 'peek');
        safeCall(peekPanel.renderBackup, 'backup-peek');
        return;
      }
      if (reason === 'toolbar') {
        const tb = rootEl.querySelector('[data-lm-part="toolbar"]');
        if (tb) {
          const collapsed = !store.state.toolbarExpanded;
          tb.classList.toggle('is-collapsed', collapsed);
          const toggleBtn = tb.querySelector('.lm-tool-toggle');
          if (toggleBtn) {
            toggleBtn.title = collapsed ? '展开工具栏' : '收起工具栏';
            toggleBtn.setAttribute('aria-label', toggleBtn.title);
            toggleBtn.setAttribute('aria-expanded', String(!collapsed));
          }
          return;
        }
      }
      if (reason === 'pref') {
        // A switch flip only changes switches: rebuilding the theme and patch lists here made
        // every tap repaint the whole drawer.
        safeCall(studio.renderSwitches, 'pref');
        return;
      }
      if (reason === 'studio') {
        safeCall(renderHero, 'hero');
        safeCall(studio.render, 'studio');
        safeCall(renderBackupsDrawer, 'backups');
        safeCall(peekPanel.render, 'peek');
        safeCall(peekPanel.renderBackup, 'backup-peek');
        safeCall(picker.render, 'picker');
        return;
      }
      safeCall(renderHero, 'hero');
      safeCall(renderControls, 'controls');
      safeCall(renderIndexStrip, 'index');
      safeCall(renderFeed, 'feed');
      safeCall(peekPanel.render, 'peek');
      safeCall(renderChrome, 'chrome');
      safeCall(renderBatchDock, 'batch');
      safeCall(renderActionSheet, 'sheet');
      safeCall(renderBackupsDrawer, 'backups');
      safeCall(peekPanel.renderBackup, 'backup-peek');
      safeCall(studio.render, 'studio');
      safeCall(picker.render, 'picker');
      safeCall(renderSessionBanner, 'banner');
      safeCall(renderSwitchOverlay, 'switch');
    }

    /** Cheap check: would repainting the list change anything the user can see? */
    function sameChatList(a, b) {
      if (a === b) return true;
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (a[i].fileName !== b[i].fileName) return false;
        if (a[i].timestamp !== b[i].timestamp) return false;
        if (a[i].messageCount !== b[i].messageCount) return false;
        if (a[i].fileSizeStr !== b[i].fileSizeStr) return false;
      }
      return true;
    }

    /** A phone on a flaky link drops a request now and then; one silent retry beats an error
     *  the user has to notice and re-trigger by hand. Aborts are never retried. */
    async function fetchChatsWithRetry(ctx, signal) {
      try {
        return await bridge.fetchChats(ctx, { signal });
      } catch (err) {
        if (signal?.aborted) throw err;
        await new Promise((resolve) => host.setTimeout(resolve, 600));
        if (signal?.aborted) throw err;
        return bridge.fetchChats(ctx, { signal });
      }
    }

    async function refreshChats({ force = false, ctx = store.state.ctx } = {}) {
      const s = store.state;
      if (!ctx?.valid) return;

      fetchAbort?.abort();
      fetchAbort = new host.AbortController();

      const cached = store.getCached(ctx.key);
      if (!force && cached?.items?.length) {
        // open() seeds the feed straight from this same cache object, so when the arrays are
        // identical the cards are already correct: repaint only the refresh button instead of
        // rebuilding the list and restarting every image in it.
        const alreadyShown = store.state.items === cached.items;
        store.update(
          { ctx, items: cached.items, loading: false, revalidating: true, error: null },
          alreadyShown ? 'toolbar' : 'cache-hit'
        );
      } else {
        store.update({ ctx, loading: !s.items.length, revalidating: true, error: null }, 'loading');
      }

      try {
        const fresh = await fetchChatsWithRetry(ctx, fetchAbort.signal);
        if (fetchAbort.signal.aborted) return;
        store.setCached(ctx.key, fresh);
        const live = bridge.getActiveContext();
        // The list usually comes back identical to what the cache already painted. Repainting
        // it then restarts every image and re-announces the roll-in for no reason, so only the
        // chrome is refreshed. A changed session still needs a full pass: the "current chat"
        // marker lives in the cards.
        const sessionMoved = live.valid
          && (!s.sessionCtx?.valid || s.sessionCtx.key !== live.key || s.sessionCtx.currentChat !== live.currentChat);
        store.update({
          items: fresh,
          loading: false,
          revalidating: false,
          error: null,
          ...(live.valid ? { sessionCtx: live } : {}),
        }, sameChatList(fresh, s.items) && !sessionMoved ? 'toolbar' : 'loaded');
      } catch (err) {
        if (fetchAbort.signal.aborted) return;
        console.error('[LogManager] Fetch chats failed:', err);
        store.update({ loading: false, revalidating: false, error: err.message }, 'error');
        toast('error', `无法读取聊天列表：${err.message}`);
      }
    }

    async function loadBackups() {
      backupsAbort?.abort();
      backupsAbort = new host.AbortController();
      store.update({ backupsLoading: true }, 'backups');
      try {
        const list = await bridge.fetchBackups(backupsAbort.signal, { name: store.state.ctx?.name, avatarId: store.state.ctx?.avatarId, isGroup: store.state.ctx?.isGroup });
        if (backupsAbort.signal.aborted) return;
        store.update({ backups: list, backupsLoading: false }, 'backups');
      } catch (err) {
        if (backupsAbort.signal.aborted) return;
        console.error('[LogManager:backups]', err);
        store.update({ backupsLoading: false }, 'backups');
        toast('error', '无法读取聊天备份列表');
      }
    }

    async function openPeek(fileName, { isBackup = false } = {}) {
      const s = store.state;
      if (!fileName) return;
      if (!isBackup && s.peekFile === fileName && !s.peekIsBackup && s.layout !== 'split') {
        store.update({ peekFile: null, peekData: null, peekLoading: false, peekIsBackup: false }, 'peek');
        return;
      }
      const seedItem = s.items.find((x) => x.fileName === fileName);
      store.update({
        peekFile: fileName,
        peekData: null,
        peekSeed: seedItem?.preview || '',
        peekLoading: true,
        peekIsBackup: isBackup,
      }, 'peek');
      try {
        const data = isBackup
          ? await bridge.peekBackupMessages(fileName, 8)
          : await bridge.peekChatMessages(s.ctx, fileName, 6);
        if (store.state.peekFile !== fileName) return;
        store.update({ peekData: data, peekSeed: '', peekLoading: false }, 'peek');
      } catch (err) {
        console.error('[LogManager:peek]', err);
        if (store.state.peekFile !== fileName) return;
        store.update({ peekData: { total: 0, messages: [] }, peekSeed: '', peekLoading: false }, 'peek');
      }
    }

    /** Rename one archive and keep everything derived from it in sync. Shared by our own inline
     *  rename and by requests that other scripts send through the tavern's public API. */
    async function applyRename(oldFileName, newFileName) {
      const trimmed = String(newFileName || '').trim();
      if (!trimmed || trimmed === oldFileName) return { ok: false, fileName: oldFileName };
      const s = store.state;
      const res = await bridge.renameChat(s.ctx, oldFileName, trimmed);
      if (!res.ok) return res;
      const finalName = res.fileName;
      store.renamePin(oldFileName, finalName);
      void LM.covers.rename(s.ctx.key, oldFileName, finalName);
      const nextItems = s.items.map((it) => (it.fileName === oldFileName ? { ...it, fileName: finalName } : it));
      const nextCtx = { ...s.ctx, currentChat: s.ctx.currentChat === oldFileName ? finalName : s.ctx.currentChat };
      store.setCached(nextCtx.key, nextItems);
      store.update({
        ctx: nextCtx,
        items: nextItems,
        peekFile: s.peekFile === oldFileName ? finalName : s.peekFile,
      }, 'renamed');
      // 告诉联动脚本（相册的画卷作品记的是聊天文件名）：这个档改名了，自己换绑。
      try {
        host.dispatchEvent(new CustomEvent('st-logmanager:chat-renamed', {
          detail: {
            oldName: oldFileName,
            newName: finalName,
            avatar: String(s.ctx?.avatarId || ''),
            key: s.ctx?.key || '',
          },
        }));
      } catch {}
      return res;
    }

    async function commitInlineRename(oldFileName, newFileName) {
      const trimmed = String(newFileName || '').trim();
      store.update({ editingFile: null }, 'rename-end');
      if (!trimmed || trimmed === oldFileName) return;

      try {
        const res = await applyRename(oldFileName, trimmed);
        if (!res.ok) return;
        toast('success', `已重命名为 ${res.fileName}`);
      } catch (err) {
        console.error('[LogManager:rename]', err);
        toast('error', `重命名失败：${err.message}`);
      }
    }

    async function executeDelete(fileName) {
      const s = store.state;
      pendingDeleteFile = null;
      sheetConfirmDelete = false;
      const cardEl = rootEl?.querySelector(`[data-lm-part="card"][data-file="${CSS.escape(fileName)}"]`);
      cardEl?.classList.add('is-removing');

      try {
        await bridge.deleteChat(s.ctx, fileName);
        store.removePin(fileName);
        void LM.covers.remove(s.ctx.key, fileName);
        const nextItems = s.items.filter((it) => it.fileName !== fileName);
        const nextSelected = new Set(s.selectedFiles);
        nextSelected.delete(fileName);
        const liveCtx = bridge.getActiveContext();
        store.setCached(s.ctx.key, nextItems);
        store.update({
          ctx: s.ctx,
          ...(liveCtx.valid ? { sessionCtx: liveCtx } : {}),
          items: nextItems,
          selectedFiles: nextSelected,
          actionSheetFile: s.actionSheetFile === fileName ? null : s.actionSheetFile,
          peekFile: s.peekFile === fileName ? null : s.peekFile,
        }, 'deleted');
      } catch (err) {
        cardEl?.classList.remove('is-removing');
        console.error('[LogManager:delete]', err);
        toast('error', `删除失败：${err.message}`);
      }
    }

    async function executeBatchDelete() {
      const rawCtx = store.state.ctx;
      if (!rawCtx?.valid) return;
      const rawFiles = [...store.state.selectedFiles];
      if (!rawFiles.length) return;

      // The stored ctx can be one render behind; the live tavern is the truth for the active chat id
      const live = bridge.getActiveContext();
      const sameEntity = live.valid && live.key === rawCtx.key;
      const ctx = sameEntity ? live : rawCtx;
      if (sameEntity) store.update({ ctx, sessionCtx: live }, 'batch');

      const currentFile = rawFiles.includes(ctx.currentChat) ? ctx.currentChat : '';
      const choice = await dialogs.confirm({
        title: '批量删除存档',
        message: `确定永久删除已选中的 ${rawFiles.length} 个聊天记录吗？此操作不可撤销。`,
        warn: currentFile
          ? `其中「${currentFile}」是你正在进行的聊天。删除它之后，酒馆会自动切到最新的其他存档；一个都不剩时会开一个空对话。`
          : '',
        confirmLabel: currentFile ? `全部删除（${rawFiles.length}）` : `删除 ${rawFiles.length} 个`,
        extraLabel: currentFile ? '保留当前这个' : '',
        danger: true,
      });
      if (!choice) return;

      const files = (choice === 'extra' && currentFile)
        ? rawFiles.filter((f) => f !== currentFile)
        : rawFiles;
      if (!files.length) {
        store.update({ batchMode: false, selectedFiles: new Set() }, 'batch');
        return;
      }

      let res = { succeeded: [], failed: [] };
      try {
        res = await bridge.deleteChatsBatch(ctx, files);
      } catch (err) {
        console.error('[LogManager:batchDelete]', err);
        toast('error', `批量删除失败：${err.message}`);
        return;
      }

      const deletedSet = new Set(res.succeeded);
      for (const f of res.succeeded) {
        store.removePin(f);
        void LM.covers.remove(ctx.key, f);
      }

      const nextItems = store.state.items.filter((it) => !deletedSet.has(it.fileName));
      const liveAfter = bridge.getActiveContext();
      store.setCached(ctx.key, nextItems);
      store.update({
        ctx: sameEntity && liveAfter.valid ? liveAfter : ctx,
        ...(liveAfter.valid ? { sessionCtx: liveAfter } : {}),
        items: nextItems,
        selectedFiles: new Set(),
        batchMode: false,
        peekFile: deletedSet.has(store.state.peekFile) ? null : store.state.peekFile,
      }, 'batch-deleted');

      if (res.failed.length) {
        console.warn('[LogManager:batchDelete] partial failures:', res.failed);
        toast('warning', `已删除 ${res.succeeded.length} 个，${res.failed.length} 个删除失败`);
      } else {
        const kept = rawFiles.length - files.length;
        toast('success', kept > 0
          ? `已删除 ${res.succeeded.length} 个，保留了当前聊天`
          : `已删除 ${res.succeeded.length} 个聊天记录`);
      }
    }

    async function executeBatchExport() {
      const files = [...store.state.selectedFiles];
      if (!files.length) return;
      for (const f of files) {
        try {
          await bridge.exportChat(store.state.ctx, f, 'jsonl');
        } catch (err) {
          console.error('[LogManager:batchExport]', f, err);
        }
      }
      toast('success', `已导出 ${files.length} 个聊天记录`);
    }

    async function handleImportFiles(fileList) {
      if (!fileList?.length) return;
      try {
        const imported = await bridge.importChats(store.state.ctx, fileList);
        toast('success', `已导入 ${imported.length || fileList.length} 个聊天记录`);
        await refreshChats({ force: true });
      } catch (err) {
        console.error('[LogManager:import]', err);
        toast('error', `导入失败：${err.message}`);
      }
    }

    function bindEvents(signal) {
      rootEl.addEventListener('click', async (e) => {
        if (e.target.matches('[data-lm-part="backdrop"]')) {
          close();
          return;
        }

        // Auto-collapse expanded top toolbar when clicking anywhere outside the toolbar pill
        if (store.state.toolbarExpanded && !e.target.closest('[data-lm-part="toolbar"]')) {
          store.update({ toolbarExpanded: false }, 'toolbar');
        }

        const btn = e.target.closest('[data-action]');
        if (btn && rootEl.contains(btn)) {
          e.stopPropagation();
          const action = btn.dataset.action;
          const file = btn.dataset.file;
          const backupName = btn.dataset.backup;
          const s = store.state;

          switch (action) {
            case 'close':
              close();
              break;
            case 'open-picker': {
              const entities = bridge.sortEntitiesLikeSt(bridge.listEntities());
              // The panel opened with a snapshot of the session. If the tavern changed
              // character since then, the picker would mark the OLD one as current until
              // some unrelated refresh corrected it — re-read the live session here.
              const live = bridge.getActiveContext();
              store.update({
                ...(live.valid ? { sessionCtx: live } : {}),
                pickerOpen: true,
                pickerQuery: '',
                pickerFavOnly: false,
                entities,
              }, 'picker');
              break;
            }
            case 'close-picker':
              store.update({ pickerOpen: false, pickerQuery: '', pickerFavOnly: false }, 'picker');
              break;
            case 'clear-picker-query':
              store.update({ pickerQuery: '' }, 'picker');
              break;
            case 'picker-fav-filter':
              store.update({ pickerFavOnly: btn.dataset.fav === '1' }, 'picker');
              break;
            case 'pick-entity': {
              const entity = (s.entities || []).find((e) => e.key === btn.dataset.key);
              if (!entity) break;
              if (entity.key === s.ctx.key) { store.update({ pickerOpen: false, pickerQuery: '', pickerFavOnly: false }, 'picker'); break; }
              setViewEntity(entity);
              break;
            }
            case 'back-to-session': {
              const live = bridge.getActiveContext();
              const homeCtx = live.valid ? live : s.sessionCtx;
              if (!homeCtx?.valid) break;
              store.update({
                ctx: homeCtx,
                sessionCtx: homeCtx,
                pickerOpen: false,
                pickerQuery: '',
                pickerFavOnly: false,
                query: '',
                deepResults: null,
                timelineBucket: null,
                filter: 'all',
                selectedFiles: new Set(),
                batchMode: false,
                peekFile: null,
                peekData: null,
              }, 'character');
              void refreshChats({ force: false, ctx: homeCtx });
              break;
            }
            case 'toggle-remember-browsed': {
              const next = !s.rememberBrowsed;
              if (!next) LM.env.storage.remove(LAST_VIEW_KEY);
              store.update({ rememberBrowsed: next }, 'pref');
              break;
            }
            case 'toggle-takeover-rename':
              store.update({ takeoverRename: !s.takeoverRename }, 'pref');
              break;
            case 'toggle-takeover-delete':
              store.update({ takeoverDelete: !s.takeoverDelete }, 'pref');
              break;
            case 'toggle-confirm-char-switch':
              store.update({ confirmBeforeCharacterSwitch: !s.confirmBeforeCharacterSwitch }, 'pref');
              break;
            case 'toggle-merge-notices':
              store.update({ mergeTavernNotices: !s.mergeTavernNotices }, 'pref');
              break;
            case 'toggle-switch-timing':
              store.update({ showSwitchTiming: !s.showSwitchTiming }, 'pref');
              break;
            case 'clear-hide-tags':
              applyHiddenTags('');
              studio.render();
              break;
            case 'toggle-toolbar':
              store.update({ toolbarExpanded: !s.toolbarExpanded }, 'toolbar');
              break;
            case 'cycle-color-mode': {
              const nextMode = COLOR_MODE_ORDER[(COLOR_MODE_ORDER.indexOf(s.colorMode) + 1) % COLOR_MODE_ORDER.length];
              store.update({ colorMode: nextMode }, 'color-mode');
              syncColorModeAttr();
              break;
            }
            case 'toggle-scrollbars': {
              const nextHide = !s.hideScrollbars;
              store.update({ hideScrollbars: nextHide }, 'pref');
              if (rootEl) rootEl.dataset.lmScrollbar = nextHide ? 'hidden' : 'visible';
              break;
            }
            case 'confirm-ok':
              dialogs.close(true);
              break;
            case 'confirm-extra':
              dialogs.close('extra');
              break;
            case 'confirm-cancel':
              dialogs.close(false);
              break;
            case 'toggle-confirm-switch': {
              store.update({ confirmBeforeSwitch: !s.confirmBeforeSwitch }, 'pref');
              break;
            }
            case 'toggle-confirm-new-chat': {
              store.update({ confirmBeforeNewChat: !s.confirmBeforeNewChat }, 'pref');
              break;
            }
            case 'refresh':
              btn.classList.add('is-spinning');
              if (e.shiftKey) {
                try { await hotReload.reloadNow(); } catch (err) { toast('error', `热重载失败：${err.message}`); }
                finally { btn.classList.remove('is-spinning'); }
              } else {
                try {
                  const [, ver] = await Promise.all([
                    refreshChats({ force: true }),
                    hotReload.checkVersion().catch(() => null),
                  ]);
                  if (ver?.hasUpdate) {
                    await hotReload.reloadNow();
                  }
                } catch (err) {
                  toast('error', `热更新失败：${err.message}`);
                } finally {
                  btn.classList.remove('is-spinning');
                }
              }
              break;
            case 'hot-reload':
              btn.classList.add('is-spinning');
              try { await hotReload.reloadNow(); } catch (err) { toast('error', `热重载失败：${err.message}`); }
              finally { btn.classList.remove('is-spinning'); }
              break;
            case 'new-chat': {
              if (isAway(s)) {
                const ok = await dialogs.confirm({
                  title: '切换到该角色',
                  message: `你正在浏览「${s.ctx?.name || ''}」，它不是当前角色。要切换到它并新建聊天吗？`,
                  confirmLabel: '切换并新建',
                });
                if (!ok) break;
                await jumpToViewed(null, { confirmed: true });
                await bridge.createNewChat();
                break;
              }
              if (s.confirmBeforeNewChat) {
                const ok = await dialogs.confirm({
                  title: '新建聊天',
                  message: '确定要开启一个全新的聊天记录吗？',
                  confirmLabel: '确认新建',
                });
                if (!ok) break;
              }
              close();
              await bridge.createNewChat();
              break;
            }
            case 'import':
              if (isAway(s)) {
                const ok = await dialogs.confirm({
                  title: '切换到该角色',
                  message: `你正在浏览「${s.ctx?.name || ''}」，它不是当前角色。要切换到它并导入聊天文件吗？`,
                  confirmLabel: '切换并导入',
                });
                if (!ok) break;
                await jumpToViewed(null, { confirmed: true });
                // a file dialog cannot be opened reliably after an await — reopen and let the user tap import
                toast('info', `已切换到「${s.ctx?.name || ''}」，请再次点击导入`);
                await open();
                break;
              }
              fileInputEl?.click();
              break;
            case 'toggle-backups': {
              const nextOpen = !s.backupsOpen;
              pendingBackupDelete = null;
              store.update({
                backupsOpen: nextOpen,
                studioOpen: false,
                actionSheetFile: null,
                pickerOpen: false,
                pickerQuery: '',
                // A backup preview belongs to the drawer — closing the drawer closes it too
                ...(nextOpen ? {} : { peekFile: null, peekData: null, peekLoading: false, peekIsBackup: false }),
              }, 'backups');
              if (nextOpen && !s.backups.length) void loadBackups();
              break;
            }
            case 'backups-refresh':
              void loadBackups();
              break;
            case 'backup-peek':
              void openPeek(backupName, { isBackup: true });
              break;
            case 'backup-restore': {
              const targetName = store.state.ctx?.name || '当前角色';
              const mine = String(targetName).replace(/[^a-z0-9]/gi, '_').toLowerCase();
              const foreignBackup = Boolean(mine) && !String(backupName).toLowerCase().includes(mine);
              const choice = await dialogs.confirm({
                title: '还原聊天备份',
                message: `将把「${backupName}」导入为「${targetName}」的一份新存档，现有聊天不会被覆盖。`,
                warn: foreignBackup
                  ? `这份备份属于其他角色。导入后它会成为「${targetName}」的一条聊天记录，不会回到原角色。`
                  : '',
                confirmLabel: '仅还原',
                extraLabel: '还原并跳转',
              });
              if (!choice) break;
              try {
                const imported = await bridge.restoreBackup(store.state.ctx, backupName);
                toast('success', `已恢复备份：${backupName}`);
                store.update({ backupsOpen: false, peekFile: null, peekData: null, peekLoading: false, peekIsBackup: false }, 'backups');
                await refreshChats({ force: true });
                if (choice === 'extra' && Array.isArray(imported) && imported.length) {
                  if (isAway(store.state)) {
                    await jumpToViewed(imported[0], { confirmed: true });
                  } else {
                    close();
                    await bridge.openChat(store.state.ctx, imported[0]);
                  }
                }
              } catch (err) {
                toast('error', `恢复备份失败：${err.message}`);
              }
              break;
            }
            case 'backup-download':
              try {
                await bridge.downloadBackupFile(backupName);
                toast('success', `已下载备份：${backupName}`);
              } catch (err) {
                toast('error', err.message);
              }
              break;
            case 'backup-delete': {
              const ok = await dialogs.confirm({
                title: '删除聊天备份',
                message: `确定永久删除备份「${backupName}」吗？此操作不可撤销。`,
                confirmLabel: '确认删除',
                danger: true,
              });
              if (!ok) break;
              try {
                await bridge.deleteBackup(backupName);
                store.update({ backups: s.backups.filter((b) => b.fileName !== backupName) }, 'backups');
                toast('success', '已删除备份');
              } catch (err) {
                toast('error', `删除备份失败：${err.message}`);
              }
              break;
            }
            case 'backup-delete-cancel':
              pendingBackupDelete = null;
              renderBackupsDrawer();
              break;
            case 'backup-delete-confirm':
              pendingBackupDelete = null;
              try {
                await bridge.deleteBackup(backupName);
                store.update({ backups: s.backups.filter((b) => b.fileName !== backupName) }, 'backups');
                toast('success', '已删除备份');
              } catch (err) {
                toast('error', `删除备份失败：${err.message}`);
              }
              break;
            case 'toggle-batch':
              if (isAway(s)) {
                toast('warning', '预览其他角色时不可批量操作，请先回到当前角色');
                break;
              }
              store.update({ batchMode: !s.batchMode, selectedFiles: new Set(), actionSheetFile: null }, 'batch');
              break;
            case 'toggle-studio':
              store.update({ studioOpen: !s.studioOpen, backupsOpen: false, actionSheetFile: null }, 'studio');
              break;
            case 'clear-search':
              clearContext();
              store.update({ query: '', deepResults: null }, 'search');
              break;
            case 'toggle-context': {
              const key = contextKey(file);
              if (ctxOpen.has(key)) {
                ctxOpen.delete(key);
                paintContextCard(file);
                break;
              }
              ctxOpen.add(key);
              paintContextCard(file);
              if (!ctxCache.has(key) || ctxCache.get(key).status === 'error') void loadContext(file);
              break;
            }
            case 'jump-entity':
              void jumpToViewed(null);
              break;
            case 'feed-more':
              feedLimit += FEED_PAGE;
              renderFeed();
              break;
            case 'toggle-deep': {
              const nextDeep = !s.deepSearch;
              // The icon and placeholder change with the mode, so the controls must repaint
              store.update({ deepSearch: nextDeep, deepResults: null }, 'deep');
              if (nextDeep && s.query.trim()) triggerDeepSearch(s.query);
              break;
            }
            case 'filter':
              store.update({ filter: btn.dataset.filter, insTab: 'feed', focusedIndex: -1 }, 'filter');
              break;
            case 'cycle-sort': {
              const nextSort = SORT_ORDER[(SORT_ORDER.indexOf(s.sort) + 1) % SORT_ORDER.length];
              store.update({ sort: nextSort }, 'sort');
              break;
            }
            case 'layout': {
              const nextLayout = btn.dataset.layout;
              const isMobile = host.innerWidth <= 720;
              const nextPeek = nextLayout === 'split'
                ? (isMobile ? null : (s.peekFile || s.ctx.currentChat || store.getVisibleItems()[0]?.fileName || null))
                : s.peekFile;
              store.update({
                layout: nextLayout,
                peekFile: nextPeek,
                peekIsBackup: false,
              }, 'layout');
              if (nextLayout === 'split' && !isMobile && nextPeek && !store.state.peekData) {
                void openPeek(nextPeek);
              }
              break;
            }
            case 'timeline': {
              const bucket = btn.dataset.bucket || null;
              store.update({ timelineBucket: (!bucket || s.timelineBucket === bucket) ? null : bucket, insTab: 'feed' }, 'timeline');
              break;
            }
            // Ins-Lux Story & Sub-mode Actions
            case 'ins-toggle-sub':
              store.update({ insSubMode: s.insSubMode === 'ins' ? 'lux' : 'ins' }, 'ins-sub');
              break;
            case 'ins-story-stats':
              store.update({ insTab: s.insTab === 'stats' ? 'feed' : 'stats' }, 'ins-tab');
              break;
            case 'ins-story-filter':
              store.update({ insTab: 'feed', filter: btn.dataset.filter, timelineBucket: null }, 'filter');
              break;
            case 'ins-story-bucket': {
              const bucket = btn.dataset.bucket;
              const same = s.insTab === 'feed' && s.timelineBucket === bucket;
              store.update({ insTab: 'feed', filter: 'all', timelineBucket: same ? null : bucket }, 'timeline');
              break;
            }
            // Mobile Bottom Action Sheet
            case 'open-sheet':
              sheetConfirmDelete = false;
              store.update({ actionSheetFile: file }, 'sheet');
              break;
            case 'close-sheet':
              sheetConfirmDelete = false;
              store.update({ actionSheetFile: null }, 'sheet');
              break;
            case 'sheet-peek':
              store.update({ actionSheetFile: null }, 'sheet');
              void openPeek(file);
              break;
            case 'sheet-pin':
              store.togglePin(file);
              renderActionSheet();
              break;
            case 'sheet-rename':
              store.update({ actionSheetFile: null, editingFile: file }, 'rename-start');
              break;
            case 'sheet-export-jsonl':
              store.update({ actionSheetFile: null }, 'sheet');
              try { await bridge.exportChat(s.ctx, file, 'jsonl'); toast('success', `已导出 ${file}.jsonl`); }
              catch (err) { toast('error', err.message); }
              break;
            case 'sheet-export-txt':
              store.update({ actionSheetFile: null }, 'sheet');
              try { await bridge.exportChat(s.ctx, file, 'txt'); toast('success', `已导出 ${file}.txt`); }
              catch (err) { toast('error', err.message); }
              break;
            case 'sheet-delete-arm': {
              const ok = await dialogs.confirm({
                title: '删除聊天记录',
                message: `确定永久删除「${file}」吗？此操作不可撤销。`,
                warn: isCurrentChatOf(s, file) ? '这是你当前正在进行的对话。删除后酒馆会切走当前聊天，未发送的内容会丢失。' : '',
                confirmLabel: '确认删除',
                danger: true,
              });
              if (ok) void executeDelete(file);
              break;
            }
            case 'sheet-delete-confirm':
              void executeDelete(file);
              break;
            // Standard Card Actions
            case 'peek':
              void openPeek(file);
              break;
            case 'close-peek': {
              const isMobile = host.innerWidth <= 720;
              store.update({
                peekFile: null,
                peekData: null,
                peekIsBackup: false,
                layout: (!isMobile && s.layout === 'split') ? 'list' : s.layout,
              }, 'peek');
              break;
            }
            case 'open-peeked':
              if (isAway(s)) {
                void jumpToViewed(file);
                break;
              }
              // Already sitting in this chat — close the panel instead of reloading it
              if (isCurrentChatOf(s, file)) {
                close();
                break;
              }
              if (s.confirmBeforeSwitch && file !== s.sessionCtx?.currentChat) {
                const ok = await dialogs.confirm({
                  title: '切换聊天记录',
                  message: `确定跳转到「${file}」吗？`,
                  confirmLabel: '确认跳转',
                });
                if (!ok) break;
              }
              close();
              await switchChatWithCard(file);
              break;
            case 'pin':
              store.togglePin(file);
              break;
            case 'rename':
              pendingDeleteFile = null;
              store.update({ editingFile: file }, 'rename-start');
              break;
            case 'rename-save': {
              const input = rootEl.querySelector('.lm-inline-input');
              if (input) void commitInlineRename(input.dataset.inlineRename, input.value);
              break;
            }
            case 'rename-cancel':
              store.update({ editingFile: null }, 'rename-cancel');
              break;
            case 'export-jsonl':
              try { await bridge.exportChat(s.ctx, file, 'jsonl'); toast('success', `已导出 ${file}.jsonl`); }
              catch (err) { toast('error', err.message); }
              break;
            case 'export-txt':
              try { await bridge.exportChat(s.ctx, file, 'txt'); toast('success', `已导出 ${file}.txt`); }
              catch (err) { toast('error', err.message); }
              break;
            case 'delete': {
              const ok = await dialogs.confirm({
                title: '删除聊天记录',
                message: `确定永久删除「${file}」吗？此操作不可撤销。`,
                confirmLabel: '确认删除',
                danger: true,
              });
              if (ok) void executeDelete(file);
              break;
            }
            case 'delete-cancel':
              pendingDeleteFile = null;
              renderFeed();
              break;
            case 'delete-confirm':
              void executeDelete(file);
              break;
            case 'batch-select-all': {
              // Include the active chat: excluding it silently made "全选 + 删除" leave one chat behind
              const selectable = store.getVisibleItems();
              const allSelected = selectable.length > 0 && selectable.every((it) => s.selectedFiles.has(it.fileName));
              const nextSet = allSelected ? new Set() : new Set(selectable.map((it) => it.fileName));
              store.update({ selectedFiles: nextSet }, 'select');
              break;
            }
            case 'batch-export':
              void executeBatchExport();
              break;
            case 'batch-delete':
              void executeBatchDelete();
              break;
            case 'select-theme':
              themeEngine.setTheme(btn.dataset.theme);
              store.update({ insTab: 'feed' }, 'theme');
              break;
            case 'studio-cat':
              studio.setCategory(btn.dataset.cat || 'all');
              studio.render();
              break;
            case 'set-cover-file':
              coverTargetFile = file;
              coverInputEl?.click();
              break;
            case 'set-cover-url': {
              const existing = LM.covers.get(s.ctx.key, file);
              const url = await dialogs.prompt({
                title: '设置封面图片链接',
                message: '输入远程图片 URL，留空并确定则恢复默认角色头像。',
                placeholder: 'https://...',
                defaultValue: existing.startsWith('http') ? existing : '',
                confirmLabel: '保存封面',
              });
              if (url === null) break;
              try {
                await LM.covers.setFromUrl(s.ctx.key, file, url);
                toast('success', url.trim() ? '已更新专属封面' : '已恢复默认封面');
                renderFeed();
                renderActionSheet();
              } catch (err) {
                toast('error', `设置封面失败：${err.message}`);
              }
              break;
            }
            case 'reset-cover':
              await LM.covers.remove(s.ctx.key, file);
              toast('success', '已恢复默认角色封面');
              renderFeed();
              renderActionSheet();
              break;
            case 'patch-toggle':
              await themeEngine.togglePatch(btn.dataset.patchId);
              studio.render();
              break;
            case 'patch-remove':
              themeEngine.removePatch(btn.dataset.patchId);
              studio.render();
              break;
          }
          return;
        }

        const card = e.target.closest('[data-lm-part="card"]');
        if (card && rootEl.contains(card)) {
          if (e.target.closest('.lm-inline-input')) return;
          const fileName = card.dataset.file;
          const s = store.state;
          if (s.editingFile === fileName) return;

          // Previewing another character: a tap only peeks, it never hijacks the live session
          if (isAway(s)) {
            void openPeek(fileName);
            return;
          }

          if (s.batchMode) {
            const nextSet = new Set(s.selectedFiles);
            if (nextSet.has(fileName)) nextSet.delete(fileName);
            else nextSet.add(fileName);
            store.update({ selectedFiles: nextSet }, 'select');
            return;
          }

          if (s.layout === 'split') {
            if (s.peekFile !== fileName) {
              void openPeek(fileName);
              return;
            }
            // In split/preview mode on mobile, tapping a card always opens preview (load via ↗ inside preview)
            if (host.innerWidth <= 720) {
              void openPeek(fileName);
              return;
            }
          }

          // Tapping the chat you are already in must never reload it:
          // a reload would reset the reading position and the composer.
          if (isCurrentChatOf(s, fileName)) {
            const ok = await dialogs.confirm({
              title: '已在此对话',
              message: `你正在「${fileName}」里，不需要重新加载。要关闭聊天记录管理界面吗？`,
              confirmLabel: '关闭界面',
              cancelLabel: '留在面板',
            });
            if (ok) close();
            return;
          }

          if (s.confirmBeforeSwitch && fileName !== s.ctx.currentChat) {
            const ok = await dialogs.confirm({
              title: '切换聊天记录',
              message: `确定跳转到「${fileName}」吗？`,
              confirmLabel: '确认跳转',
            });
            if (!ok) return;
          }

          close();
          await switchChatWithCard(fileName);
        }
      }, { signal });

      rootEl.addEventListener('dblclick', (e) => {
        const title = e.target.closest('.lm-card-title');
        if (!title) return;
        const card = title.closest('[data-lm-part="card"]');
        if (!card || store.state.batchMode) return;
        e.stopPropagation();
        store.update({ editingFile: card.dataset.file }, 'rename-start');
      }, { signal });

      rootEl.addEventListener('input', (e) => {
        if (e.target.classList.contains('lm-search-input')) {
          // Buffer until the user stops typing, then filter/search once
          applySearchQuery(e.target.value);
        } else if (e.target.classList.contains('lm-backup-search')) {
          store.update({ backupsQuery: e.target.value }, 'backups');
        } else if (e.target.classList.contains('lm-picker-input')) {
          store.update({ pickerQuery: e.target.value }, 'picker');
        } else if (e.target.classList.contains('lm-hide-tags')) {
          applyHiddenTagsDebounced(e.target.value);
        }
      }, { signal });

      rootEl.addEventListener('submit', async (e) => {
        const form = e.target.closest('[data-form="add-patch"]');
        if (!form) return;
        e.preventDefault();
        const fd = new host.FormData(form);
        const source = String(fd.get('source') || 'url');
        const url = String(fd.get('url') || '').trim();
        const content = String(fd.get('content') || '').trim();
        if (source === 'url' && !url) { toast('warning', '请填写远程补丁 URL'); return; }
        if (source === 'inline' && !content) { toast('warning', '请填写补丁代码'); return; }
        await themeEngine.addPatch({
          name: String(fd.get('name') || ''),
          type: String(fd.get('type') || 'css'),
          source,
          url,
          content,
        });
        toast('success', '补丁已添加并实时生效');
        studio.render();
      }, { signal });

      rootEl.addEventListener('keydown', (e) => {
        if (e.target.classList.contains('lm-inline-input')) {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            void commitInlineRename(e.target.dataset.inlineRename, e.target.value);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            store.update({ editingFile: null }, 'rename-cancel');
          }
        }
      }, { signal });

      fileInputEl.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files?.length) void handleImportFiles(files);
        fileInputEl.value = '';
      }, { signal });

      coverInputEl.addEventListener('change', async (e) => {
        const imgFile = e.target.files?.[0];
        coverInputEl.value = '';
        if (!imgFile || !coverTargetFile) return;
        const target = coverTargetFile;
        coverTargetFile = null;
        try {
          await LM.covers.setFromFile(store.state.ctx.key, target, imgFile);
          toast('success', '已设置专属封面（原画本地存储）');
          renderFeed();
          renderActionSheet();
        } catch (err) {
          console.error('[LogManager:cover]', err);
          toast('error', `设置封面失败：${err.message}`);
        }
      }, { signal });

      rootEl.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragDepth++;
        rootEl.classList.add('is-dragging');
      }, { signal });
      rootEl.addEventListener('dragover', (e) => { e.preventDefault(); }, { signal });
      rootEl.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) rootEl.classList.remove('is-dragging');
      }, { signal });
      rootEl.addEventListener('drop', (e) => {
        e.preventDefault();
        dragDepth = 0;
        rootEl.classList.remove('is-dragging');
        const files = e.dataTransfer?.files;
        if (files?.length) void handleImportFiles(files);
      }, { signal });

      if (darkMedia && typeof darkMedia.addEventListener === 'function') {
        darkMedia.addEventListener('change', () => {
          if (store.state.colorMode === 'auto') syncColorModeAttr();
        }, { signal });
      }

      doc.addEventListener('keydown', (e) => {
        const s = store.state;
        if (!s.open) return;
        trapFocus(e);

        const inInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
        if (e.key === 'Escape') {
          e.preventDefault();
          if (dialogs.isOpen()) { dialogs.close(false); return; }
          if (s.pickerOpen) { store.update({ pickerOpen: false, pickerQuery: '', pickerFavOnly: false }, 'picker'); return; }
          if (s.editingFile) { store.update({ editingFile: null }, 'rename-cancel'); return; }
          if (s.actionSheetFile) { sheetConfirmDelete = false; store.update({ actionSheetFile: null }, 'sheet'); return; }
          if (pendingDeleteFile) { pendingDeleteFile = null; renderFeed(); return; }
          if (s.peekFile && s.layout !== 'split') { store.update({ peekFile: null, peekData: null, peekIsBackup: false }, 'peek'); return; }
          if (s.backupsOpen) { store.update({ backupsOpen: false }, 'backups'); return; }
          if (s.studioOpen) { store.update({ studioOpen: false }, 'studio'); return; }
          if (s.batchMode) { store.update({ batchMode: false, selectedFiles: new Set() }, 'batch'); return; }
          close();
          return;
        }

        if (inInput) return;

        if (e.key === '/') {
          e.preventDefault();
          rootEl.querySelector('.lm-search-input')?.focus();
          return;
        }

        const visible = store.getVisibleItems();
        if (!visible.length) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          moveCardFocus(Math.min(visible.length - 1, s.focusedIndex + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          moveCardFocus(Math.max(0, s.focusedIndex - 1));
        } else if ((e.key === 'Enter' || e.key === ' ') && s.focusedIndex >= 0 && visible[s.focusedIndex]) {
          e.preventDefault();
          const targetFile = visible[s.focusedIndex].fileName;
          if (isCurrentChatOf(s, targetFile)) {
            void dialogs.confirm({
              title: '已在此对话',
              message: `你正在「${targetFile}」里，不需要重新加载。要关闭聊天记录管理界面吗？`,
              confirmLabel: '关闭界面',
              cancelLabel: '留在面板',
            }).then((ok) => { if (ok) close(); });
            return;
          }
          if (s.confirmBeforeSwitch && targetFile !== s.ctx.currentChat) {
            void dialogs.confirm({
              title: '切换聊天记录',
              message: `确定跳转到「${targetFile}」吗？`,
              confirmLabel: '确认跳转',
            }).then((ok) => {
              if (!ok) return;
              close();
              void switchChatWithCard(targetFile);
            });
            return;
          }
          close();
          void switchChatWithCard(targetFile);
        }
      }, { signal });
    }

    async function open() {
      const sessionCtx = bridge.getActiveContext();

      ensureRoot();
      pendingDeleteFile = null;
      pendingBackupDelete = null;
      sheetConfirmDelete = false;

      // Tavern home screen (no character/group selected): go straight to the character switcher
      if (!sessionCtx.valid) {
        store.update({
          open: true,
          sessionCtx: { valid: false },
          ctx: { valid: false },
          entities: bridge.sortEntitiesLikeSt(bridge.listEntities()),
          pickerOpen: true,
          pickerQuery: '',
          pickerFavOnly: false,
          items: [],
          query: '',
          deepResults: null,
          timelineBucket: null,
          editingFile: null,
          actionSheetFile: null,
          backupsOpen: false,
          batchMode: false,
          selectedFiles: new Set(),
          focusedIndex: -1,
        }, 'open');
        showPanel();
        return;
      }

      const entities = bridge.listEntities();

      // What should the panel display on open: the remembered browse target, or the live session?
      let viewCtx = sessionCtx;
      if (store.state.rememberBrowsed) {
        const mem = LM.env.storage.get(LAST_VIEW_KEY, null);
        if (mem && mem.sessionKey === sessionCtx.key && mem.entityKey && mem.entityKey !== sessionCtx.key) {
          const entity = entities.find((e) => e.key === mem.entityKey);
          if (entity) viewCtx = bridge.contextForEntity(entity);
        }
      }

      // Paint the right thing on the very first frame instead of inheriting the previous
      // entity's rows: the cached list when we have one, otherwise the shimmer skeleton.
      // (Leaving `items` untouched is what showed a bare "暂无聊天记录" until the fetch
      // landed, then the whole list at once.)
      const cachedItems = store.getCached(viewCtx.key)?.items || [];

      store.update({
        open: true,
        sessionCtx,
        ctx: viewCtx,
        entities,
        items: cachedItems,
        loading: !cachedItems.length,
        pickerOpen: false,
        pickerQuery: '',
        switching: null,
        query: '',
        deepResults: null,
        timelineBucket: null,
        editingFile: null,
        actionSheetFile: null,
        backupsOpen: false,
        batchMode: false,
        selectedFiles: new Set(),
        focusedIndex: -1,
      }, 'open');

      showPanel();

      // Covers come out of IndexedDB after the first paint. Patching the images in place
      // keeps the cards (and the avatars already loading inside them) alive; a full
      // re-render restarted every picture, so the whole list popped in at once.
      void LM.covers.preloadForEntity(viewCtx.key).then(() => {
        if (store.state.open) patchCoverImages(viewCtx.key);
      });
      void refreshChats({ force: false, ctx: viewCtx });
    }

    function close() {
      if (!store.state.open) return;
      const s = store.state;

      // Persist (or clear) the browsed entity for the next open
      if (s.rememberBrowsed) {
        if (s.ctx?.valid && s.sessionCtx?.valid && s.ctx.key !== s.sessionCtx.key) {
          LM.env.storage.set(LAST_VIEW_KEY, { entityKey: s.ctx.key, sessionKey: s.sessionCtx.key });
        } else {
          LM.env.storage.remove(LAST_VIEW_KEY);
        }
      }

      fetchAbort?.abort();
      deepAbort?.abort();
      backupsAbort?.abort();
      applySearchQuery.cancel();
      triggerDeepSearch.cancel();
      if (indexReadyTimer) {
        host.clearTimeout(indexReadyTimer);
        indexReadyTimer = 0;
      }
      indexStatus = { state: 'idle' };
      pendingDeleteFile = null;
      pendingBackupDelete = null;
      sheetConfirmDelete = false;
      rootEl?.classList.remove('is-open');
      store.update({
        open: false,
        editingFile: null,
        actionSheetFile: null,
        backupsOpen: false,
        studioOpen: false,
        pickerOpen: false,
        pickerQuery: '',
        switching: null,
        batchMode: false,
        selectedFiles: new Set(),
        peekFile: null,
        peekData: null,
        peekLoading: false,
        peekIsBackup: false,
      }, 'close');
      restoreFocus();
    }

    const unsubStore = store.subscribe((_, reason) => {
      // 外部脚本触发的切档：面板是关着的，renderAll 会在 `!rootEl` 处直接 return，
      // 所以独立卡片必须在这里单独渲染，不能只靠面板的 renderAll。
      if (standaloneSwitch && reason === 'switching') {
        renderSwitchOverlay();
        return;
      }
      if (store.state.open || reason === 'open') {
        renderAll(reason);
      }
    });

    function destroy() {
      unsubStore();
      feedObserver?.disconnect();
      feedObserver = null;
      feedLimit = FEED_PAGE;
      feedSig = '';
      fetchAbort?.abort();
      deepAbort?.abort();
      backupsAbort?.abort();
      uiAbort?.abort();
      triggerDeepSearch.cancel();
      rootEl?.remove();
      rootEl = null;
      standaloneRoot?.remove();
      standaloneRoot = null;
      fileInputEl = null;
    }

    return {
      open,
      close,
      refreshChats,
      jumpToChatFile,
      switchDebug,
      destroy,
    };
  })();

  // === MODULE: ui/entry-hook.js ===
  // Entry-point hook: transparently overrides native #option_select_chat (zero new buttons)
  LM.entryHook = (() => {
    const { host, doc } = LM.env;
    const { renderer, store, bridge } = LM;
    let abortCtrl = null;
    let stEventCleanups = [];

    function mount() {
      unmount();
      abortCtrl = new host.AbortController();
      const { signal } = abortCtrl;

      // Capture-phase click interception on native "Manage chat files" (#option_select_chat)
      doc.addEventListener('click', (e) => {
        const trigger = e.target?.closest?.('#option_select_chat');
        if (!trigger) return;

        // Stop SillyTavern's blocking displayPastChats() & native popup
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        // Close the bottom-left #options popup menu cleanly
        const optionsMenu = doc.getElementById('options');
        if (optionsMenu) {
          if (host.jQuery) host.jQuery(optionsMenu).hide();
          else optionsMenu.style.display = 'none';
        }

        void renderer.open().catch((err) => {
          console.error('[ST LogManager] Failed to open:', err);
          LM.env.toast('error', `打开聊天记录管理失败：${err?.message || err}`);
        });
      }, { capture: true, signal });

      // Listen to ST chat lifecycle events to keep SWR cache & peek cache fresh
      try {
        const ctx = bridge.getContext();
        const es = ctx?.eventSource;
        const et = ctx?.eventTypes;
        if (es?.on && es?.removeListener && et) {
          const invalidate = () => {
            bridge.clearPeekCache();
            if (store.state.open) {
              void renderer.refreshChats({ force: true });
            }
          };
          for (const key of ['CHAT_CHANGED', 'CHAT_DELETED']) {
            const ev = et[key];
            if (ev) {
              es.on(ev, invalidate);
              stEventCleanups.push(() => es.removeListener(ev, invalidate));
            }
          }
        }
      } catch {}
    }

    function unmount() {
      abortCtrl?.abort();
      abortCtrl = null;
      for (const fn of stEventCleanups) {
        try { fn(); } catch {}
      }
      stEventCleanups = [];
    }

    return { mount, unmount };
  })();

  // === MODULE: index.js ===
  // Main entry point: clean previous instance, mount themes/patches/hook, expose public API
  (() => {
    const { host, frame, RUNTIME_KEY, frameIsAlive } = LM.env;

    // Tear down any previously running instance (essential for real-time hot-reload!)
    if (typeof host[RUNTIME_KEY] === 'function') {
      try { host[RUNTIME_KEY](); } catch (err) { console.warn('[LogManager] Previous cleanup error:', err); }
    }

    LM.themeEngine.initBase();
    LM.themeEngine.registerTheme(LM.themes.veilAtelier);
    LM.themeEngine.registerTheme(LM.themes.insLux);
    LM.themeEngine.registerTheme(LM.themes.xTimeline);
    LM.themeEngine.registerTheme(LM.themes.phHub);
    LM.themeEngine.registerTheme(LM.themes.paperJournal);
    LM.themeEngine.registerTheme(LM.themes.picaComic);
    LM.themeEngine.registerTheme(LM.themes.natureJournal);
    LM.themeEngine.registerTheme(LM.themes.ao3Archive);
    LM.themeEngine.registerTheme(LM.themes.jjwxc);
    LM.themeEngine.applyActiveTheme();
    LM.entryHook.mount();

    // Answer other scripts' chat operations ourselves instead of letting the tavern do it
    LM.guard.sync();

    let stopped = false;
    function cleanup() {
      if (stopped) return;
      stopped = true;
      LM.guard.destroy();
      LM.entryHook.unmount();
      LM.renderer.destroy();
      LM.covers.destroy();
      LM.themeEngine.destroy();
      // The peek worker lives in the page, not in the panel: release it on hot-reload so
      // repeated reloads never leave orphaned workers holding chat payloads in memory.
      try { LM.bridge.disposePeekWorker(); } catch {}
      if (host[RUNTIME_KEY] === cleanup) delete host[RUNTIME_KEY];
      if (host.STLogManager?._cleanup === cleanup) delete host.STLogManager;
    }

    host[RUNTIME_KEY] = cleanup;

    /**
     * 按聊天文件名切档。给相册、目录这类需要「跳到某个档」的脚本用。
     * 复用面板自己的 listEntities + switchToEntity：它会先把 char.chat 指到目标再选角色，
     * 一次加载就到位，不像酒馆原生那样先开默认档再丢弃。
     */
    async function openChatByFile(chatId, opts = {}) {
      const file = LM.bridge.normalizeChatId(chatId);
      if (!file) return false;
      const ctx = LM.bridge.getContext();
      if (ctx && LM.bridge.normalizeChatId(ctx.chatId) === file) return true;

      const avatar = String(opts.avatar || '').trim();
      const entities = LM.bridge.listEntities();
      const entity =
        (avatar && entities.find((item) => item.avatarId === avatar)) ||
        entities.find((item) => item.kind === 'char' && LM.bridge.normalizeChatId(item.lastChat) === file) ||
        entities.find((item) => item.kind === 'group' && LM.bridge.normalizeChatId(item.lastChat) === file);
      if (!entity) return false;

      await LM.bridge.switchToEntity(entity, { chatFile: file });
      return true;
    }

    // Public runtime API for external themes, patches, and debugging
    host.STLogManager = {
      apiVersion: 1,
      version: `${LM.VERSION}+${LM.BUILD_HASH}`,
      open: () => LM.renderer.open(),
      close: () => LM.renderer.close(),
      /** 切到指定聊天档；chatId 就是聊天文件名（带不带 .jsonl 都行）。 */
      openChat: (chatId, opts) => openChatByFile(chatId, opts),
      /**
       * 完整跳转：和面板里点卡片走同一条流程（遮罩动画 + 20s 看门狗 + 落地校验）。
       * 外部脚本只发这一个请求就行，不要自己再调 ST 的接口。
       */
      jumpToChat: (chatId, opts) => LM.renderer.jumpToChatFile?.(chatId, opts),
      /** 只读诊断：相册的「复制诊断信息」会带上它。 */
      debugSwitch: () => LM.renderer.switchDebug?.() ?? null,
      /** 当前聊天档文件名；没开聊天返回空串。 */
      currentChat: () => LM.bridge.normalizeChatId(LM.bridge.getContext()?.chatId),
      isOpen: () => Boolean(host.document?.getElementById('st-lm-root')),
      registerTheme: (def) => LM.themeEngine.registerTheme(def),
      setTheme: (id) => LM.themeEngine.setTheme(id),
      listThemes: () => LM.themeEngine.listThemes(),
      addPatch: (patch) => LM.themeEngine.addPatch(patch),
      listPatches: () => LM.themeEngine.listPatches(),
      checkVersion: () => LM.hotReload.checkVersion(),
      hotReload: (opts) => LM.hotReload.reloadNow(opts),
      _cleanup: cleanup,
    };

    // Apply persisted user patches asynchronously (non-blocking)
    void LM.themeEngine.applyAllPatches();

    // Auto-cleanup if Tavern Helper iframe is unloaded or reloaded
    if (frame) {
      window.addEventListener('unload', cleanup, { once: true });
      frame.addEventListener('load', () => {
        if (!frameIsAlive()) cleanup();
      }, { once: true });
    }

    console.log(`[ST LogManager] Ready v${LM.VERSION}+${LM.BUILD_HASH}`);
  })();
})(typeof window !== 'undefined' ? window : globalThis);
