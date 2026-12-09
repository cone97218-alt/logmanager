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
