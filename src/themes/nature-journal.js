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
