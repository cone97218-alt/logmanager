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
