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
  css: `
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
