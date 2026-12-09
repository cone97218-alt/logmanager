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
