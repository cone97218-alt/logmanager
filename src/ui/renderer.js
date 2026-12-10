// High-performance, mobile-first, icon-first UI Renderer & Interaction Controller
LM.renderer = (() => {
  const {
    host, doc, escapeHtml, formatCompactDate, formatBytes, formatCompactNumber, debounce, toast,
  } = LM.env;
  const { icons, store, bridge, themeEngine, hotReload } = LM;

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
  let fileInputEl = null;
  let coverInputEl = null;
  let coverTargetFile = null;
  let studioCat = 'all';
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
    ctxCache.set(key, { status: 'loading' });
    paintContextCard(fileName);
    try {
      const res = await bridge.fetchChatContext(ctx, fileName, query, { radius: 2, maxMatches: 3 });
      // The query may have moved on while this read was in flight
      if (store.state.ctx !== ctx || store.state.query.trim() !== query) return;
      ctxCache.set(key, { status: 'ready', matches: res.matches, windows: res.windows });
    } catch (err) {
      if (store.state.ctx !== ctx || store.state.query.trim() !== query) return;
      ctxCache.set(key, { status: 'error', error: `上下文读取失败：${err?.message || err}` });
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
      feedEl.innerHTML = `
        <div class="lm-empty">
          ${icons.render('empty')}
          <span>${escapeHtml(msg)}</span>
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
  function peekMsgHtml(m) {
    const ts = LM.env.parseTimestamp(m.sendDate);
    const dateLabel = ts ? formatCompactDate(ts) : (m.sendDate || '');
    // Defensive: one 200KB message must never bloat the DOM
    const text = m.mes.length > 2000 ? `${m.mes.slice(0, 2000)}…` : m.mes;
    return `
      <div class="lm-peek-msg ${m.isUser ? 'is-user' : ''}">
        <div class="lm-peek-msg-head">
          <span class="lm-peek-msg-name">${escapeHtml(m.name)}</span>
          <span class="lm-peek-msg-date">${escapeHtml(dateLabel)}</span>
        </div>
        <div class="lm-peek-msg-text">${escapeHtml(text)}</div>
      </div>
    `;
  }

  function renderPeek() {
    const slot = rootEl.querySelector('[data-lm-part="peek-slot"]');
    if (!slot) return;
    const s = store.state;
    const isMobile = host.innerWidth <= 720;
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
      actionsEl.innerHTML = `<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${icons.render('close')}</button>`;
      bodyEl.innerHTML = `
        <div class="lm-empty" style="border:none;margin:auto 0">
          ${icons.render('peek')}
          <span>点选左侧存档即可速览末尾对话</span>
        </div>
      `;
      return;
    }

    titleEl.textContent = s.peekFile;
    titleEl.title = s.peekFile;
    const away = isAway(s);
    subEl.textContent = (s.peekLoading
      ? '正在读取对话正文…'
      : (s.peekData ? `末尾 ${s.peekData.messages?.length || 0} / 共 ${s.peekData.total || 0} 条消息` : ''))
      + (away ? ' · 预览，未切换' : '');

    const primaryAction = `<button type="button" class="lm-icon-btn is-active" data-action="open-peeked" data-file="${escapeHtml(s.peekFile)}" title="${away ? '切换到该角色并加载此对话' : '加载此对话'}">${icons.render(away ? 'switchChar' : 'openArrow')}</button>`;

    actionsEl.innerHTML = `${primaryAction}<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭速览">${icons.render('close')}</button>`;

    const bodyHtml = s.peekLoading
      ? `${s.peekSeed
        ? `<div class="lm-peek-msg is-seed">
             <div class="lm-peek-msg-head"><span class="lm-peek-msg-name">最后一条</span><span class="lm-peek-msg-date">读取中…</span></div>
             <div class="lm-peek-msg-text">${escapeHtml(s.peekSeed)}</div>
           </div>`
        : ''}<div class="lm-skeleton"></div>`
      : (s.peekData?.messages?.length
        ? s.peekData.messages.map(peekMsgHtml).join('')
        : `<div class="lm-empty" style="border:none;margin:auto 0">${icons.render('empty')}<span>该存档暂无消息正文</span></div>`);

    bodyEl.innerHTML = bodyHtml;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // Backup preview: its own opaque full-cover sheet (header = the backup's
  // facts, body = the last messages). Never shares the translucent peek pane,
  // which is why it used to read as frosted glass over the drawer.
  // ═══════════════════════════════════════════════════════════════════════
  function renderBackupPeek() {
    const slot = rootEl?.querySelector('[data-lm-part="bpeek-slot"]');
    if (!slot) return;
    const s = store.state;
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
    if (meta?.timestamp) bits.push(formatCompactDate(meta.timestamp));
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
      <button type="button" class="lm-icon-btn" data-action="backup-download" data-backup="${escapeHtml(s.peekFile)}" title="下载 JSONL 备份">${icons.render('exportJsonl')}</button>
      <button type="button" class="lm-icon-btn is-active" data-action="backup-restore" data-backup="${escapeHtml(s.peekFile)}" title="还原为一份新存档">${icons.render('restore')}</button>
      <button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${icons.render('close')}</button>
    `;

    const bodyEl = sheet.querySelector('.lm-bpeek-body');
    bodyEl.innerHTML = s.peekLoading
      ? '<div class="lm-skeleton"></div><div class="lm-skeleton"></div><div class="lm-skeleton"></div>'
      : (s.peekData?.messages?.length
        ? s.peekData.messages.map(peekMsgHtml).join('')
        : `<div class="lm-empty" style="border:none;margin:auto 0">${icons.render('empty')}<span>该备份里没有可预览的消息正文</span></div>`);
  }

  function pickerRowHtml(entity, idx, s) {
    const isViewing = s.ctx?.key === entity.key;
    const isSession = s.sessionCtx?.key === entity.key;
    const meta = [];
    if (entity.kind === 'group') meta.push(`${entity.memberCount || 0} 位成员`);
    else if (entity.tags?.length) meta.push(entity.tags.slice(0, 2).join(' · '));
    if (entity.lastChat) meta.push(`最近 · ${entity.lastChat}`);
    return `
      <button type="button" class="lm-pick-row ${isViewing ? 'is-viewing' : ''} ${isSession ? 'is-session' : ''}"
        data-action="pick-entity" data-key="${escapeHtml(entity.key)}" role="option" aria-selected="${isViewing}">
        <span class="lm-pick-idx">${String(idx + 1).padStart(2, '0')}</span>
        <span class="lm-pick-portrait">${entity.avatarUrl
          ? `<img src="${escapeHtml(entity.avatarUrl)}" alt="" loading="lazy" decoding="async">`
          : icons.render(entity.kind === 'group' ? 'group' : 'character')}</span>
        <span class="lm-pick-main">
          <span class="lm-pick-name-row">
            <span class="lm-pick-name">${escapeHtml(entity.name)}</span>
            ${entity.fav ? `<i class="lm-pick-star fa-solid fa-star" title="已收藏" aria-label="收藏"></i>` : ''}
          </span>
          <span class="lm-pick-sub">${escapeHtml(meta.join(' · ') || (entity.kind === 'group' ? '群组' : '角色'))}</span>
        </span>
        ${isSession
          ? `<span class="lm-pick-badge">当前</span>`
          : isViewing
            ? `<span class="lm-pick-badge is-soft">浏览中</span>`
            : `<span class="lm-pick-go">${icons.render('chevronRight')}</span>`}
      </button>
    `;
  }

  function renderPicker() {
    const slot = rootEl?.querySelector('[data-lm-part="picker-slot"]');
    if (!slot) return;
    const s = store.state;

    if (!s.pickerOpen) {
      slot.classList.remove('is-open');
      slot.innerHTML = '';
      return;
    }

    slot.classList.add('is-open');

    const activeTheme = themeEngine.getActiveTheme();
    const all = Array.isArray(s.entities) ? s.entities : [];
    const q = s.pickerQuery.trim().toLowerCase();
    const favCount = all.filter((e) => e.fav).length;
    const list = all.filter((e) => {
      if (s.pickerFavOnly && !e.fav) return false;
      if (!q) return true;
      return e.name.toLowerCase().includes(q) || String(e.lastChat || '').toLowerCase().includes(q);
    });
    const previewing = isAway(s) && Boolean(s.sessionCtx?.valid);

    // Mount the shell ONCE so the search input survives filtering (no IME / focus loss)
    let card = slot.querySelector('[data-lm-part="picker"]');
    if (!card) {
      const meta = activeTheme?.pickerMeta || {};
      slot.innerHTML = `
        <div class="lm-picker-scrim" data-action="close-picker"></div>
        <div data-lm-part="picker" role="dialog" aria-modal="true" aria-label="${escapeHtml(meta.title || '切换角色')}">
          <div class="lm-picker-head">
            <div class="lm-picker-heading">
              <span class="lm-picker-eyebrow">${escapeHtml(meta.eyebrow || 'SELECT PORTRAIT · 档案目录')}</span>
              <span class="lm-picker-title">${escapeHtml(meta.title || '切换角色')}</span>
            </div>
            <button type="button" class="lm-icon-btn" data-action="close-picker" title="关闭" aria-label="关闭">${icons.render('close')}</button>
          </div>
          <div class="lm-picker-search">
            ${icons.render('search')}
            <input type="text" class="lm-picker-input" placeholder="${escapeHtml(meta.placeholder || '搜索角色 / 群组…')}" autocomplete="off" spellcheck="false" value="${escapeHtml(s.pickerQuery)}">
            <button type="button" class="lm-icon-btn lm-picker-clear" data-action="clear-picker-query" title="清空搜索" aria-label="清空搜索">${icons.render('clear')}</button>
          </div>
          <div class="lm-picker-chips"></div>
          <div class="lm-picker-return-slot"></div>
          <div class="lm-picker-list" data-lm-part="picker-list" role="listbox" aria-label="角色与群组"></div>
          <div class="lm-picker-foot"><span class="lm-picker-count"></span><span class="lm-picker-tip">${escapeHtml(meta.tip || '点选只切换浏览 · 不会离开当前聊天')}</span></div>
        </div>
      `;
      card = slot.querySelector('[data-lm-part="picker"]');
    }

    const returnSlot = card.querySelector('.lm-picker-return-slot');
    if (returnSlot) {
      returnSlot.innerHTML = previewing ? `
        <button type="button" class="lm-picker-return" data-action="back-to-session">
          <span class="lm-pick-portrait is-tiny">${s.sessionCtx.avatarUrl ? `<img src="${escapeHtml(s.sessionCtx.avatarUrl)}" alt="">` : ''}</span>
          <span class="lm-picker-return-text">正在预览「${escapeHtml(s.ctx.name || '')}」· 回到「${escapeHtml(s.sessionCtx.name || '')}」</span>
          <span class="lm-picker-return-go">${icons.render('chevronRight')}</span>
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
        ? activeTheme.slots.renderCharacterPicker({ entities: list, state: s, escapeHtml, icons })
        : (list.length
          ? list.map((entity, idx) => pickerRowHtml(entity, idx, s)).join('')
          : `<div class="lm-picker-empty">${icons.render('empty')}<span>${q ? '没有匹配的角色' : (s.pickerFavOnly ? '还没有收藏任何角色' : '还没有任何角色')}</span></div>`);
    }

    const countEl = card.querySelector('.lm-picker-count');
    if (countEl) countEl.textContent = s.pickerFavOnly
      ? `收藏 ${favCount} · 共 ${all.length}`
      : `${all.length} 个角色 / 群组`;
    const clearBtn = card.querySelector('.lm-picker-clear');
    if (clearBtn) clearBtn.style.display = q ? '' : 'none';
  }

  /** Switch the panel to browse another entity (never touches the live session). */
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
    console.log('[LM-SWITCH]', row.phase, row.sinceStart + 'ms', (extra && extra.detail) || '');
  }

  /** Explicit, user-confirmed jump: select the character in SillyTavern and load the chat. */
  async function jumpToViewed(fileName, { confirmed = false } = {}) {
    const s = store.state;
    const entity = (s.entities || []).find((e) => e.key === s.ctx.key);
    if (!entity) return;
    const tSwitch = performance.now();
    const tMark = {};
    switchLog('开始切换', tSwitch, { detail: entity.name + ' / ' + fileName });

    if (s.confirmBeforeCharacterSwitch && !confirmed) {
      const ok = await openConfirmDialog({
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
    } catch (err) {
      // A slow tavern often finishes the jump after our watchdog fired — never blame the
      // user for a switch that actually happened.
      const live = bridge.getActiveContext();
      const arrived = live.valid && live.key === entity.key
        && (!wantChat || live.currentChat === wantChat);
      if (arrived) {
        await settleJump(entity.name, personaBefore);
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
    }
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
    const slot = rootEl?.querySelector('[data-lm-part="switch-slot"]');
    if (!slot) return;
    const sw = store.state.switching;
    if (!sw) {
      slot.classList.remove('is-on');
      slot.innerHTML = '';
      return;
    }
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
    const filteredThemes = studioCat === 'all'
      ? allThemes
      : allThemes.filter((t) => t.category === studioCat);
    const patches = themeEngine.listPatches();

    const catsHtml = `
      <div class="lm-theme-cats">
        <button type="button" class="lm-theme-cat ${studioCat === 'all' ? 'is-active' : ''}" data-action="studio-cat" data-cat="all">全部 (${allThemes.length})</button>
        <button type="button" class="lm-theme-cat ${studioCat === 'editorial' ? 'is-active' : ''}" data-action="studio-cat" data-cat="editorial">高定</button>
        <button type="button" class="lm-theme-cat ${studioCat === 'app' ? 'is-active' : ''}" data-action="studio-cat" data-cat="app">仿 APP</button>
      </div>
    `;

    const themesHtml = filteredThemes.map((t) => {
      const [c1, c2] = t.swatch || ['#18181b', '#71717a'];
      const isAct = activeTheme?.id === t.id;
      return `
        <button type="button" class="lm-theme-row ${isAct ? 'is-active' : ''}" data-action="select-theme" data-theme="${escapeHtml(t.id)}">
          <span class="lm-theme-swatch" style="background:linear-gradient(135deg, ${escapeHtml(c1)}, ${escapeHtml(c2)})"><i class="fa-fw ${escapeHtml(t.icon)}" aria-hidden="true"></i></span>
          <span class="lm-theme-row-info">
            <span class="lm-theme-row-name">${escapeHtml(t.name)}</span>
            <span class="lm-theme-row-desc">${escapeHtml(t.description)}</span>
          </span>
          <span class="lm-theme-row-check">${isAct ? icons.render('check') : ''}</span>
        </button>
      `;
    }).join('');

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

    const existingAside = slot.querySelector('[data-lm-part="studio"]');
    if (existingAside) {
      const catsWrap = existingAside.querySelector('.lm-theme-cats-wrap');
      const themeList = existingAside.querySelector('.lm-theme-list');
      const patchList = existingAside.querySelector('.lm-patch-list');
      if (catsWrap) catsWrap.innerHTML = catsHtml;
      if (themeList) themeList.innerHTML = themesHtml;
      if (patchList) patchList.innerHTML = patchesHtml;
      // Every preference switch, so a new one can never be left showing a stale value
      const switchState = {
        'toggle-scrollbars': s.hideScrollbars,
        'toggle-confirm-switch': s.confirmBeforeSwitch,
        'toggle-confirm-new-chat': s.confirmBeforeNewChat,
        'toggle-confirm-char-switch': s.confirmBeforeCharacterSwitch,
        'toggle-remember-browsed': s.rememberBrowsed,
        'toggle-merge-notices': s.mergeTavernNotices,
        'toggle-switch-timing': s.showSwitchTiming,
      };
      for (const [action, on] of Object.entries(switchState)) {
        const el = existingAside.querySelector(`[data-action="${action}"]`);
        if (!el) continue;
        el.classList.toggle('is-on', Boolean(on));
        el.setAttribute('aria-checked', String(Boolean(on)));
      }
      return;
    }

    slot.innerHTML = `
      <div class="lm-drawer-scrim" data-action="toggle-studio"></div>
      <aside data-lm-part="studio">
        <div class="lm-studio-head">
          <span class="lm-studio-title">
            <span class="lm-icon-medallion">${icons.render('themes')}</span>
            <span>外观主题与补丁工坊</span>
          </span>
          <button type="button" class="lm-icon-btn" data-action="toggle-studio" title="关闭">${icons.render('close')}</button>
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
              <div class="lm-pref-row lm-pref-row-stack">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">隐藏指定标签内的内容</span>
                  <span class="lm-pref-desc">填入标签名（逗号分隔），标签里的内容不会出现在列表预览、剧情速览、搜索上下文里，也不参与全文搜索。支持 <code>think</code>、<code>&lt;details&gt;</code>、<code>.thought</code> 三种写法</span>
                </div>
                <div class="lm-hide-row">
                  <input type="text" class="lm-field lm-hide-tags" value="${escapeHtml(s.hiddenTags)}" placeholder="例如：think, details, .thought" autocomplete="off" spellcheck="false">
                  ${s.hiddenTags ? `<button type="button" class="lm-icon-btn" data-action="clear-hide-tags" title="清空过滤规则" aria-label="清空过滤规则">${icons.render('clear')}</button>` : ''}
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
      safeCall(renderPicker, 'picker');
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
      safeCall(renderPeek, 'peek');
      safeCall(renderActionSheet, 'sheet');
      return;
    }
    if (reason === 'character' || reason === 'session') {
      safeCall(renderHero, 'hero');
      safeCall(renderControls, 'controls');
      safeCall(renderFeed, 'feed');
      safeCall(renderPeek, 'peek');
      safeCall(renderBackupPeek, 'backup-peek');
      safeCall(renderChrome, 'chrome');
      safeCall(renderBatchDock, 'batch');
      safeCall(renderPicker, 'picker');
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
      safeCall(renderPeek, 'peek');
      safeCall(renderBackupPeek, 'backup-peek');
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
      safeCall(renderPicker, 'picker');
      // Closing the drawer from a backup preview must clear both surfaces in one pass —
      // rendering only the drawer left a stale preview / drawer stuck over the panel.
      safeCall(renderPeek, 'peek');
      safeCall(renderBackupPeek, 'backup-peek');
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
    if (reason === 'studio') {
      safeCall(renderHero, 'hero');
      safeCall(renderStudio, 'studio');
      safeCall(renderBackupsDrawer, 'backups');
      safeCall(renderPeek, 'peek');
      safeCall(renderBackupPeek, 'backup-peek');
      safeCall(renderPicker, 'picker');
      return;
    }
    safeCall(renderHero, 'hero');
    safeCall(renderControls, 'controls');
    safeCall(renderIndexStrip, 'index');
    safeCall(renderFeed, 'feed');
    safeCall(renderPeek, 'peek');
    safeCall(renderChrome, 'chrome');
    safeCall(renderBatchDock, 'batch');
    safeCall(renderActionSheet, 'sheet');
    safeCall(renderBackupsDrawer, 'backups');
    safeCall(renderBackupPeek, 'backup-peek');
    safeCall(renderStudio, 'studio');
    safeCall(renderPicker, 'picker');
    safeCall(renderSessionBanner, 'banner');
    safeCall(renderSwitchOverlay, 'switch');
  }

  async function refreshChats({ force = false, ctx = store.state.ctx } = {}) {
    const s = store.state;
    if (!ctx?.valid) return;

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
      const live = bridge.getActiveContext();
      store.update({
        items: fresh,
        loading: false,
        revalidating: false,
        error: null,
        ...(live.valid ? { sessionCtx: live } : {}),
      }, 'loaded');
    } catch (err) {
      if (fetchAbort.signal.aborted) return;
      console.error('[LogManager] Fetch chats failed:', err);
      store.update({ loading: false, revalidating: false, error: err.message }, 'error');
      toast('error', '无法读取聊天列表');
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
      void LM.covers.rename(s.ctx.key, oldFileName, finalName);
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

  let confirmResolver = null;
  let confirmMode = 'confirm'; // 'confirm' | 'prompt'

  function closeConfirmDialog(accepted = false) {
    const slot = rootEl?.querySelector('[data-lm-part="confirm-slot"]');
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

  function openConfirmDialog({ title = '请确认', message = '', confirmLabel = '确认', cancelLabel = '取消', danger = false, warn = '', extraLabel = '' } = {}) {
    if (confirmResolver) closeConfirmDialog(false);
    const slot = rootEl?.querySelector('[data-lm-part="confirm-slot"]');
    if (!slot) return Promise.resolve(true);

    return new Promise((resolve) => {
      confirmResolver = resolve;
      confirmMode = 'confirm';
      slot.innerHTML = `
        <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
        <div class="lm-confirm-card" role="alertdialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <div class="lm-confirm-title">${escapeHtml(title)}</div>
          <div class="lm-confirm-msg">${escapeHtml(message)}</div>
          ${warn ? `<div class="lm-confirm-warn">${escapeHtml(warn)}</div>` : ''}
          <div class="lm-confirm-actions">
            <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${escapeHtml(cancelLabel)}</button>
            ${extraLabel ? `<button type="button" class="lm-confirm-btn" data-action="confirm-extra">${escapeHtml(extraLabel)}</button>` : ''}
            <button type="button" class="lm-confirm-btn ${danger ? 'is-danger' : 'is-primary'}" data-action="confirm-ok">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;
      slot.classList.add('is-open');
    });
  }

  function openPromptDialog({ title = '请输入', message = '', placeholder = '', defaultValue = '', confirmLabel = '确定', cancelLabel = '取消' } = {}) {
    if (confirmResolver) closeConfirmDialog(false);
    const slot = rootEl?.querySelector('[data-lm-part="confirm-slot"]');
    if (!slot) return Promise.resolve(null);

    return new Promise((resolve) => {
      confirmResolver = resolve;
      confirmMode = 'prompt';
      slot.innerHTML = `
        <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
        <div class="lm-confirm-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <div class="lm-confirm-title">${escapeHtml(title)}</div>
          ${message ? `<div class="lm-confirm-msg">${escapeHtml(message)}</div>` : ''}
          <input type="text" class="lm-confirm-input" value="${escapeHtml(defaultValue)}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" spellcheck="false">
          <div class="lm-confirm-actions">
            <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${escapeHtml(cancelLabel)}</button>
            <button type="button" class="lm-confirm-btn is-primary" data-action="confirm-ok">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;
      slot.classList.add('is-open');
      const input = slot.querySelector('.lm-confirm-input');
      if (input) {
        input.focus();
        input.select();
        input.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); closeConfirmDialog(true); }
        });
      }
    });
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
    const choice = await openConfirmDialog({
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
            store.update({
              pickerOpen: true,
              pickerQuery: '',
              pickerFavOnly: false,
              entities,
            }, 'picker');
            // Warm the thumbnail cache so the wall doesn't flash empty
            for (const e of entities.slice(0, 60)) {
              if (!e.avatarUrl) continue;
              const img = new host.Image();
              img.decoding = 'async';
              img.src = e.avatarUrl;
            }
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
            store.update({ rememberBrowsed: next }, 'studio');
            break;
          }
          case 'toggle-confirm-char-switch':
            store.update({ confirmBeforeCharacterSwitch: !s.confirmBeforeCharacterSwitch }, 'studio');
            break;
          case 'toggle-merge-notices':
            store.update({ mergeTavernNotices: !s.mergeTavernNotices }, 'studio');
            break;
          case 'toggle-switch-timing':
            store.update({ showSwitchTiming: !s.showSwitchTiming }, 'studio');
            break;
          case 'clear-hide-tags':
            applyHiddenTags('');
            renderStudio();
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
            store.update({ hideScrollbars: nextHide }, 'studio');
            if (rootEl) rootEl.dataset.lmScrollbar = nextHide ? 'hidden' : 'visible';
            break;
          }
          case 'confirm-ok':
            closeConfirmDialog(true);
            break;
          case 'confirm-extra':
            closeConfirmDialog('extra');
            break;
          case 'confirm-cancel':
            closeConfirmDialog(false);
            break;
          case 'toggle-confirm-switch': {
            store.update({ confirmBeforeSwitch: !s.confirmBeforeSwitch }, 'studio');
            break;
          }
          case 'toggle-confirm-new-chat': {
            store.update({ confirmBeforeNewChat: !s.confirmBeforeNewChat }, 'studio');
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
              const ok = await openConfirmDialog({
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
              const ok = await openConfirmDialog({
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
              const ok = await openConfirmDialog({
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
            const choice = await openConfirmDialog({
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
            const ok = await openConfirmDialog({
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
            const ok = await openConfirmDialog({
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
              const ok = await openConfirmDialog({
                title: '切换聊天记录',
                message: `确定跳转到「${file}」吗？`,
                confirmLabel: '确认跳转',
              });
              if (!ok) break;
            }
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
          case 'delete': {
            const ok = await openConfirmDialog({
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
            studioCat = btn.dataset.cat || 'all';
            renderStudio();
            break;
          case 'set-cover-file':
            coverTargetFile = file;
            coverInputEl?.click();
            break;
          case 'set-cover-url': {
            const existing = LM.covers.get(s.ctx.key, file);
            const url = await openPromptDialog({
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
            renderStudio();
            break;
          case 'patch-remove':
            themeEngine.removePatch(btn.dataset.patchId);
            renderStudio();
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
          const ok = await openConfirmDialog({
            title: '已在此对话',
            message: `你正在「${fileName}」里，不需要重新加载。要关闭聊天记录管理界面吗？`,
            confirmLabel: '关闭界面',
            cancelLabel: '留在面板',
          });
          if (ok) close();
          return;
        }

        if (s.confirmBeforeSwitch && fileName !== s.ctx.currentChat) {
          const ok = await openConfirmDialog({
            title: '切换聊天记录',
            message: `确定跳转到「${fileName}」吗？`,
            confirmLabel: '确认跳转',
          });
          if (!ok) return;
        }

        close();
        await bridge.openChat(s.ctx, fileName);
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
      renderStudio();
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
        if (confirmResolver) { closeConfirmDialog(false); return; }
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
          void openConfirmDialog({
            title: '已在此对话',
            message: `你正在「${targetFile}」里，不需要重新加载。要关闭聊天记录管理界面吗？`,
            confirmLabel: '关闭界面',
            cancelLabel: '留在面板',
          }).then((ok) => { if (ok) close(); });
          return;
        }
        if (s.confirmBeforeSwitch && targetFile !== s.ctx.currentChat) {
          void openConfirmDialog({
            title: '切换聊天记录',
            message: `确定跳转到「${targetFile}」吗？`,
            confirmLabel: '确认跳转',
          }).then((ok) => {
            if (!ok) return;
            close();
            void bridge.openChat(s.ctx, targetFile);
          });
          return;
        }
        close();
        void bridge.openChat(s.ctx, targetFile);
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

    store.update({
      open: true,
      sessionCtx,
      ctx: viewCtx,
      entities,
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

    void LM.covers.preloadForEntity(viewCtx.key).then(() => {
      if (store.state.open) renderFeed();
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
    fileInputEl = null;
  }

  return {
    open,
    close,
    refreshChats,
    destroy,
  };
})();
