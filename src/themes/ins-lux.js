// Flagship Theme 2: Ins-Lux — Full Story Highlights Bar + Dual Sub-Mode (Lux Couture / Ins Glow) + Editorial Stats Board
LM.themes = LM.themes || {};
LM.themes.insLux = {
  id: 'ins-lux',
  name: 'Ins-Lux',
  description: 'Story 环形高亮栏 · 极简高定 / 流光双韵切换 · 归档脉搏看板',
  icon: 'fa-regular fa-gem',
  css: `
#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
  position: relative;
  padding: 10px 18px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-bottom: 1px solid var(--lm-line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 3.5%, transparent) 0%, transparent 100%);
  flex-shrink: 0;
}

/* Horizontal Story / Highlight Strip */
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-stories {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  overflow-x: auto;
  padding: 24px 4px 4px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10px, #000 calc(100% - 10px), transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 10px, #000 calc(100% - 10px), transparent 100%);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-stories::-webkit-scrollbar {
  display: none;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 60px;
  flex: 0 0 auto;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  user-select: none;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-avatar-box {
  position: relative;
  width: 54px;
  height: 54px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-note {
  position: absolute;
  bottom: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%) translateY(3px) scale(0.94);
  max-width: 74px;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--lm-card-solid) 92%, var(--lm-ink) 6%);
  border: 1px solid var(--lm-line-strong);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.14);
  color: var(--lm-ink);
  font-family: var(--lm-mono);
  font-size: 9px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  pointer-events: none;
  z-index: 3;
  transition: opacity 0.2s ease, transform 0.24s var(--lm-ease);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-active .lm-ins-note,
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-stats .lm-ins-note {
  opacity: 1;
  transform: translateX(-50%) translateY(0) scale(1);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
  position: relative;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  padding: 2px;
  overflow: hidden;
  border: 1px solid var(--lm-line-strong);
  background: transparent;
  transition: border-color 0.22s ease, box-shadow 0.25s ease;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring::before {
  content: "";
  position: absolute;
  inset: -40%;
  background: conic-gradient(from 0deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #d62976, #feda75);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.28s ease;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-active .lm-ins-ring {
  border: 1.5px solid var(--lm-ink);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--lm-ink) 8%, transparent);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-ring {
  border: none;
  background-color: color-mix(in srgb, var(--lm-ink) 14%, transparent);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-story.is-active .lm-ins-ring {
  border: none;
  box-shadow: 0 6px 18px rgba(214, 41, 118, 0.34);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-story.is-active .lm-ins-ring::before {
  opacity: 1;
  animation: lmSpin 7s linear infinite;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  padding: 2px;
  background: var(--lm-bg);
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

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring-glyph {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--lm-recessed);
  color: var(--lm-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  transition: color 0.18s ease, background-color 0.18s ease, transform 0.24s var(--lm-ease);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-active .lm-ins-ring-glyph {
  background: var(--lm-pill-hover);
  color: var(--lm-ink);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story:hover .lm-ins-ring-glyph {
  color: var(--lm-ink);
  transform: scale(1.06);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-badge {
  position: absolute;
  right: -2px;
  bottom: -2px;
  z-index: 2;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--lm-card-solid);
  border: 1px solid var(--lm-line-strong);
  color: var(--lm-ink);
  font-family: var(--lm-mono);
  font-size: 9px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-active .lm-ins-badge {
  background: var(--lm-solid);
  border-color: var(--lm-solid);
  color: var(--lm-solid-ink);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-story.is-active .lm-ins-badge {
  background: linear-gradient(135deg, #fa7e1e, #d62976);
  border-color: rgba(255, 255, 255, 0.35);
  color: #fff;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-label {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--lm-muted);
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story.is-active .lm-ins-label {
  color: var(--lm-ink);
  font-weight: 600;
}

/* Profile Bar below Story Strip */
#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-left {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-name {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-verified {
  font-size: 12px;
  color: var(--lm-muted);
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] .lm-ins-verified {
  color: #0095f6;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-stat {
  font-family: var(--lm-mono);
  font-size: 11px;
  color: var(--lm-faint);
  font-variant-numeric: tabular-nums;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-ins-profile-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Ins-Lux Editorial Stats Board (when Pulse Story is active) */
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

/* Tailored Ins-Lux Cards */
#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"] {
  border-radius: 16px;
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="lux"] [data-lm-part="card"].is-pinned {
  background: linear-gradient(135deg, color-mix(in srgb, var(--lm-ink) 7%, transparent) 0%, transparent 60%), var(--lm-card);
  border-color: var(--lm-line-strong);
}

#st-lm-root[data-lm-theme="ins-lux"][data-ins-sub="ins"] [data-lm-part="card"].is-pinned {
  background: linear-gradient(135deg, color-mix(in srgb, #fa7e1e 9%, transparent) 0%, color-mix(in srgb, #d62976 6%, transparent) 44%, transparent 82%), var(--lm-card);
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
    padding: 6px 12px 10px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-stories {
    gap: 10px;
    padding: 22px 2px 4px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-story {
    width: 54px;
  }
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-avatar-box,
  #st-lm-root[data-lm-theme="ins-lux"] .lm-ins-ring {
    width: 48px;
    height: 48px;
  }
}
`,
  slots: {
    renderHero({ ctx, stats, buckets, state, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
      const isStats = state.insTab === 'stats';
      const activeAll = !isStats && state.filter === 'all' && !state.timelineBucket;
      const activePinned = !isStats && state.filter === 'pinned' && !state.timelineBucket;
      const activeLong = !isStats && state.filter === 'long' && !state.timelineBucket;

      const avatarImg = ctx.avatarUrl
        ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">`
        : `<span class="lm-ins-ring-glyph">${icons.render(ctx.isGroup ? 'group' : 'character')}</span>`;

      const dateStories = buckets.slice(-6).reverse().map((b) => {
        const isActive = !isStats && state.timelineBucket === b.key;
        return `
          <button type="button" class="lm-ins-story ${isActive ? 'is-active' : ''}" data-action="ins-story-bucket" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 档">
            <div class="lm-ins-avatar-box">
              <div class="lm-ins-note">${b.messages} msg</div>
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">
                  <span class="lm-ins-ring-glyph">${icons.render('calendar')}</span>
                </div>
              </div>
              <span class="lm-ins-badge">${b.count}</span>
            </div>
            <span class="lm-ins-label">${escapeHtml(b.label)}</span>
          </button>
        `;
      }).join('');

      const subIcon = state.insSubMode === 'ins' ? icons.render('luxMode') : icons.render('insMode');
      const subTitle = state.insSubMode === 'ins' ? '切换至极简高定 Lux 风' : '切换至经典流光 Ins 风';

      return `
        <div class="lm-ins-stories" aria-label="归档精选">
          <button type="button" class="lm-ins-story is-stats ${isStats ? 'is-active' : ''}" data-action="ins-story-stats" title="归档脉搏与统计">
            <div class="lm-ins-avatar-box">
              <div class="lm-ins-note">${escapeHtml(formatBytes(stats.totalBytes))}</div>
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">
                  <span class="lm-ins-ring-glyph">${icons.render('statsPulse')}</span>
                </div>
              </div>
              <span class="lm-ins-badge">${formatCompactNumber(stats.totalMessages)}</span>
            </div>
            <span class="lm-ins-label">脉搏</span>
          </button>

          <button type="button" class="lm-ins-story ${activeAll ? 'is-active' : ''}" data-action="ins-story-filter" data-filter="all" title="全部存档">
            <div class="lm-ins-avatar-box">
              <div class="lm-ins-note">${stats.totalChats} 档</div>
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">${avatarImg}</div>
              </div>
              <span class="lm-ins-badge">${stats.totalChats}</span>
            </div>
            <span class="lm-ins-label">全部</span>
          </button>

          <button type="button" class="lm-ins-story ${activePinned ? 'is-active' : ''}" data-action="ins-story-filter" data-filter="pinned" title="已置顶">
            <div class="lm-ins-avatar-box">
              <div class="lm-ins-note">置顶</div>
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">
                  <span class="lm-ins-ring-glyph">${icons.render('filterPinned')}</span>
                </div>
              </div>
              <span class="lm-ins-badge">${stats.pinnedCount}</span>
            </div>
            <span class="lm-ins-label">置顶</span>
          </button>

          <button type="button" class="lm-ins-story ${activeLong ? 'is-active' : ''}" data-action="ins-story-filter" data-filter="long" title="长对话 (≥50条)">
            <div class="lm-ins-avatar-box">
              <div class="lm-ins-note">≥50</div>
              <div class="lm-ins-ring">
                <div class="lm-ins-ring-inner">
                  <span class="lm-ins-ring-glyph">${icons.render('filterLong')}</span>
                </div>
              </div>
              <span class="lm-ins-badge">${stats.longCount}</span>
            </div>
            <span class="lm-ins-label">长篇</span>
          </button>

          ${dateStories}
        </div>

        <div class="lm-ins-profile-bar">
          <div class="lm-ins-profile-left">
            <span class="lm-ins-profile-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
            <span class="lm-ins-verified" title="归档认证">${icons.render('verified')}</span>
            <span class="lm-ins-profile-stat">${stats.totalChats} · ${formatCompactNumber(stats.totalMessages)}</span>
          </div>
          <div class="lm-ins-profile-right">
            <button type="button" class="lm-icon-btn" data-action="ins-toggle-sub" title="${subTitle}" aria-label="${subTitle}">${subIcon}</button>
            ${toolbarHtml}
          </div>
        </div>
      `;
    },
  },
};
