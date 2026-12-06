// Flagship Theme 3: X / Twitter Timeline — Authentic social profile banner + tweet-style archive feed
LM.themes = LM.themes || {};
LM.themes.xTimeline = {
  id: 'x-timeline',
  name: 'X Timeline',
  description: '仿推特 / X 信息流 · 横幅主页头图 · 推文卡片与互动栏',
  icon: 'fa-solid fa-hashtag',
  timelineVariant: 'tabs',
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

/* Hide redundant pill filter chips in controls — X uses native Profile Tabs in Hero */
#st-lm-root[data-lm-theme="x-timeline"] .lm-filter-chips {
  display: none;
}

/* Authentic Twitter/X Profile Tabs (Posts / Pinned / Long) */
#st-lm-root[data-lm-theme="x-timeline"] .lm-x-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 6px -16px -12px;
  border-top: 1px solid var(--lm-line);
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
  font-weight: 700;
}

#st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab.is-active::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 52px;
  height: 3.5px;
  border-radius: 999px;
  background: var(--lm-x-blue);
}

#st-lm-root[data-lm-theme="x-timeline"] .lm-x-tab-n {
  font-family: var(--lm-mono);
  font-size: 10.5px;
  opacity: 0.7;
}

#st-lm-root[data-lm-theme="x-timeline"] .lm-search-box:focus-within {
  border-color: var(--lm-x-blue);
  background: var(--lm-bg);
  box-shadow: 0 0 0 1px var(--lm-x-blue);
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
`,
  slots: {
    renderHero({ ctx, stats, state, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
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
          <div class="lm-x-tabs" role="tablist">
            <button type="button" class="lm-x-tab ${state.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">Posts <span class="lm-x-tab-n">${stats.totalChats}</span></button>
            <button type="button" class="lm-x-tab ${state.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Highlights <span class="lm-x-tab-n">${stats.pinnedCount}</span></button>
            <button type="button" class="lm-x-tab ${state.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">Articles <span class="lm-x-tab-n">${stats.longCount}</span></button>
          </div>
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
          <div class="lm-x-tweet">
            <div class="lm-x-tweet-left">
              <div class="lm-x-tweet-ava">
                ${ctx.avatarUrl ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">` : icons.render('character')}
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
