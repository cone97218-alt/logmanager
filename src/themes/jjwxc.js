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
