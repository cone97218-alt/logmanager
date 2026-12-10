// Flagship Theme 2: Ins-Lux — Sleek Instagram-Couture Profile Header + Single-Row Name/Toolbar + Dual Lux/Ins Mode + Pulse Drawer
LM.themes = LM.themes || {};
LM.themes.insLux = {
  id: 'ins-lux',
  name: 'Ins-Lux',
  description: '高定流光头像 · 单行极简顶栏 · 极简黑白 / 流光双韵切换',
  icon: 'fa-regular fa-gem',
  category: 'editorial',
  swatch: ['#fa7e1e', '#d62976'],
  // This pack ships its own stats board view, which the core renderer hosts
  capabilities: { statsBoard: true },
  pickerMeta: {
    eyebrow: 'SWITCH PROFILE',
    title: '切换账号',
    placeholder: '搜索账号或群组…',
    tip: '点头像即可预览 · 不会离开当前聊天',
  },
  css: `
#st-lm-root[data-lm-theme="ins-lux"][data-lm-mode="dark"] {
  --lm-ink: #f4f4f6;
  --lm-muted: rgba(244, 244, 246, 0.56);
  --lm-faint: rgba(244, 244, 246, 0.36);
  --lm-bg: #111114;
  --lm-glass: rgba(24, 24, 28, 0.9);
  --lm-drawer-bg: #111114;
  --lm-card: rgba(25, 25, 30, 0.94);
  --lm-card-solid: #111114;
  --lm-card-hover: rgba(34, 34, 40, 0.98);
  --lm-recessed: rgba(255, 255, 255, 0.055);
  --lm-pill: rgba(255, 255, 255, 0.08);
  --lm-pill-hover: rgba(255, 255, 255, 0.15);
  --lm-line: rgba(255, 255, 255, 0.09);
  --lm-line-strong: rgba(255, 255, 255, 0.2);
  --lm-solid: #f4f4f6;
  --lm-solid-ink: #111114;
}

#st-lm-root[data-lm-theme="ins-lux"][data-lm-mode="light"] {
  --lm-ink: #18181b;
  --lm-muted: rgba(24, 24, 27, 0.56);
  --lm-faint: rgba(24, 24, 27, 0.38);
  --lm-bg: #f8f7f5;
  --lm-glass: rgba(255, 255, 255, 0.9);
  --lm-drawer-bg: #faf9f7;
  --lm-card: rgba(255, 255, 255, 0.94);
  --lm-card-solid: #f8f7f5;
  --lm-card-hover: #ffffff;
  --lm-recessed: rgba(24, 24, 27, 0.045);
  --lm-pill: rgba(24, 24, 27, 0.06);
  --lm-pill-hover: rgba(24, 24, 27, 0.11);
  --lm-line: rgba(24, 24, 27, 0.09);
  --lm-line-strong: rgba(24, 24, 27, 0.2);
  --lm-solid: #18181b;
  --lm-solid-ink: #ffffff;
}

#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
  position: relative;
  padding: 14px 18px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-bottom: 1px solid var(--lm-line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 3%, transparent) 0%, transparent 100%);
  flex-shrink: 0;
}

/* Top Row: Avatar Ring + Name (ellipsis) + Single-Row Toolbar */
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
  min-width: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-identity {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 auto;
  min-width: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
  position: relative;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  padding: 2px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1.5px solid var(--lm-ink);
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring::before {
  content: "";
  position: absolute;
  inset: -42%;
  background: conic-gradient(from 0deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #d62976, #feda75);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.28s ease;
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-ring {
  border: none;
  box-shadow: 0 4px 14px rgba(214, 41, 118, 0.28);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-ring::before {
  opacity: 1;
  animation: lmSpin 8s linear infinite;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  padding: 2px;
  background: var(--lm-card-solid);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-inner img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-name-wrap {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1 1 auto;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-verified {
  font-size: 11px;
  color: var(--lm-muted);
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-verified {
  color: #0095f6;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-head-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

/* Second Row: Clean Couture 3-Column Metric Bar + Pulse Toggle */
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metrics {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 14px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-group {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  flex: 1;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  font-variant-numeric: tabular-nums;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-val {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--lm-ink);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-lbl {
  font-family: var(--lm-mono);
  font-size: 10px;
  color: var(--lm-faint);
  letter-spacing: 0.04em;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-actions .lm-icon-btn {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

/* Ins-Lux Editorial Stats Board (when Pulse button is toggled) */
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board-hero {
  border-radius: 20px;
  padding: 18px 20px 16px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 4.5%, transparent) 0%, transparent 55%), var(--lm-card);
  border: 1px solid var(--lm-line);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-board-nums {
  display: flex;
  align-items: baseline;
  gap: 22px;
  flex-wrap: wrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-big-num {
  font-size: 36px;
  font-weight: 300;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-big-unit {
  font-family: var(--lm-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--lm-muted);
  margin-left: 4px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ticks {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 36px;
  padding-top: 12px;
  border-top: 1px solid var(--lm-line);
  overflow-x: auto;
  scrollbar-width: none;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-tick-btn {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  height: 100%;
  min-width: 18px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-tick {
  width: 5px;
  min-height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--lm-ink) 24%, transparent);
  transition: height 0.26s var(--lm-ease), background 0.18s ease, transform 0.18s ease;
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-tick-btn:hover .lm-ins-tick,
#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-tick-btn.is-active .lm-ins-tick {
  background: linear-gradient(180deg, #fa7e1e, #d62976);
  transform: scaleX(1.3);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] .lm-ins-tick-btn:hover .lm-ins-tick,
#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] .lm-ins-tick-btn.is-active .lm-ins-tick {
  background: var(--lm-ink);
  transform: scaleX(1.3);
}

/* Tailored Ins-Lux Floating Cards */
#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"] {
  border-radius: 16px;
  box-shadow: 0 2px 10px -6px var(--lm-shadow);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] [data-lm-part="card"].is-pinned {
  background: linear-gradient(135deg, color-mix(in srgb, var(--lm-ink) 6%, transparent) 0%, transparent 60%), var(--lm-card);
  border-color: var(--lm-line-strong);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-pinned {
  background: linear-gradient(135deg, color-mix(in srgb, #fa7e1e 8%, transparent) 0%, color-mix(in srgb, #d62976 5%, transparent) 44%, transparent 82%), var(--lm-card);
  border-color: color-mix(in srgb, #d62976 28%, var(--lm-line-strong));
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-pinned::before {
  background: linear-gradient(180deg, #fa7e1e 0%, #d62976 62%, #962fbf 100%);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-current .lm-card-active-dot {
  color: #d62976;
}

@media (max-width: 720px) {
  #st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
    padding: 10px 12px 10px;
    gap: 9px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
    width: 36px;
    height: 36px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-name {
    font-size: 15px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-metric-group {
    gap: 12px;
  }
}

/* ── Character switcher: profile wall (avatar-first, zero rows) ── */
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-head {
  padding: 20px 18px 8px;
}
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-eyebrow {
  font-family: var(--lm-sans);
  letter-spacing: 0.22em;
  font-size: 8.5px;
}
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-title {
  font-family: var(--lm-sans);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-search {
  border-radius: 999px;
  height: 40px;
  margin: 0 18px 4px;
}
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-chips {
  padding: 6px 18px 4px;
}
#st-lm-root[data-lm-theme="ins-lux"] .lm-picker-list {
  padding: 4px 12px 10px;
}

.pk-wall {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px 8px;
  padding: 10px 4px 22px;
}

.pk-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.pk-ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 74px;
  height: 74px;
  border-radius: 50%;
  padding: 2px;
  background: var(--lm-line);
  transition: transform 0.16s var(--lm-ease);
}

.pk-cell:active .pk-ring {
  transform: scale(0.94);
}

.pk-cell.is-viewing .pk-ring {
  background: linear-gradient(135deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5);
}

.pk-cell.is-session .pk-ring {
  box-shadow: 0 0 0 2px var(--lm-ink);
}

.pk-av {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  background: var(--lm-recessed);
  border: 2px solid var(--lm-card-solid);
  color: var(--lm-faint);
  font-size: 20px;
}

.pk-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pk-name {
  max-width: 100%;
  font-size: 11px;
  font-weight: 600;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pk-meta {
  margin-top: -4px;
  font-size: 9.5px;
  color: var(--lm-faint);
}

.pk-cell.is-session .pk-meta {
  color: var(--lm-ink);
  font-weight: 700;
}
`,
  slots: {
    // Instagram-style avatar wall: no list, no rows — you recognise people by face
    renderCharacterPicker({ entities, state, escapeHtml, icons }) {
      const viewing = state.ctx?.key;
      const session = state.sessionCtx?.key;
      const cells = entities.map((e) => {
        const isViewing = e.key === viewing;
        const isSession = e.key === session;
        return `<button type="button" class="pk-cell${isViewing ? ' is-viewing' : ''}${isSession ? ' is-session' : ''}"
          data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${isViewing}">
          <span class="pk-ring"><span class="pk-av">${e.avatarUrl
            ? `<img src="${escapeHtml(e.avatarUrl)}" alt="" loading="lazy" decoding="async">`
            : icons.render(e.kind === 'group' ? 'group' : 'character')}</span></span>
          <span class="pk-name">${escapeHtml(e.name)}</span>
          <span class="pk-meta">${isSession ? '当前' : e.fav ? '已收藏' : (e.kind === 'group' ? '群组' : '角色')}</span>
        </button>`;
      }).join('');
      return `<div class="pk-wall">${cells}</div>`;
    },
    renderHero({ ctx, stats, state, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
      const isStats = state.insTab === 'stats';
      const avatarImg = ctx.avatarUrl
        ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">`
        : icons.render(ctx.isGroup ? 'group' : 'character');

      const subIcon = state.insSubMode === 'ins' ? icons.render('luxMode') : icons.render('insMode');
      const subTitle = state.insSubMode === 'ins' ? '切换至极简高定 Lux 风' : '切换至经典流光 Ins 风';
      const sizeParts = formatBytes(stats.totalBytes).split(' ');

      return `
        <div class="lm-ins-head">
          <div class="lm-ins-identity">
            <div class="lm-ins-ring">
              <div class="lm-ins-ring-inner">${avatarImg}</div>
            </div>
            <div class="lm-ins-name-wrap">
              <span class="lm-ins-profile-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
              <span class="lm-ins-verified" title="归档认证">${icons.render('verified')}</span>
            </div>
          </div>
          <div class="lm-ins-head-right">
            ${toolbarHtml}
          </div>
        </div>

        <div class="lm-ins-metrics">
          <div class="lm-ins-metric-group">
            <span class="lm-ins-metric" title="存档总数">
              <span class="lm-ins-metric-val">${stats.totalChats}</span>
              <span class="lm-ins-metric-lbl">LOGS</span>
            </span>
            <span class="lm-ins-metric" title="累计消息">
              <span class="lm-ins-metric-val">${formatCompactNumber(stats.totalMessages)}</span>
              <span class="lm-ins-metric-lbl">MSG</span>
            </span>
            <span class="lm-ins-metric" title="占用体积">
              <span class="lm-ins-metric-val">${escapeHtml(sizeParts[0])}</span>
              <span class="lm-ins-metric-lbl">${escapeHtml(sizeParts[1] || 'B')}</span>
            </span>
          </div>
          <div class="lm-ins-metric-actions">
            <button type="button" class="lm-icon-btn ${isStats ? 'is-active' : ''}" data-action="ins-story-stats" title="切换归档脉搏看板" aria-label="切换归档脉搏看板">${icons.render('statsPulse')}</button>
            <button type="button" class="lm-icon-btn" data-action="ins-toggle-sub" title="${subTitle}" aria-label="${subTitle}">${subIcon}</button>
          </div>
        </div>
      `;
    },
  },
};
