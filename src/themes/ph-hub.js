// Flagship Theme 4: ChatHub (PH) — Iconic Pitch-Black & Amber-Orange Video Platform Aesthetic
LM.themes = LM.themes || {};
LM.themes.phHub = {
  id: 'ph-hub',
  name: 'ChatHub',
  description: '经典黑橙视频站风 · 缩略图进度条卡片 · 沉浸暗夜高对比',
  icon: 'fa-solid fa-play',
  category: 'app',
  swatch: ['#111111', '#ff9000'],
  timelineVariant: 'tabs',
  pickerMeta: {
    eyebrow: 'CHANNELS',
    title: '切换频道',
    placeholder: '搜索频道或创作者…',
    tip: '点选只切换浏览 · 不会离开当前聊天',
  },
  css: `
/* ── Character switcher: channel grid (16:9 thumbnails) ── */
#st-lm-root[data-lm-theme="ph-hub"] .lm-picker-head { padding: 16px 16px 6px; }
#st-lm-root[data-lm-theme="ph-hub"] .lm-picker-eyebrow { color: var(--lm-accent); letter-spacing: 0.2em; }
#st-lm-root[data-lm-theme="ph-hub"] .lm-picker-title {
  font-family: var(--lm-sans); font-size: 20px; font-weight: 800; letter-spacing: -0.02em;
}
#st-lm-root[data-lm-theme="ph-hub"] .lm-picker-search {
  border-radius: 10px; height: 38px; margin: 0 16px 6px; background: var(--lm-recessed);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-picker-list { padding: 2px 10px 10px; }

.pk-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px; padding: 8px 2px 18px;
}
.pk-cell {
  display: flex; flex-direction: column; gap: 7px; padding: 0; border: none; background: none; text-align: left; cursor: pointer;
}
.pk-thumb {
  position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 8px;
  background-color: var(--lm-recessed); background-size: cover; background-position: 50% 22%;
  overflow: hidden; border: 1px solid var(--lm-line);
}
.pk-cell.is-viewing .pk-thumb {
  border-color: var(--lm-accent); box-shadow: 0 0 0 2px rgba(255, 144, 0, 0.22);
}
.pk-dur {
  position: absolute; right: 5px; bottom: 5px; padding: 1px 5px; border-radius: 3px;
  background: rgba(0, 0, 0, 0.78); color: #fff; font-family: var(--lm-mono);
  font-size: 8.5px; letter-spacing: 0.04em;
}
.pk-cell.is-viewing .pk-dur { background: var(--lm-accent); color: #141414; font-weight: 700; }
.pk-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0 2px; }
.pk-name {
  font-size: 12.5px; font-weight: 700; color: var(--lm-ink); line-height: 1.3;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.pk-sub { font-size: 10px; color: var(--lm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#st-lm-root[data-lm-theme="ph-hub"] {
  --lm-accent: #ff9000;
  --lm-solid: #ff9000;
  --lm-solid-ink: #000000;
  --lm-radius-shell: 12px;
  --lm-radius-card: 8px;
}

#st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="dark"] {
  --lm-ink: #f5f5f5;
  --lm-muted: #a3a3a3;
  --lm-faint: #737373;
  --lm-bg: #0b0b0b;
  --lm-glass: #151515;
  --lm-drawer-bg: #111111;
  --lm-card: #161616;
  --lm-card-solid: #0f0f0f;
  --lm-card-hover: #1f1f1f;
  --lm-recessed: #1c1c1c;
  --lm-pill: rgba(255, 255, 255, 0.08);
  --lm-pill-hover: rgba(255, 255, 255, 0.14);
  --lm-line: rgba(255, 255, 255, 0.09);
  --lm-line-strong: rgba(255, 144, 0, 0.42);
}

#st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="light"] {
  --lm-ink: #141414;
  --lm-muted: #555555;
  --lm-faint: #7a7a7a;
  --lm-bg: #f6f5f2;
  --lm-glass: #ffffff;
  --lm-drawer-bg: #ffffff;
  --lm-card: #ffffff;
  --lm-card-solid: #f6f5f2;
  --lm-card-hover: #fffbf4;
  --lm-recessed: #eceae5;
  --lm-pill: rgba(20, 20, 20, 0.06);
  --lm-pill-hover: rgba(20, 20, 20, 0.11);
  --lm-line: rgba(20, 20, 20, 0.09);
  --lm-line-strong: rgba(255, 144, 0, 0.55);
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="shell"] {
  background: var(--lm-bg);
  border: 1px solid rgba(255, 144, 0, 0.28);
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="hero"] {
  padding: 12px 16px;
  border-bottom: 2px solid var(--lm-line);
  background: var(--lm-card-solid);
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ph-hub"][data-lm-mode="dark"] [data-lm-part="hero"] {
  background: #000000;
}

/* Native Video-Site Controls: Dark Search + Orange Search Button + Category Strip */
#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="controls"] {
  padding: 8px 14px;
  gap: 8px;
  flex-direction: column;
  align-items: stretch;
  background: var(--lm-card-solid);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-bar {
  display: flex;
  align-items: stretch;
  height: 36px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-bar .lm-search-input {
  padding: 0 12px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-search-go {
  width: 44px;
  border: none;
  background: #ff9000;
  color: #000000;
  font-size: 14px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cats::-webkit-scrollbar {
  display: none;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat {
  height: 28px;
  padding: 0 11px;
  border-radius: 4px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  color: var(--lm-muted);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-cat.is-active {
  background: #ff9000;
  color: #000000;
  border-color: #ff9000;
}

/* Authentic 16:9 Full-Width Mobile Video Feed Card */
#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-card-inner {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 8;
  max-height: 158px;
  flex-shrink: 0;
  background: #050505;
  overflow: hidden;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-info-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ch-ava {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 1.5px solid #ff9000;
  background: #1a1a1a;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ch-ava img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Video Player Chapter Scrubber Bar (fixed-width chapter segments, never over-stretches on few dates) */
#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-scrubber {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  padding: 6px 8px 5px;
  border-radius: 6px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  overflow-x: auto;
  scrollbar-width: none;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-scrubber::-webkit-scrollbar {
  display: none;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap {
  flex: 0 0 46px;
  width: 46px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-heat {
  height: 16px;
  display: flex;
  align-items: flex-end;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-heat-fill {
  width: 100%;
  min-height: 3px;
  border-radius: 2px 2px 0 0;
  background: rgba(255, 144, 0, 0.28);
  transition: background-color 0.16s ease;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap:hover .lm-ph-heat-fill {
  background: rgba(255, 144, 0, 0.65);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-heat-fill {
  background: #ff9000;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-track {
  position: relative;
  height: 4px;
  border-radius: 2px;
  background: var(--lm-line);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-track {
  background: #ff9000;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-track::after {
  content: "";
  position: absolute;
  right: -3px;
  top: 50%;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #ff9000;
  border: 1.5px solid #000;
  transform: translateY(-50%);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-ts {
  font-family: var(--lm-mono);
  font-size: 8.5px;
  color: var(--lm-faint);
  text-align: center;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-chap.is-active .lm-ph-ts {
  color: #ff9000;
  font-weight: 700;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-brand {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-word {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  background: #ff9000;
  color: #000000;
  font-size: 15px;
  font-weight: 900;
  letter-spacing: -0.02em;
  line-height: 1.1;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-subbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: var(--lm-mono);
  font-size: 11px;
  color: #a3a3a3;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(255, 144, 0, 0.16);
  color: #ff9000;
  font-weight: 700;
  font-size: 10px;
}

/* Video Card Style */
#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"] {
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
  background: var(--lm-card);
  border: 1px solid var(--lm-line);
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"]:hover {
  border-color: rgba(255, 144, 0, 0.55);
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"].is-pinned::before {
  background: #ff9000;
  z-index: 3;
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="feed"].is-grid .lm-ph-thumb {
  aspect-ratio: 16 / 10;
  max-height: 112px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
  opacity: 0.78;
  transition: transform 0.35s var(--lm-ease), opacity 0.2s ease;
}

#st-lm-root[data-lm-theme="ph-hub"] [data-lm-part="card"]:hover .lm-ph-thumb img {
  transform: scale(1.06);
  opacity: 0.96;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-duration {
  position: absolute;
  right: 5px;
  bottom: 6px;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.86);
  color: #fff;
  font-family: var(--lm-mono);
  font-size: 9.5px;
  font-weight: 700;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-hd {
  position: absolute;
  left: 5px;
  top: 5px;
  padding: 1px 5px;
  border-radius: 3px;
  background: #ff9000;
  color: #000;
  font-family: var(--lm-mono);
  font-size: 8.5px;
  font-weight: 900;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.16);
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-progress > span {
  display: block;
  height: 100%;
  background: #ff9000;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-info {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
}

#st-lm-root[data-lm-theme="ph-hub"] .lm-ph-channel {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  font-weight: 700;
  color: #ff9000;
}

@media (max-width: 720px) {
  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-thumb {
    width: 100%;
    aspect-ratio: 16 / 9;
    max-height: 186px;
  }
  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-word {
    font-size: 16px;
  }
  #st-lm-root[data-lm-theme="ph-hub"] .lm-ph-badge {
    font-size: 13px;
  }
}
`,
  slots: {
    // Hub-style channel grid: 16:9 stills with a duration-style corner badge
    renderCharacterPicker({ entities, state, escapeHtml }) {
      const viewing = state.ctx?.key;
      const session = state.sessionCtx?.key;
      const cells = entities.map((e) => {
        const isSession = e.key === session;
        const sub = e.kind === 'group'
          ? `${e.memberCount || 0} 位成员`
          : (e.lastChat ? `最近 · ${e.lastChat}` : '角色频道');
        const bg = e.avatarUrl ? ` style="background-image:url('${escapeHtml(e.avatarUrl)}')"` : '';
        return `<button type="button" class="pk-cell${e.key === viewing ? ' is-viewing' : ''}"
          data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
          <span class="pk-thumb"${bg}><span class="pk-dur">${isSession ? '当前' : (e.kind === 'group' ? 'GROUP' : 'CH')}</span></span>
          <span class="pk-meta">
            <span class="pk-name">${escapeHtml(e.name)}</span>
            <span class="pk-sub">${escapeHtml(sub)}</span>
          </span>
        </button>`;
      }).join('');
      return `<div class="pk-grid">${cells}</div>`;
    },
    renderControls({ state: s, stats, sortInfo, escapeHtml, icons }) {
      return `
        <div class="lm-ph-search-bar">
          <input type="text" class="lm-search-input" value="${escapeHtml(s.query)}" placeholder="${s.deepSearch ? 'Search all video transcripts…' : 'Search videos…'}" autocomplete="off" spellcheck="false">
          ${s.query ? `<button type="button" class="lm-icon-btn" data-action="clear-search" style="align-self:center;margin-right:4px">${icons.render('clear')}</button>` : ''}
          <button type="button" class="lm-ph-search-go" data-action="toggle-deep" title="${s.deepSearch ? '当前：全文搜索（点击切回标题）' : '切换全文搜索'}">${icons.render(s.deepSearch ? 'deepSearch' : 'search')}</button>
        </div>
        <div class="lm-ph-cats">
          <div class="lm-ph-cat-group">
            <button type="button" class="lm-ph-cat ${s.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">All (${stats.totalChats})</button>
            <button type="button" class="lm-ph-cat ${s.filter === 'pinned' ? 'is-active' : ''}" data-action="filter" data-filter="pinned">Favorites (${stats.pinnedCount})</button>
            <button type="button" class="lm-ph-cat ${s.filter === 'long' ? 'is-active' : ''}" data-action="filter" data-filter="long">4K Long (${stats.longCount})</button>
          </div>
          <div class="lm-ph-cat-group">
            <button type="button" class="lm-icon-btn" data-action="cycle-sort" title="${sortInfo.title}">${icons.render(sortInfo.icon)}</button>
            <button type="button" class="lm-icon-btn ${s.layout === 'grid' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'grid' ? 'list' : 'grid'}" title="${s.layout === 'grid' ? '当前：双列网格（点击切回列表）' : '当前：单列列表（点击切换网格）'}">${icons.render(s.layout === 'grid' ? 'viewGrid' : 'viewList')}</button>
            <button type="button" class="lm-icon-btn ${s.layout === 'split' ? 'is-active' : ''}" data-action="layout" data-layout="${s.layout === 'split' ? 'list' : 'split'}" title="切换速览模式">${icons.render('viewSplit')}</button>
          </div>
        </div>
      `;
    },
    renderTimeline({ buckets, activeKey, escapeHtml }) {
      if (!buckets.length) return '';
      const segs = buckets.map((b) => {
        const h = Math.max(3, Math.round(3 + b.ratio * 13));
        const active = activeKey === b.key;
        return `
          <button type="button" class="lm-ph-chap ${active ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} videos (${b.messages} msg)">
            <span class="lm-ph-heat"><span class="lm-ph-heat-fill" style="height:${h}px"></span></span>
            <span class="lm-ph-track"></span>
            <span class="lm-ph-ts">${escapeHtml(b.label)}</span>
          </button>
        `;
      }).join('');
      return `<div class="lm-ph-scrubber" aria-label="Chapter Scrubber">${segs}</div>`;
    },
    renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
      return `
        <div class="lm-ph-top">
          <div class="lm-ph-brand">
            <span class="lm-ph-word" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
            <span class="lm-ph-badge">Hub</span>
          </div>
          ${toolbarHtml}
        </div>
        <div class="lm-ph-subbar">
          <span class="lm-ph-tag-pill">${icons.render('verified')} VERIFIED CHANNEL</span>
          <span>${stats.totalChats} VIDEOS · ${formatCompactNumber(stats.totalMessages)} MSG · ${escapeHtml(formatBytes(stats.totalBytes))}</span>
        </div>
        ${buckets.length > 1 ? timelineHtml : ''}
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

      const pct = Math.min(100, Math.max(12, Math.round((item.messageCount / 120) * 100)));
      const titleHtml = isEditing
        ? `<input type="text" class="lm-inline-input" data-inline-rename="${escapeHtml(item.fileName)}" value="${escapeHtml(item.fileName)}">`
        : `<span class="lm-card-title" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</span>`;

      return `
        <article data-lm-part="card" class="${classes}" data-file="${escapeHtml(item.fileName)}" data-idx="${idx}">
          <div class="lm-ph-card-inner">
            <div class="lm-ph-thumb">
              ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="">` : ''}
              ${isCurrent ? '<span class="lm-ph-hd">LIVE</span>' : (item.messageCount >= 50 ? '<span class="lm-ph-hd">4K</span>' : '')}
              <span class="lm-ph-duration">${item.messageCount} MSG</span>
              <span class="lm-ph-progress"><span style="width:${pct}%"></span></span>
            </div>
            <div class="lm-ph-info-row">
              ${ctx.avatarUrl ? `<div class="lm-ph-ch-ava"><img src="${escapeHtml(ctx.avatarUrl)}" alt=""></div>` : ''}
              <div class="lm-ph-info" style="padding:0">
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
                <div class="lm-card-meta">
                  <span class="lm-ph-channel">${escapeHtml(ctx.name)}</span>
                  <span>${escapeHtml(item.fileSizeStr)}</span>
                  <span>${escapeHtml(formatCompactDate(item.timestamp))}</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    },
  },
};
