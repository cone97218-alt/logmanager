/*!
 * ST LogManager v1.0.0+e1ab7ff3ea
 * Built: 2026-12-06T13:55:06.877Z
 * Repo: https://github.com/cone97218-alt/logmanager
 */
(function (globalScope) {
  'use strict';

  const LM = {
    VERSION: "1.0.0",
    BUILD_HASH: "e1ab7ff3ea",
    BUILD_TIME: "2026-12-06T13:55:06.877Z",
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

    function parseTimestamp(raw) {
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        return raw > 1e12 ? raw : raw * 1000;
      }
      if (!raw) return 0;
      const str = String(raw).trim();
      // Try SillyTavern's timestampToMoment if available
      try {
        const ctx = host.SillyTavern?.getContext?.();
        if (typeof ctx?.timestampToMoment === 'function') {
          const m = ctx.timestampToMoment(str);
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

    function toast(type, msg, title = 'LogManager') {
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

  // === MODULE: ui/icons.js ===
  // Curated Font Awesome 6 Free icon registry — ZERO native emojis anywhere
  LM.icons = (() => {
    const MAP = {
      // Primary toolbar actions
      newChat: 'fa-solid fa-feather-pointed',
      import: 'fa-solid fa-file-arrow-up',
      backups: 'fa-solid fa-clock-rotate-left',
      batch: 'fa-solid fa-list-check',
      themes: 'fa-solid fa-swatchbook',
      patches: 'fa-solid fa-puzzle-piece',
      refresh: 'fa-solid fa-arrows-rotate',
      hotReload: 'fa-solid fa-bolt',
      close: 'fa-solid fa-xmark',

      // Search & filter
      search: 'fa-solid fa-magnifying-glass',
      deepSearch: 'fa-solid fa-book-open-reader',
      clear: 'fa-solid fa-circle-xmark',
      filterAll: 'fa-solid fa-layer-group',
      filterPinned: 'fa-solid fa-thumbtack',
      filterLong: 'fa-solid fa-scroll',

      // Sort modes
      sortRecent: 'fa-solid fa-arrow-down-wide-short',
      sortMessages: 'fa-solid fa-arrow-down-9-1',
      sortSize: 'fa-solid fa-database',
      sortName: 'fa-solid fa-arrow-down-a-z',

      // Layout modes
      viewList: 'fa-solid fa-bars-staggered',
      viewGrid: 'fa-solid fa-table-cells-large',
      viewSplit: 'fa-solid fa-table-columns',

      // Card metadata
      messages: 'fa-regular fa-comment-dots',
      fileSize: 'fa-regular fa-hard-drive',
      calendar: 'fa-regular fa-calendar',
      activeDot: 'fa-solid fa-circle-dot',
      group: 'fa-solid fa-users',
      character: 'fa-solid fa-compass',

      // Card hover actions
      peek: 'fa-regular fa-eye',
      pin: 'fa-solid fa-thumbtack',
      rename: 'fa-solid fa-pen-nib',
      exportJsonl: 'fa-solid fa-file-code',
      exportTxt: 'fa-regular fa-file-lines',
      delete: 'fa-regular fa-trash-can',
      openArrow: 'fa-solid fa-arrow-up-right-from-square',
      chevronRight: 'fa-solid fa-chevron-right',

      // Confirm / inline edit / batch
      check: 'fa-solid fa-check',
      selectAll: 'fa-solid fa-check-double',
      uploadCloud: 'fa-solid fa-cloud-arrow-up',
      plus: 'fa-solid fa-plus',
      code: 'fa-solid fa-code',
      link: 'fa-solid fa-link',
      sparkles: 'fa-solid fa-wand-magic-sparkles',
      empty: 'fa-regular fa-folder-open',
    };

    function render(name, extraClass = '') {
      const cls = MAP[name] || 'fa-solid fa-circle';
      const full = extraClass ? `${cls} ${extraClass}` : cls;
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

    async function ensureCharacterSelected() {
      const current = getActiveContext();
      if (current.valid) return current;
      const [app] = await getModules();
      if (typeof app?.openPermanentAssistantCard === 'function') {
        await app.openPermanentAssistantCard();
        return getActiveContext();
      }
      return { valid: false };
    }

    function normalizeChatRow(raw) {
      const fileName = String(raw?.file_name || raw?.file_id || '').replace(/\.jsonl$/i, '').trim();
      const lastMesRaw = raw?.last_mes ?? '';
      const timestamp = parseTimestamp(lastMesRaw);
      const fileSizeStr = String(raw?.file_size || '').trim();
      const fileSizeBytes = parseFileSizeBytes(fileSizeStr);
      const messageCount = Number(raw?.message_count ?? raw?.chat_items ?? 0) || 0;
      const preview = String(raw?.preview_message ?? raw?.mes ?? '').trim();

      return {
        fileName,
        fileSizeStr: fileSizeStr || LM.env.formatBytes(fileSizeBytes),
        fileSizeBytes,
        messageCount,
        lastMesRaw,
        timestamp,
        preview,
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

    async function openChat(activeCtx, fileName) {
      if (!activeCtx?.valid || !fileName) return;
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

    async function deleteChat(activeCtx, fileName) {
      if (!activeCtx?.valid) throw new Error('No active context');
      const [app, groupChats] = await getModules();

      if (activeCtx.isGroup) {
        if (typeof groupChats?.deleteGroupChatByName === 'function') {
          await groupChats.deleteGroupChatByName(activeCtx.groupId, fileName);
        } else {
          const headers = await getRequestHeaders();
          const res = await host.fetch('/api/chats/group/delete', {
            method: 'POST',
            headers,
            body: JSON.stringify({ id: fileName }),
          });
          if (!res.ok) throw new Error(`Group delete failed (${res.status})`);
        }
      } else {
        if (typeof app?.deleteCharacterChatByName === 'function') {
          await app.deleteCharacterChatByName(String(activeCtx.characterId), fileName);
        } else {
          const headers = await getRequestHeaders();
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
      }

      peekCache.delete(`${activeCtx.key}::${fileName}`);
      return true;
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
        }

        const res = await host.fetch(endpoint, {
          method: 'POST',
          headers: uploadHeaders,
          body: fd,
        });
        if (!res.ok) throw new Error(`Import failed for ${file.name}`);
        const data = await res.json();
        if (Array.isArray(data?.fileNames)) {
          imported.push(...data.fileNames);
        } else if (data?.res) {
          imported.push(String(data.res).replace(/\.jsonl$/i, ''));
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

    async function openBackups() {
      const [, , backups] = await getModules();
      if (typeof backups?.displayChatBackups === 'function') {
        await backups.displayChatBackups();
        return true;
      }
      if (typeof backups?.addChatBackupsBrowser === 'function') {
        backups.addChatBackupsBrowser();
        const btn = doc.querySelector('#select_chat_popup [data-action="backups"], #select_chat_popup .chat_backups_button, #chat_backups_button');
        if (btn) {
          btn.click();
          return true;
        }
      }
      return false;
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
      const url = activeCtx.isGroup ? '/api/chats/group/get' : '/api/chats/get';
      const body = activeCtx.isGroup
        ? { id: fileName }
        : { ch_name: activeCtx.name, file_name: fileName, avatar_url: activeCtx.avatarId };

      const res = await host.fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Peek failed (${res.status})`);
      const raw = await res.json();
      const rows = Array.isArray(raw) ? raw : [];
      // Filter out header metadata row if present (first row with chat_metadata / user_name and no mes)
      const messages = rows.filter((m) => m && typeof m.mes === 'string');
      const tail = messages.slice(-limit).map((m) => ({
        name: m.name || (m.is_user ? 'You' : activeCtx.name),
        isUser: Boolean(m.is_user),
        sendDate: m.send_date || '',
        mes: m.mes.trim(),
      }));
      const result = {
        total: messages.length,
        messages: tail,
      };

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
      ensureCharacterSelected,
      fetchChats,
      openChat,
      renameChat,
      deleteChat,
      exportChat,
      importChats,
      createNewChat,
      openBackups,
      peekChatMessages,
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

    // User UI preferences
    const savedPrefs = storage.get(PREFS_STORAGE_KEY, {}) || {};
    const state = {
      open: false,
      ctx: { valid: false },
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
      peekLoading: false,
      studioOpen: false,     // Theme & Patch Studio drawer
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
          items: v.items.slice(0, 200).map((it) => ({
            ...it,
            preview: it.preview.length > 220 ? it.preview.slice(0, 220) + '…' : it.preview,
          })),
        };
      }
      storage.set(CACHE_STORAGE_KEY, obj);
    }

    function getCached(entityKey) {
      return memCache.get(entityKey) || null;
    }

    function setCached(entityKey, items) {
      if (!entityKey) return;
      memCache.set(entityKey, { updatedAt: Date.now(), items });
      persistCache();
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
      }
    }

    function getStats() {
      const items = state.items;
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
      return {
        totalChats: items.length,
        totalMessages,
        totalBytes,
        pinnedCount,
        longCount,
      };
    }

    /**
     * Groups chat files into up to 12 chronological timeline buckets for the Hero Pulse chart.
     */
    function getTimelineBuckets() {
      const items = state.items;
      if (!items.length) return [];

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
      return buckets.map((b) => ({
        ...b,
        ratio: b.count / maxCount,
      }));
    }

    function getVisibleItems() {
      const source = (state.deepSearch && state.query.trim() && Array.isArray(state.deepResults))
        ? state.deepResults
        : state.items;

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

      return list;
    }

    function update(patch, reason = 'update') {
      Object.assign(state, patch);
      if ('sort' in patch || 'layout' in patch) persistPrefs();
      emit(reason);
    }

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

  // === MODULE: core/hot-reload.js ===
  // Remote update check & real-time hot-reload engine (no page refresh required)
  LM.hotReload = (() => {
    const { host, storage, toast } = LM.env;
    const BUNDLE_CACHE_KEY = 'remote-bundle-cache';
    const BUNDLE_META_KEY = 'remote-bundle-meta';

    function getRemoteUrls() {
      const customBase = storage.get('custom-remote-base', null);
      const repo = LM.REPO;
      const branch = LM.BRANCH;
      const bases = customBase
        ? [customBase.replace(/\/+$/, '')]
        : [
            `https://raw.githubusercontent.com/${repo}/${branch}`,
            `https://cdn.jsdelivr.net/gh/${repo}@${branch}`,
          ];
      return bases;
    }

    async function fetchFirstOk(paths, signal) {
      let lastError = null;
      const bust = `t=${Date.now()}`;
      for (const url of paths) {
        try {
          const sep = url.includes('?') ? '&' : '?';
          const res = await host.fetch(`${url}${sep}${bust}`, { cache: 'no-store', signal });
          if (res.ok) return res;
          lastError = new Error(`HTTP ${res.status} (${url})`);
        } catch (err) {
          lastError = err;
        }
      }
      throw lastError || new Error('All remote sources failed');
    }

    async function checkVersion() {
      const bases = getRemoteUrls();
      const res = await fetchFirstOk(bases.map((b) => `${b}/dist/version.json`));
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

    async function reloadNow({ silent = false } = {}) {
      const bases = getRemoteUrls();
      const res = await fetchFirstOk(bases.map((b) => `${b}/dist/logmanager.bundle.js`));
      const code = await res.text();
      if (!code || code.length < 200 || !code.includes('ST LogManager')) {
        throw new Error('Invalid remote bundle content');
      }

      // Save to local cache for instant offline boot on next startup
      try {
        host.localStorage?.setItem(`st-lm:${BUNDLE_CACHE_KEY}`, code);
        storage.set(BUNDLE_META_KEY, { updatedAt: Date.now(), size: code.length });
      } catch {}

      const wasOpen = Boolean(LM.store?.state?.open);

      // Tear down current instance cleanly before executing the new bundle
      try {
        host[LM.env.RUNTIME_KEY]?.();
      } catch (err) {
        console.warn('[LogManager] Cleanup before hot-reload warning:', err);
      }

      // Execute new bundle in current window scope
      const runner = new Function(code);
      runner();

      // If modal was open, seamlessly reopen it with the newly loaded version
      if (wasOpen && typeof host.STLogManager?.open === 'function') {
        host.STLogManager.open();
      }

      if (!silent) {
        const nextVer = host.STLogManager?.version || '';
        toast('success', `已热加载至最新版本 ${nextVer}`, 'LogManager');
      }
      return true;
    }

    return {
      getRemoteUrls,
      checkVersion,
      reloadNow,
    };
  })();

  // === MODULE: ui/base-styles.js ===
  // SmartTheme-adaptive base design tokens & structural styles (isolated under #st-lm-root)
  LM.baseStyles = (() => {
    const CSS = `
  #st-lm-root {
    --lm-ink: var(--SmartThemeBodyColor, #18181b);
    --lm-muted: color-mix(in srgb, var(--lm-ink) 56%, transparent);
    --lm-faint: color-mix(in srgb, var(--lm-ink) 36%, transparent);
    --lm-accent: var(--SmartThemeQuoteColor, var(--lm-ink));
    --lm-bg: var(--SmartThemeChatTintColor, rgba(244, 244, 246, 0.94));
    --lm-glass: var(--SmartThemeBlurTintColor, rgba(255, 255, 255, 0.84));
    --lm-card: color-mix(in srgb, var(--lm-glass) 88%, color-mix(in srgb, var(--lm-ink) 2.5%, transparent));
    --lm-card-solid: color-mix(in srgb, var(--lm-bg) 88%, var(--lm-glass));
    --lm-card-hover: color-mix(in srgb, var(--lm-glass) 95%, color-mix(in srgb, var(--lm-ink) 6%, transparent));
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

    position: fixed;
    inset: 0;
    z-index: 30000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: clamp(10px, 2.5vw, 28px);
    box-sizing: border-box;
    font-family: var(--lm-sans);
    color: var(--lm-ink);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.22s var(--lm-ease);
  }

  @supports (color: contrast-color(rgb(from #000 r g b / 1))) {
    #st-lm-root {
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

  #st-lm-root [data-lm-part="backdrop"] {
    position: fixed;
    inset: 0;
    background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 42%, transparent);
    backdrop-filter: blur(14px) saturate(1.1);
    -webkit-backdrop-filter: blur(14px) saturate(1.1);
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
    background: color-mix(in srgb, var(--lm-bg) 88%, var(--lm-glass));
    border: 1px solid var(--lm-line-strong);
    box-shadow:
      0 28px 70px -24px var(--lm-shadow-deep),
      0 8px 24px -12px var(--lm-shadow),
      inset 0 1px 0 color-mix(in srgb, #fff 26%, transparent);
    backdrop-filter: blur(28px) saturate(1.15);
    -webkit-backdrop-filter: blur(28px) saturate(1.15);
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

  /* Reusable Icon Buttons (No text clutter) */
  #st-lm-root .lm-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid transparent;
    background: transparent;
    color: var(--lm-muted);
    font-size: 13px;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.16s var(--lm-ease), color 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
  }

  #st-lm-root .lm-icon-btn:hover {
    color: var(--lm-ink);
    background: var(--lm-pill);
    border-color: var(--lm-line);
    transform: translateY(-1px);
  }

  #st-lm-root .lm-icon-btn:active {
    transform: scale(0.92);
  }

  #st-lm-root .lm-icon-btn.is-active {
    background: var(--lm-solid);
    color: var(--lm-solid-ink);
    border-color: var(--lm-solid);
  }

  #st-lm-root .lm-icon-btn.is-danger:hover {
    background: var(--lm-danger-bg);
    border-color: rgba(239, 68, 68, 0.34);
    color: var(--lm-danger);
  }

  #st-lm-root .lm-icon-btn.is-spinning i {
    animation: lmSpin 0.8s linear infinite;
  }

  #st-lm-root .lm-tool-group {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: var(--lm-radius-pill);
    border: 1px solid var(--lm-line);
    background: color-mix(in srgb, var(--lm-glass) 78%, transparent);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 24%, transparent);
  }

  /* Controls Row: Search + Filters + Sort + Layout */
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
    flex: 1 1 220px;
    min-width: 160px;
    display: flex;
    align-items: center;
    height: 36px;
    padding: 0 6px 0 12px;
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
    font-size: 12.5px;
    padding: 0;
    margin: 0;
    box-shadow: none !important;
  }

  #st-lm-root .lm-search-input::placeholder {
    color: var(--lm-faint);
  }

  #st-lm-root .lm-search-box .lm-icon-btn {
    width: 26px;
    height: 26px;
    font-size: 11.5px;
  }

  #st-lm-root .lm-filter-chips {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    border-radius: var(--lm-radius-pill);
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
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
    opacity: 0.78;
    font-variant-numeric: tabular-nums;
  }

  /* Main Workspace (Feed + Optional Split Preview) */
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
    padding: 12px 18px 20px;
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
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 10px;
  }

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
    contain-intrinsic-size: auto 84px;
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
    gap: 10px;
    min-width: 0;
  }

  #st-lm-root .lm-card-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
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
    height: 26px;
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
    opacity: 0;
    transition: opacity 0.16s ease;
  }

  #st-lm-root [data-lm-part="card"]:hover .lm-card-actions,
  #st-lm-root [data-lm-part="card"]:focus-within .lm-card-actions,
  #st-lm-root [data-lm-part="card"].is-editing .lm-card-actions,
  #st-lm-root [data-lm-part="card"].is-pinned .lm-card-actions {
    opacity: 1;
  }

  @media (hover: none) {
    #st-lm-root .lm-card-actions {
      opacity: 0.92;
    }
  }

  #st-lm-root .lm-card-actions .lm-icon-btn {
    width: 26px;
    height: 26px;
    font-size: 11.5px;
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

  /* Live Message Peek Drawer / Split Pane */
  #st-lm-root [data-lm-part="peek"] {
    width: 360px;
    max-width: 44%;
    flex-shrink: 0;
    border-left: 1px solid var(--lm-line);
    background: color-mix(in srgb, var(--lm-card) 72%, var(--lm-bg));
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: lmSlideInRight 0.22s var(--lm-ease);
  }

  #st-lm-root .lm-peek-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--lm-line);
  }

  #st-lm-root .lm-peek-title {
    font-family: var(--lm-serif);
    font-size: 14px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root .lm-peek-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  #st-lm-root .lm-peek-msg {
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--lm-recessed);
    border: 1px solid var(--lm-line);
    font-size: 12px;
    line-height: 1.55;
  }

  #st-lm-root .lm-peek-msg.is-user {
    background: color-mix(in srgb, var(--lm-ink) 7%, transparent);
  }

  #st-lm-root .lm-peek-msg-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
    font-family: var(--lm-mono);
    font-size: 10px;
    color: var(--lm-faint);
  }

  #st-lm-root .lm-peek-msg-name {
    font-weight: 700;
    color: var(--lm-ink);
  }

  #st-lm-root .lm-peek-msg-text {
    color: var(--lm-muted);
    white-space: pre-wrap;
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 6;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Batch Floating Dock */
  #st-lm-root [data-lm-part="batch-dock"] {
    position: absolute;
    left: 50%;
    bottom: 14px;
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

  /* Theme & Patch Studio Drawer */
  #st-lm-root [data-lm-part="studio"] {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(360px, 92%);
    z-index: 20;
    background: color-mix(in srgb, var(--lm-bg) 94%, var(--lm-glass));
    border-left: 1px solid var(--lm-line-strong);
    backdrop-filter: blur(28px);
    -webkit-backdrop-filter: blur(28px);
    box-shadow: -18px 0 42px -18px var(--lm-shadow-deep);
    display: flex;
    flex-direction: column;
    animation: lmSlideInRight 0.22s var(--lm-ease);
  }

  #st-lm-root .lm-studio-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px;
    border-bottom: 1px solid var(--lm-line);
  }

  #st-lm-root .lm-studio-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13.5px;
    font-weight: 600;
  }

  #st-lm-root .lm-studio-body {
    flex: 1;
    overflow-y: auto;
    padding: 14px 16px;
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

  #st-lm-root .lm-theme-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  #st-lm-root .lm-theme-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 11px 12px;
    border-radius: 14px;
    border: 1px solid var(--lm-line);
    background: var(--lm-card);
    color: var(--lm-ink);
    cursor: pointer;
    text-align: left;
    transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease;
  }

  #st-lm-root .lm-theme-card:hover {
    border-color: var(--lm-line-strong);
    transform: translateY(-1px);
  }

  #st-lm-root .lm-theme-card.is-active {
    border-color: var(--lm-ink);
    background: color-mix(in srgb, var(--lm-ink) 8%, var(--lm-card));
  }

  #st-lm-root .lm-theme-card-name {
    font-size: 12.5px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  #st-lm-root .lm-theme-card-desc {
    font-size: 10.5px;
    color: var(--lm-muted);
    line-height: 1.35;
  }

  #st-lm-root .lm-patch-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  #st-lm-root .lm-patch-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 12px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
    font-size: 12px;
  }

  #st-lm-root .lm-patch-meta {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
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
    padding: 10px;
    border-radius: 14px;
    border: 1px solid var(--lm-line);
    background: var(--lm-recessed);
  }

  #st-lm-root .lm-field,
  #st-lm-root .lm-textarea {
    width: 100%;
    padding: 7px 10px;
    border-radius: 10px;
    border: 1px solid var(--lm-line) !important;
    background: var(--lm-bg) !important;
    color: var(--lm-ink) !important;
    font-family: var(--lm-mono);
    font-size: 11px;
    outline: none !important;
  }

  #st-lm-root .lm-textarea {
    min-height: 70px;
    resize: vertical;
  }

  #st-lm-root .lm-studio-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    border-top: 1px solid var(--lm-line);
    font-family: var(--lm-mono);
    font-size: 10.5px;
    color: var(--lm-faint);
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
    color: var(--lm-muted);
    font-size: 12.5px;
    text-align: center;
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
    background: color-mix(in srgb, var(--lm-bg) 88%, transparent);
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

  /* Inline Delete Confirmation Popover inside Card */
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
    width: 24px;
    height: 24px;
    font-size: 11px;
  }

  #st-lm-root .lm-confirm-pill .lm-confirm-yes {
    background: var(--lm-danger);
    color: #fff;
  }

  @keyframes lmSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes lmShimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  @keyframes lmFadeUp {
    from { opacity: 0; transform: translate(-50%, 10px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }

  @keyframes lmSlideInRight {
    from { opacity: 0; transform: translateX(16px); }
    to { opacity: 1; transform: translateX(0); }
  }

  @media (max-width: 720px) {
    #st-lm-root {
      padding: 0;
    }
    #st-lm-root [data-lm-part="shell"] {
      width: 100%;
      height: 100%;
      border-radius: 0;
      border: none;
    }
    #st-lm-root [data-lm-part="peek"] {
      position: absolute;
      inset: 0;
      width: 100%;
      max-width: 100%;
      z-index: 15;
    }
    #st-lm-root [data-lm-part="controls"] {
      padding: 8px 12px;
    }
    #st-lm-root [data-lm-part="feed-scroll"] {
      padding: 10px 12px 18px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #st-lm-root,
    #st-lm-root * {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
  `;
    return { CSS };
  })();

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
     * @param {object} themeDef { id, name, description, icon, css, slots?: { renderHero, renderCard } }
     */
    function registerTheme(themeDef) {
      if (!themeDef || !themeDef.id) throw new Error('Theme requires an id');
      themes.set(themeDef.id, {
        id: themeDef.id,
        name: themeDef.name || themeDef.id,
        description: themeDef.description || '',
        icon: themeDef.icon || 'fa-solid fa-swatchbook',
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
    icon: 'fa-solid fa-feather-pointed',
    css: `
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
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-kicker {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: var(--lm-mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--lm-muted);
  }

  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
    margin-top: 4px;
    font-family: var(--lm-serif);
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: var(--lm-ink);
    max-width: 440px;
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
      min-height: 152px;
      padding: 12px 14px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
      font-size: 20px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-num {
      font-size: 22px;
    }
    #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"] {
      display: none;
    }
  }
  `,
  };

  // === MODULE: themes/ins-lux.js ===
  // Flagship Theme 2: Ins-Lux — Compact couture header with conic-gradient avatar halo, floating cards & sunset pin glow
  LM.themes = LM.themes || {};
  LM.themes.insLux = {
    id: 'ins-lux',
    name: 'Ins-Lux',
    description: '高定环形头像流光 · 悬浮卡片与置顶渐变灯条 · 高效紧凑',
    icon: 'fa-solid fa-circle-half-stroke',
    css: `
  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
    position: relative;
    padding: 14px 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    border-bottom: 1px solid var(--lm-line);
    background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 4%, transparent) 0%, transparent 100%);
    flex-shrink: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-identity {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ring {
    position: relative;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    padding: 2.5px;
    flex-shrink: 0;
    overflow: hidden;
    box-shadow: 0 6px 18px rgba(214, 41, 118, 0.22);
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ring::before {
    content: "";
    position: absolute;
    inset: -38%;
    background: conic-gradient(from 0deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #d62976, #feda75);
    animation: lmSpin 9s linear infinite;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ava {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    padding: 2px;
    background: var(--lm-bg);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ava img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-name {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--lm-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-lux-stats {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--lm-mono);
    font-size: 11px;
    color: var(--lm-muted);
    font-variant-numeric: tabular-nums;
  }

  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="timeline"] {
    display: flex;
    align-items: flex-end;
    gap: 5px;
    height: 22px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn {
    display: inline-flex;
    align-items: flex-end;
    justify-content: center;
    width: 10px;
    height: 22px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-bar {
    width: 4px;
    min-height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lm-ink) 22%, transparent);
    transition: height 0.25s var(--lm-ease), background 0.16s ease, transform 0.16s ease;
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn:hover .lm-pulse-bar {
    background: color-mix(in srgb, var(--lm-ink) 56%, transparent);
    transform: scaleX(1.25);
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn.is-active .lm-pulse-bar {
    background: linear-gradient(180deg, #fa7e1e, #d62976);
    transform: scaleX(1.3);
  }

  #st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-lbl {
    display: none;
  }

  /* Floating Pinned Cards with Sunset Accent */
  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"] {
    border-radius: 16px;
  }

  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-pinned {
    background:
      linear-gradient(135deg, color-mix(in srgb, #fa7e1e 8.5%, transparent) 0%, color-mix(in srgb, #d62976 5.5%, transparent) 44%, transparent 82%),
      var(--lm-card);
    border-color: color-mix(in srgb, #d62976 28%, var(--lm-line-strong));
  }

  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-pinned::before {
    background: linear-gradient(180deg, #fa7e1e 0%, #d62976 62%, #962fbf 100%);
  }

  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-current .lm-card-active-dot {
    color: #d62976;
  }
  `,
    // Demonstrates Level 2 Slot Override: custom compact couture Hero structure!
    slots: {
      renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
        const avatarHtml = ctx.avatarUrl
          ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">`
          : icons.render(ctx.isGroup ? 'group' : 'character');
        return `
          <div class="lm-lux-row">
            <div class="lm-lux-identity">
              <div class="lm-lux-ring">
                <div class="lm-lux-ava">${avatarHtml}</div>
              </div>
              <div class="lm-lux-meta">
                <div class="lm-lux-name">${escapeHtml(ctx.name)}</div>
                <div class="lm-lux-stats">
                  <span>${icons.render('filterAll')} ${stats.totalChats}</span>
                  <span>${icons.render('messages')} ${formatCompactNumber(stats.totalMessages)}</span>
                  <span>${icons.render('fileSize')} ${formatBytes(stats.totalBytes)}</span>
                </div>
              </div>
            </div>
            ${toolbarHtml}
          </div>
          ${buckets.length > 1 ? `<div class="lm-lux-row">${timelineHtml}</div>` : ''}
        `;
      },
    },
  };

  // === MODULE: ui/renderer.js ===
  // High-performance, icon-first UI Renderer & Interaction Controller
  LM.renderer = (() => {
    const {
      host, doc, escapeHtml, formatCompactDate, formatBytes, formatCompactNumber, debounce, toast,
    } = LM.env;
    const { icons, store, bridge, themeEngine, hotReload } = LM;

    const ROOT_ID = 'st-lm-root';
    const SORT_ORDER = ['recent', 'messages', 'size', 'name'];
    const SORT_META = {
      recent: { icon: 'sortRecent', title: '排序：最近活跃（点击切换）' },
      messages: { icon: 'sortMessages', title: '排序：消息数量（点击切换）' },
      size: { icon: 'sortSize', title: '排序：文件大小（点击切换）' },
      name: { icon: 'sortName', title: '排序：文件名称（点击切换）' },
    };

    let rootEl = null;
    let fileInputEl = null;
    let uiAbort = null;
    let fetchAbort = null;
    let deepAbort = null;
    let pendingDeleteFile = null;
    let dragDepth = 0;

    const triggerDeepSearch = debounce(async (query) => {
      const s = store.state;
      if (!s.open || !s.deepSearch || !query.trim()) {
        store.update({ deepResults: null, deepSearching: false }, 'deep');
        return;
      }
      deepAbort?.abort();
      deepAbort = new host.AbortController();
      store.update({ deepSearching: true }, 'deep');
      try {
        const results = await bridge.fetchChats(s.ctx, { query, signal: deepAbort.signal });
        if (deepAbort.signal.aborted) return;
        store.update({ deepResults: results, deepSearching: false }, 'deep');
      } catch (err) {
        if (deepAbort.signal.aborted) return;
        console.error('[LogManager:deepSearch]', err);
        store.update({ deepSearching: false }, 'deep');
        toast('error', '全文检索失败');
      }
    }, 420);

    function ensureRoot() {
      if (rootEl && rootEl.isConnected) return rootEl;
      doc.getElementById(ROOT_ID)?.remove();

      uiAbort?.abort();
      uiAbort = new host.AbortController();
      const { signal } = uiAbort;

      rootEl = doc.createElement('div');
      rootEl.id = ROOT_ID;
      rootEl.dataset.lmTheme = themeEngine.getActiveTheme()?.id || 'veil-atelier';
      rootEl.innerHTML = `
        <div data-lm-part="backdrop"></div>
        <div data-lm-part="shell" role="dialog" aria-modal="true" aria-label="Chat Log Manager">
          <div data-lm-part="hero"></div>
          <div data-lm-part="controls"></div>
          <div data-lm-part="workspace">
            <div data-lm-part="feed-scroll">
              <div data-lm-part="feed"></div>
            </div>
            <div data-lm-part="peek-slot"></div>
          </div>
          <div data-lm-part="batch-slot"></div>
          <div data-lm-part="studio-slot"></div>
          <div data-lm-part="dropzone">
            ${icons.render('uploadCloud')}
            <span>松开以导入 .jsonl / .json 聊天记录</span>
          </div>
          <input type="file" id="st-lm-file-input" accept=".json,.jsonl" multiple style="display:none">
        </div>
      `;
      doc.body.appendChild(rootEl);
      fileInputEl = rootEl.querySelector('#st-lm-file-input');

      bindEvents(signal);
      return rootEl;
    }

    function buildToolbarHtml(s) {
      return `
        <div class="lm-tool-group" data-lm-part="toolbar">
          <button type="button" class="lm-icon-btn" data-action="new-chat" title="新建聊天" aria-label="新建聊天">${icons.render('newChat')}</button>
          <button type="button" class="lm-icon-btn" data-action="import" title="导入聊天 (.jsonl / .json)" aria-label="导入聊天">${icons.render('import')}</button>
          <button type="button" class="lm-icon-btn" data-action="backups" title="聊天备份" aria-label="聊天备份">${icons.render('backups')}</button>
          <button type="button" class="lm-icon-btn ${s.batchMode ? 'is-active' : ''}" data-action="toggle-batch" title="批量多选" aria-label="批量多选">${icons.render('batch')}</button>
          <button type="button" class="lm-icon-btn ${s.studioOpen ? 'is-active' : ''}" data-action="toggle-studio" title="主题与补丁工坊" aria-label="主题与补丁工坊">${icons.render('themes')}</button>
          <button type="button" class="lm-icon-btn ${s.revalidating ? 'is-spinning' : ''}" data-action="refresh" title="刷新列表（Shift+点击强制远程热重载）" aria-label="刷新列表">${icons.render('refresh')}</button>
          <button type="button" class="lm-icon-btn" data-action="close" title="关闭 (Esc)" aria-label="关闭">${icons.render('close')}</button>
        </div>
      `;
    }

    function buildTimelineHtml(buckets, activeKey) {
      if (!buckets.length) return '';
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

    function renderHero() {
      const heroEl = rootEl.querySelector('[data-lm-part="hero"]');
      if (!heroEl) return;
      const s = store.state;
      const ctx = s.ctx;
      const stats = store.getStats();
      const buckets = store.getTimelineBuckets();
      const toolbarHtml = buildToolbarHtml(s);
      const timelineHtml = buildTimelineHtml(buckets, s.timelineBucket);

      // Allow active theme to provide a custom Hero Slot renderer
      const activeTheme = themeEngine.getActiveTheme();
      if (typeof activeTheme?.slots?.renderHero === 'function') {
        heroEl.innerHTML = activeTheme.slots.renderHero({
          ctx, stats, buckets, toolbarHtml, timelineHtml,
          escapeHtml, formatBytes, formatCompactNumber, icons,
        });
        return;
      }

      // Default Editorial Hero (Veil Atelier)
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const coverSrc = ctx.hdAvatarUrl || ctx.avatarUrl || '';
      const kickerIcon = icons.render(ctx.isGroup ? 'group' : 'character');
      const kickerText = ctx.isGroup ? `GROUP ARCHIVE · ${mm}.${dd}` : `ARCHIVE · ${mm}.${dd}`;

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
              <span class="lm-stat-num">${escapeHtml(formatBytes(stats.totalBytes).split(' ')[0])}</span>
              <span class="lm-stat-unit">${escapeHtml(formatBytes(stats.totalBytes).split(' ')[1] || 'B')}</span>
            </span>
          </div>
          ${timelineHtml}
        </div>
      `;

      // Fallback to thumbnail if HD portrait fails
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
      const stats = store.getStats();
      const sortInfo = SORT_META[s.sort] || SORT_META.recent;

      // Preserve search input focus if already focused
      const existingInput = el.querySelector('.lm-search-input');
      const keepFocus = existingInput && doc.activeElement === existingInput;
      const selStart = keepFocus ? existingInput.selectionStart : null;
      const selEnd = keepFocus ? existingInput.selectionEnd : null;

      el.innerHTML = `
        <div class="lm-search-box">
          <span class="lm-search-icon">${icons.render(s.deepSearching ? 'refresh' : 'search', s.deepSearching ? 'fa-spin' : '')}</span>
          <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? '全文检索所有聊天正文…' : '极速筛选文件名与预览… (/)'}" autocomplete="off" spellcheck="false">
          ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search" title="清空搜索" aria-label="清空搜索">${icons.render('clear')}</button>` : ''}
          <button type="button" class="lm-icon-btn ${s.deepSearch ? 'is-active' : ''}" data-action="toggle-deep" title="${s.deepSearch ? '当前：全文深度检索（点击切回极速本地过滤）' : '切换全文深度检索（搜索全部历史正文）'}" aria-label="切换全文深度检索">${icons.render('deepSearch')}</button>
        </div>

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
          <button type="button" class="lm-icon-btn ${s.layout === 'list' ? 'is-active' : ''}" data-action="layout" data-layout="list" title="列表视图" aria-label="列表视图">${icons.render('viewList')}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="grid" title="卡片网格视图" aria-label="卡片网格视图">${icons.render('viewGrid')}</button>
          <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="split" title="双栏速览视图" aria-label="双栏速览视图">${icons.render('viewSplit')}</button>
        </div>
      `;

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

    function renderCardHtml(item, idx, s) {
      const isCurrent = s.ctx.currentChat === item.fileName;
      const isPinned = store.isPinned(item.fileName);
      const isSelected = s.selectedFiles.has(item.fileName);
      const isEditing = s.editingFile === item.fileName;
      const isConfirmDel = pendingDeleteFile === item.fileName;
      const isFocused = s.focusedIndex === idx;
      const isPeeking = s.peekFile === item.fileName;

      const activeTheme = themeEngine.getActiveTheme();
      if (typeof activeTheme?.slots?.renderCard === 'function') {
        return activeTheme.slots.renderCard({
          item, idx, isCurrent, isPinned, isSelected, isEditing, isConfirmDel, isFocused, isPeeking,
          escapeHtml, formatCompactDate, icons,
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

      const actionsHtml = isEditing
        ? `
          <button type="button" class="lm-icon-btn is-active" data-action="rename-save" title="保存 (Enter)">${icons.render('check')}</button>
          <button type="button" class="lm-icon-btn" data-action="rename-cancel" title="取消 (Esc)">${icons.render('close')}</button>
        `
        : isConfirmDel
          ? `
            <span class="lm-confirm-pill">
              <button type="button" class="lm-icon-btn lm-confirm-yes" data-action="delete-confirm" data-file="${escapeHtml(item.fileName)}" title="确认删除">${icons.render('check')}</button>
              <button type="button" class="lm-icon-btn" data-action="delete-cancel" title="取消">${icons.render('close')}</button>
            </span>
          `
          : `
            <button type="button" class="lm-icon-btn ${isPeeking ? 'is-active' : ''}" data-action="peek" data-file="${escapeHtml(item.fileName)}" title="剧情速览">${icons.render('peek')}</button>
            <button type="button" class="lm-icon-btn ${isPinned ? 'is-active' : ''}" data-action="pin" data-file="${escapeHtml(item.fileName)}" title="${isPinned ? '取消置顶' : '置顶存档'}">${icons.render('pin')}</button>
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
              ${titleHtml}
            </div>
            <div class="lm-card-actions">${actionsHtml}</div>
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

    function renderFeed() {
      const feedEl = rootEl.querySelector('[data-lm-part="feed"]');
      if (!feedEl) return;
      const s = store.state;
      feedEl.classList.toggle('is-grid', s.layout === 'grid');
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
        feedEl.innerHTML = `
          <div class="lm-empty">
            ${icons.render('empty')}
            <span>${escapeHtml(msg)}</span>
          </div>
        `;
        return;
      }

      // Batch DOM update via single innerHTML (fast + leverages content-visibility: auto on cards)
      feedEl.innerHTML = visible.map((item, idx) => renderCardHtml(item, idx, s)).join('');

      if (s.editingFile) {
        const input = feedEl.querySelector('.lm-inline-input');
        if (input) {
          input.focus();
          input.select();
        }
      }
    }

    function renderPeek() {
      const slot = rootEl.querySelector('[data-lm-part="peek-slot"]');
      if (!slot) return;
      const s = store.state;
      const shouldShow = Boolean(s.peekFile) || s.layout === 'split';
      if (!shouldShow) {
        slot.innerHTML = '';
        return;
      }

      if (!s.peekFile) {
        slot.innerHTML = `
          <aside data-lm-part="peek">
            <div class="lm-peek-head">
              <span class="lm-peek-title">剧情速览</span>
              <button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${icons.render('close')}</button>
            </div>
            <div class="lm-peek-body">
              <div class="lm-empty" style="border:none">
                ${icons.render('peek')}
                <span>点击任意存档的眼睛图标速览末尾对话</span>
              </div>
            </div>
          </aside>
        `;
        return;
      }

      const bodyHtml = s.peekLoading
        ? '<div class="lm-skeleton"></div><div class="lm-skeleton"></div><div class="lm-skeleton"></div>'
        : (s.peekData?.messages?.length
          ? s.peekData.messages.map((m) => `
            <div class="lm-peek-msg ${m.isUser ? 'is-user' : ''}">
              <div class="lm-peek-msg-head">
                <span class="lm-peek-msg-name">${escapeHtml(m.name)}</span>
                <span>${escapeHtml(m.sendDate)}</span>
              </div>
              <div class="lm-peek-msg-text">${escapeHtml(m.mes)}</div>
            </div>
          `).join('')
          : `<div class="lm-empty" style="border:none">${icons.render('empty')}<span>该存档暂无消息正文</span></div>`);

      slot.innerHTML = `
        <aside data-lm-part="peek">
          <div class="lm-peek-head">
            <span class="lm-peek-title" title="${escapeHtml(s.peekFile)}">${escapeHtml(s.peekFile)}</span>
            <div style="display:inline-flex;gap:4px">
              <button type="button" class="lm-icon-btn is-active" data-action="open-peeked" data-file="${escapeHtml(s.peekFile)}" title="加载此对话">${icons.render('openArrow')}</button>
              <button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭速览">${icons.render('close')}</button>
            </div>
          </div>
          <div class="lm-peek-body">${bodyHtml}</div>
        </aside>
      `;
    }

    function renderBatchDock() {
      const slot = rootEl.querySelector('[data-lm-part="batch-slot"]');
      if (!slot) return;
      const s = store.state;
      if (!s.batchMode) {
        slot.innerHTML = '';
        return;
      }
      const count = s.selectedFiles.size;
      slot.innerHTML = `
        <div data-lm-part="batch-dock">
          <span class="lm-batch-count">${count}</span>
          <button type="button" class="lm-icon-btn" data-action="batch-select-all" title="全选 / 取消全选">${icons.render('selectAll')}</button>
          <button type="button" class="lm-icon-btn" data-action="batch-export" title="批量导出 JSONL" ${count === 0 ? 'disabled' : ''}>${icons.render('exportJsonl')}</button>
          <button type="button" class="lm-icon-btn is-danger" data-action="batch-delete" title="批量删除所选" ${count === 0 ? 'disabled' : ''}>${icons.render('delete')}</button>
          <button type="button" class="lm-icon-btn" data-action="toggle-batch" title="退出批量模式">${icons.render('close')}</button>
        </div>
      `;
    }

    function renderStudio() {
      const slot = rootEl.querySelector('[data-lm-part="studio-slot"]');
      if (!slot) return;
      const s = store.state;
      if (!s.studioOpen) {
        slot.innerHTML = '';
        return;
      }

      const activeTheme = themeEngine.getActiveTheme();
      const allThemes = themeEngine.listThemes();
      const patches = themeEngine.listPatches();

      const themesHtml = allThemes.map((t) => `
        <button type="button" class="lm-theme-card ${activeTheme?.id === t.id ? 'is-active' : ''}" data-action="select-theme" data-theme="${escapeHtml(t.id)}">
          <span class="lm-theme-card-name"><i class="${escapeHtml(t.icon)}" aria-hidden="true"></i>${escapeHtml(t.name)}</span>
          <span class="lm-theme-card-desc">${escapeHtml(t.description)}</span>
        </button>
      `).join('');

      const patchesHtml = patches.length
        ? patches.map((p) => `
          <div class="lm-patch-item">
            <div class="lm-patch-meta">
              <span class="lm-patch-name">${escapeHtml(p.name)}</span>
              <span class="lm-patch-sub">${escapeHtml(p.type.toUpperCase())} · ${p.source === 'url' ? escapeHtml(p.url) : 'Inline'}</span>
            </div>
            <button type="button" class="lm-icon-btn ${p.enabled ? 'is-active' : ''}" data-action="patch-toggle" data-patch-id="${escapeHtml(p.id)}" title="${p.enabled ? '已启用（点击停用）' : '已停用（点击启用）'}">${icons.render('check')}</button>
            <button type="button" class="lm-icon-btn is-danger" data-action="patch-remove" data-patch-id="${escapeHtml(p.id)}" title="移除补丁">${icons.render('delete')}</button>
          </div>
        `).join('')
        : `<div style="font-size:11.5px;color:var(--lm-faint);padding:4px 2px">暂无自定义补丁，可在下方添加远程链接或 CSS 片段。</div>`;

      slot.innerHTML = `
        <aside data-lm-part="studio">
          <div class="lm-studio-head">
            <span class="lm-studio-title">${icons.render('themes')}<span>外观主题与热插拔补丁</span></span>
            <button type="button" class="lm-icon-btn" data-action="toggle-studio" title="关闭">${icons.render('close')}</button>
          </div>
          <div class="lm-studio-body">
            <div>
              <div class="lm-studio-section-title">Themes · 内置与扩展主题</div>
              <div class="lm-theme-grid">${themesHtml}</div>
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
                  <button type="submit" class="lm-icon-btn is-active" title="添加并立即应用" aria-label="添加并立即应用">${icons.render('plus')}</button>
                </div>
              </form>
            </div>
          </div>
          <div class="lm-studio-footer">
            <span>v${escapeHtml(LM.VERSION)} · #${escapeHtml(LM.BUILD_HASH)}</span>
            <button type="button" class="lm-icon-btn" data-action="hot-reload" title="从 GitHub 实时热重载最新版本">${icons.render('hotReload')}</button>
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

    function renderAll(reason = 'update') {
      if (!rootEl) return;
      if (reason === 'deep' || reason === 'search') {
        renderFeed();
        renderControls();
        return;
      }
      if (reason === 'peek') {
        renderPeek();
        renderFeed();
        return;
      }
      if (reason === 'studio') {
        renderHero();
        renderStudio();
        return;
      }
      renderHero();
      renderControls();
      renderFeed();
      renderPeek();
      renderBatchDock();
      renderStudio();
    }

    async function refreshChats({ force = false } = {}) {
      const s = store.state;
      const ctx = bridge.getActiveContext();
      if (!ctx.valid) return;

      fetchAbort?.abort();
      fetchAbort = new host.AbortController();

      const cached = store.getCached(ctx.key);
      if (!force && cached?.items?.length) {
        store.update({ ctx, items: cached.items, loading: false, revalidating: true, error: null }, 'cache-hit');
      } else {
        store.update({ ctx, loading: !s.items.length, revalidating: true, error: null }, 'loading');
      }

      try {
        const fresh = await bridge.fetchChats(ctx, { signal: fetchAbort.signal });
        if (fetchAbort.signal.aborted) return;
        store.setCached(ctx.key, fresh);
        store.update({ ctx: bridge.getActiveContext(), items: fresh, loading: false, revalidating: false, error: null }, 'loaded');
      } catch (err) {
        if (fetchAbort.signal.aborted) return;
        console.error('[LogManager] Fetch chats failed:', err);
        store.update({ loading: false, revalidating: false, error: err.message }, 'error');
        toast('error', '无法读取聊天列表');
      }
    }

    async function openPeek(fileName) {
      const s = store.state;
      if (!fileName) return;
      if (s.peekFile === fileName && s.layout !== 'split') {
        store.update({ peekFile: null, peekData: null, peekLoading: false }, 'peek');
        return;
      }
      store.update({ peekFile: fileName, peekData: null, peekLoading: true }, 'peek');
      try {
        const data = await bridge.peekChatMessages(s.ctx, fileName, 6);
        if (store.state.peekFile !== fileName) return;
        store.update({ peekData: data, peekLoading: false }, 'peek');
      } catch (err) {
        console.error('[LogManager:peek]', err);
        if (store.state.peekFile !== fileName) return;
        store.update({ peekData: { total: 0, messages: [] }, peekLoading: false }, 'peek');
      }
    }

    async function commitInlineRename(oldFileName, newFileName) {
      const trimmed = String(newFileName || '').trim();
      store.update({ editingFile: null }, 'rename-end');
      if (!trimmed || trimmed === oldFileName) return;

      const s = store.state;
      try {
        const res = await bridge.renameChat(s.ctx, oldFileName, trimmed);
        if (!res.ok) return;
        const finalName = res.fileName;
        store.renamePin(oldFileName, finalName);
        const nextItems = s.items.map((it) => (it.fileName === oldFileName ? { ...it, fileName: finalName } : it));
        const nextCtx = { ...s.ctx, currentChat: s.ctx.currentChat === oldFileName ? finalName : s.ctx.currentChat };
        store.setCached(nextCtx.key, nextItems);
        store.update({
          ctx: nextCtx,
          items: nextItems,
          peekFile: s.peekFile === oldFileName ? finalName : s.peekFile,
        }, 'renamed');
        toast('success', `已重命名为 ${finalName}`);
      } catch (err) {
        console.error('[LogManager:rename]', err);
        toast('error', `重命名失败：${err.message}`);
      }
    }

    async function executeDelete(fileName) {
      const s = store.state;
      pendingDeleteFile = null;
      const cardEl = rootEl?.querySelector(`[data-lm-part="card"][data-file="${CSS.escape(fileName)}"]`);
      cardEl?.classList.add('is-removing');

      try {
        await bridge.deleteChat(s.ctx, fileName);
        store.removePin(fileName);
        const nextItems = s.items.filter((it) => it.fileName !== fileName);
        const nextSelected = new Set(s.selectedFiles);
        nextSelected.delete(fileName);
        const freshCtx = bridge.getActiveContext();
        store.setCached(s.ctx.key, nextItems);
        store.update({
          ctx: freshCtx.valid ? freshCtx : s.ctx,
          items: nextItems,
          selectedFiles: nextSelected,
          peekFile: s.peekFile === fileName ? null : s.peekFile,
        }, 'deleted');
      } catch (err) {
        cardEl?.classList.remove('is-removing');
        console.error('[LogManager:delete]', err);
        toast('error', `删除失败：${err.message}`);
      }
    }

    async function executeBatchDelete() {
      const files = [...store.state.selectedFiles];
      if (!files.length) return;
      if (!host.confirm(`确定删除已选中的 ${files.length} 个聊天记录吗？此操作不可撤销。`)) return;

      let okCount = 0;
      for (const f of files) {
        try {
          await bridge.deleteChat(store.state.ctx, f);
          store.removePin(f);
          okCount++;
        } catch (err) {
          console.error('[LogManager:batchDelete]', f, err);
        }
      }
      const deletedSet = new Set(files);
      const nextItems = store.state.items.filter((it) => !deletedSet.has(it.fileName));
      store.setCached(store.state.ctx.key, nextItems);
      store.update({
        ctx: bridge.getActiveContext(),
        items: nextItems,
        selectedFiles: new Set(),
        batchMode: false,
      }, 'batch-deleted');
      toast('success', `已批量删除 ${okCount} 个聊天记录`);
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
      // Click delegation inside root
      rootEl.addEventListener('click', async (e) => {
        if (e.target.matches('[data-lm-part="backdrop"]')) {
          close();
          return;
        }

        const btn = e.target.closest('[data-action]');
        if (btn && rootEl.contains(btn)) {
          e.stopPropagation();
          const action = btn.dataset.action;
          const file = btn.dataset.file;
          const s = store.state;

          switch (action) {
            case 'close':
              close();
              break;
            case 'refresh':
              if (e.shiftKey) {
                btn.classList.add('is-spinning');
                try { await hotReload.reloadNow(); } catch (err) { toast('error', `热重载失败：${err.message}`); }
                finally { btn.classList.remove('is-spinning'); }
              } else {
                void refreshChats({ force: true });
              }
              break;
            case 'hot-reload':
              btn.classList.add('is-spinning');
              try { await hotReload.reloadNow(); } catch (err) { toast('error', `热重载失败：${err.message}`); }
              finally { btn.classList.remove('is-spinning'); }
              break;
            case 'new-chat':
              close();
              await bridge.createNewChat();
              break;
            case 'import':
              fileInputEl?.click();
              break;
            case 'backups':
              close();
              await bridge.openBackups();
              break;
            case 'toggle-batch':
              store.update({ batchMode: !s.batchMode, selectedFiles: new Set() }, 'batch');
              break;
            case 'toggle-studio':
              store.update({ studioOpen: !s.studioOpen }, 'studio');
              break;
            case 'clear-search':
              store.update({ query: '', deepResults: null }, 'search');
              break;
            case 'toggle-deep': {
              const nextDeep = !s.deepSearch;
              store.update({ deepSearch: nextDeep, deepResults: null }, 'search');
              if (nextDeep && s.query.trim()) triggerDeepSearch(s.query);
              break;
            }
            case 'filter':
              store.update({ filter: btn.dataset.filter, focusedIndex: -1 }, 'filter');
              break;
            case 'cycle-sort': {
              const nextSort = SORT_ORDER[(SORT_ORDER.indexOf(s.sort) + 1) % SORT_ORDER.length];
              store.update({ sort: nextSort }, 'sort');
              break;
            }
            case 'layout': {
              const nextLayout = btn.dataset.layout;
              store.update({
                layout: nextLayout,
                peekFile: nextLayout === 'split' ? (s.peekFile || s.ctx.currentChat || store.getVisibleItems()[0]?.fileName || null) : s.peekFile,
              }, 'layout');
              if (nextLayout === 'split' && store.state.peekFile && !store.state.peekData) {
                void openPeek(store.state.peekFile);
              }
              break;
            }
            case 'timeline': {
              const bucket = btn.dataset.bucket;
              store.update({ timelineBucket: s.timelineBucket === bucket ? null : bucket }, 'timeline');
              break;
            }
            case 'peek':
              void openPeek(file);
              break;
            case 'close-peek':
              store.update({ peekFile: null, peekData: null, layout: s.layout === 'split' ? 'list' : s.layout }, 'peek');
              break;
            case 'open-peeked':
              close();
              await bridge.openChat(s.ctx, file);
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
            case 'delete':
              pendingDeleteFile = file;
              renderFeed();
              break;
            case 'delete-cancel':
              pendingDeleteFile = null;
              renderFeed();
              break;
            case 'delete-confirm':
              void executeDelete(file);
              break;
            case 'batch-select-all': {
              const visible = store.getVisibleItems();
              const allSelected = visible.length > 0 && visible.every((it) => s.selectedFiles.has(it.fileName));
              const nextSet = allSelected ? new Set() : new Set(visible.map((it) => it.fileName));
              store.update({ selectedFiles: nextSet }, 'batch');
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
              renderAll('theme');
              break;
            case 'patch-toggle':
              await themeEngine.togglePatch(btn.dataset.patchId);
              renderStudio();
              break;
            case 'patch-remove':
              themeEngine.removePatch(btn.dataset.patchId);
              renderStudio();
              break;
          }
          return;
        }

        // Clicking a card
        const card = e.target.closest('[data-lm-part="card"]');
        if (card && rootEl.contains(card)) {
          if (e.target.closest('.lm-inline-input')) return;
          const fileName = card.dataset.file;
          const s = store.state;
          if (s.editingFile === fileName) return;

          if (s.batchMode) {
            const nextSet = new Set(s.selectedFiles);
            if (nextSet.has(fileName)) nextSet.delete(fileName);
            else nextSet.add(fileName);
            store.update({ selectedFiles: nextSet }, 'batch');
            return;
          }

          if (s.layout === 'split' && s.peekFile !== fileName) {
            void openPeek(fileName);
            return;
          }

          close();
          await bridge.openChat(s.ctx, fileName);
        }
      }, { signal });

      // Double-click card title to quick inline rename
      rootEl.addEventListener('dblclick', (e) => {
        const title = e.target.closest('.lm-card-title');
        if (!title) return;
        const card = title.closest('[data-lm-part="card"]');
        if (!card || store.state.batchMode) return;
        e.stopPropagation();
        store.update({ editingFile: card.dataset.file }, 'rename-start');
      }, { signal });

      // Search input listener
      rootEl.addEventListener('input', (e) => {
        if (!e.target.classList.contains('lm-search-input')) return;
        const val = e.target.value;
        store.update({ query: val, focusedIndex: -1 }, 'search');
        if (store.state.deepSearch) {
          triggerDeepSearch(val);
        }
      }, { signal });

      // Patch form submission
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
        renderStudio();
      }, { signal });

      // Inline rename Enter/Esc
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

      // File input import
      fileInputEl.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files?.length) void handleImportFiles(files);
        fileInputEl.value = '';
      }, { signal });

      // Drag & Drop import
      rootEl.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragDepth++;
        rootEl.classList.add('is-dragging');
      }, { signal });
      rootEl.addEventListener('dragover', (e) => {
        e.preventDefault();
      }, { signal });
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

      // Global keyboard navigation when modal is open
      doc.addEventListener('keydown', (e) => {
        const s = store.state;
        if (!s.open) return;

        const inInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
        if (e.key === 'Escape') {
          e.preventDefault();
          if (s.editingFile) { store.update({ editingFile: null }, 'rename-cancel'); return; }
          if (pendingDeleteFile) { pendingDeleteFile = null; renderFeed(); return; }
          if (s.studioOpen) { store.update({ studioOpen: false }, 'studio'); return; }
          if (s.peekFile && s.layout !== 'split') { store.update({ peekFile: null, peekData: null }, 'peek'); return; }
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
          const next = Math.min(visible.length - 1, s.focusedIndex + 1);
          store.update({ focusedIndex: next }, 'nav');
          rootEl.querySelector(`[data-lm-part="card"][data-idx="${next}"]`)?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const next = Math.max(0, s.focusedIndex - 1);
          store.update({ focusedIndex: next }, 'nav');
          rootEl.querySelector(`[data-lm-part="card"][data-idx="${next}"]`)?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && s.focusedIndex >= 0 && visible[s.focusedIndex]) {
          e.preventDefault();
          const targetFile = visible[s.focusedIndex].fileName;
          close();
          void bridge.openChat(s.ctx, targetFile);
        }
      }, { signal });
    }

    async function open() {
      const ctx = await bridge.ensureCharacterSelected();
      if (!ctx.valid) {
        toast('warning', '请先选择一个角色或群组');
        return;
      }

      ensureRoot();
      pendingDeleteFile = null;
      store.update({
        open: true,
        ctx,
        query: '',
        deepResults: null,
        timelineBucket: null,
        editingFile: null,
        batchMode: false,
        selectedFiles: new Set(),
        focusedIndex: -1,
      }, 'open');

      // Trigger smooth CSS transition on next frame
      host.requestAnimationFrame(() => {
        rootEl?.classList.add('is-open');
      });

      void refreshChats({ force: false });
    }

    function close() {
      if (!store.state.open) return;
      fetchAbort?.abort();
      deepAbort?.abort();
      pendingDeleteFile = null;
      rootEl?.classList.remove('is-open');
      store.update({
        open: false,
        editingFile: null,
        studioOpen: false,
        batchMode: false,
        selectedFiles: new Set(),
      }, 'close');
    }

    const unsubStore = store.subscribe((_, reason) => {
      if (store.state.open || reason === 'open') {
        renderAll(reason);
      }
    });

    function destroy() {
      unsubStore();
      fetchAbort?.abort();
      deepAbort?.abort();
      uiAbort?.abort();
      triggerDeepSearch.cancel();
      rootEl?.remove();
      rootEl = null;
      fileInputEl = null;
    }

    return {
      open,
      close,
      refreshChats,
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

        void renderer.open();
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
    LM.themeEngine.applyActiveTheme();
    LM.entryHook.mount();

    let stopped = false;
    function cleanup() {
      if (stopped) return;
      stopped = true;
      LM.entryHook.unmount();
      LM.renderer.destroy();
      LM.themeEngine.destroy();
      if (host[RUNTIME_KEY] === cleanup) delete host[RUNTIME_KEY];
      if (host.STLogManager?._cleanup === cleanup) delete host.STLogManager;
    }

    host[RUNTIME_KEY] = cleanup;

    // Public runtime API for external themes, patches, and debugging
    host.STLogManager = {
      version: `${LM.VERSION}+${LM.BUILD_HASH}`,
      open: () => LM.renderer.open(),
      close: () => LM.renderer.close(),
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
