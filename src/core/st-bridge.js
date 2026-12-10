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
   * Pure helpers, also embedded into the worker source below: they must stay free of any
   * outer-scope reference so `String(fn)` keeps working inside the blob worker.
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

  /** Match floors across a chat and return a few windows around them. */
  function buildContext(rows, query, radius, maxMatches) {
    const frags = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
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
