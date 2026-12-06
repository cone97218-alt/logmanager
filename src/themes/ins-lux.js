// Flagship Theme 2: Ins-Lux — Compact couture header with conic-gradient avatar halo, floating cards & sunset pin glow
LM.themes = LM.themes || {};
LM.themes.insLux = {
  id: 'ins-lux',
  name: 'Ins-Lux',
  description: '高定环形头像流光 · 悬浮卡片与置顶渐变灯条 · 高效紧凑',
  icon: 'fa-solid fa-circle-half-stroke',
  css: `
#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="hero"] {
  position: relative;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-bottom: 1px solid var(--lm-line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--lm-ink) 4%, transparent) 0%, transparent 100%);
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-identity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ring {
  position: relative;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  padding: 2.5px;
  flex-shrink: 0;
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(214, 41, 118, 0.22);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ring::before {
  content: "";
  position: absolute;
  inset: -38%;
  background: conic-gradient(from 0deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #d62976, #feda75);
  animation: lmSpin 9s linear infinite;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ava {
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

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-ava img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-lux-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--lm-mono);
  font-size: 11px;
  color: var(--lm-muted);
  font-variant-numeric: tabular-nums;
}

#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="timeline"] {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  height: 22px;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn {
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  width: 10px;
  height: 22px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-bar {
  width: 4px;
  min-height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--lm-ink) 22%, transparent);
  transition: height 0.25s var(--lm-ease), background 0.16s ease, transform 0.16s ease;
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn:hover .lm-pulse-bar {
  background: color-mix(in srgb, var(--lm-ink) 56%, transparent);
  transform: scaleX(1.25);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-btn.is-active .lm-pulse-bar {
  background: linear-gradient(180deg, #fa7e1e, #d62976);
  transform: scaleX(1.3);
}

#st-lm-root[data-lm-theme="ins-lux"] .lm-pulse-lbl {
  display: none;
}

/* Floating Pinned Cards with Sunset Accent */
#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"] {
  border-radius: 16px;
}

#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-pinned {
  background:
    linear-gradient(135deg, color-mix(in srgb, #fa7e1e 8.5%, transparent) 0%, color-mix(in srgb, #d62976 5.5%, transparent) 44%, transparent 82%),
    var(--lm-card);
  border-color: color-mix(in srgb, #d62976 28%, var(--lm-line-strong));
}

#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-pinned::before {
  background: linear-gradient(180deg, #fa7e1e 0%, #d62976 62%, #962fbf 100%);
}

#st-lm-root[data-lm-theme="ins-lux"] [data-lm-part="card"].is-current .lm-card-active-dot {
  color: #d62976;
}
`,
  // Demonstrates Level 2 Slot Override: custom compact couture Hero structure!
  slots: {
    renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber, icons }) {
      const avatarHtml = ctx.avatarUrl
        ? `<img src="${escapeHtml(ctx.avatarUrl)}" alt="">`
        : icons.render(ctx.isGroup ? 'group' : 'character');
      return `
        <div class="lm-lux-row">
          <div class="lm-lux-identity">
            <div class="lm-lux-ring">
              <div class="lm-lux-ava">${avatarHtml}</div>
            </div>
            <div class="lm-lux-meta">
              <div class="lm-lux-name">${escapeHtml(ctx.name)}</div>
              <div class="lm-lux-stats">
                <span>${icons.render('filterAll')} ${stats.totalChats}</span>
                <span>${icons.render('messages')} ${formatCompactNumber(stats.totalMessages)}</span>
                <span>${icons.render('fileSize')} ${formatBytes(stats.totalBytes)}</span>
              </div>
            </div>
          </div>
          ${toolbarHtml}
        </div>
        ${buckets.length > 1 ? `<div class="lm-lux-row">${timelineHtml}</div>` : ''}
      `;
    },
  },
};
