// Flagship Theme 5: Cyber Deck — Tactical Neural Archive HUD with neon cyan/crimson accents & indexed memory shards
LM.themes = LM.themes || {};
LM.themes.cyberDeck = {
  id: 'cyber-deck',
  name: 'Cyber Deck',
  description: '赛博神经终端 · 荧光青/猩红 HUD · 记忆碎片编号索引',
  icon: 'fa-solid fa-terminal',
  css: `
#st-lm-root[data-lm-theme="cyber-deck"] {
  --lm-ink: #e2f6ff;
  --lm-muted: #7aa3b8;
  --lm-faint: #4c6b7c;
  --lm-accent: #00f0ff;
  --lm-bg: #070b11;
  --lm-glass: #0c131d;
  --lm-drawer-bg: #090e16;
  --lm-card: #0c131e;
  --lm-card-solid: #080d14;
  --lm-card-hover: #111c2b;
  --lm-recessed: #0b111b;
  --lm-pill: rgba(0, 240, 255, 0.08);
  --lm-pill-hover: rgba(0, 240, 255, 0.16);
  --lm-line: rgba(0, 240, 255, 0.16);
  --lm-line-strong: rgba(0, 240, 255, 0.42);
  --lm-solid: #00f0ff;
  --lm-solid-ink: #041016;
  --lm-radius-shell: 8px;
  --lm-radius-card: 4px;
}

#st-lm-root[data-lm-theme="cyber-deck"] [data-lm-part="shell"] {
  background:
    repeating-linear-gradient(0deg, rgba(0, 240, 255, 0.025) 0px, rgba(0, 240, 255, 0.025) 1px, transparent 1px, transparent 3px),
    #070b11;
  border: 1px solid rgba(0, 240, 255, 0.35);
  box-shadow: 0 0 36px rgba(0, 240, 255, 0.12), inset 0 0 24px rgba(0, 240, 255, 0.04);
}

#st-lm-root[data-lm-theme="cyber-deck"] [data-lm-part="hero"] {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(0, 240, 255, 0.24);
  background: linear-gradient(90deg, rgba(0, 240, 255, 0.08) 0%, transparent 55%, rgba(255, 42, 109, 0.07) 100%);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 8px;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-title-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-sys {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  color: #00f0ff;
  text-transform: uppercase;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-name {
  font-family: var(--lm-mono);
  font-size: 17px;
  font-weight: 700;
  color: #e2f6ff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-hud {
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: #7aa3b8;
  flex-wrap: wrap;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-hud strong {
  color: #00f0ff;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-cy-hud .lm-cy-warn {
  color: #ff2a6d;
}

#st-lm-root[data-lm-theme="cyber-deck"] [data-lm-part="card"] {
  border-radius: 4px;
  border-left: 3px solid rgba(0, 240, 255, 0.25);
}

#st-lm-root[data-lm-theme="cyber-deck"] [data-lm-part="card"].is-current {
  border-left-color: #00f0ff;
  box-shadow: inset 0 0 18px rgba(0, 240, 255, 0.08);
}

#st-lm-root[data-lm-theme="cyber-deck"] [data-lm-part="card"].is-pinned::before {
  background: #ff2a6d;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-card-title {
  font-family: var(--lm-mono);
  font-size: 13px;
}

#st-lm-root[data-lm-theme="cyber-deck"] .lm-card-active-dot {
  color: #00f0ff;
}
`,
  slots: {
    renderHero({ ctx, stats, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber }) {
      return `
        <div class="lm-cy-top">
          <div class="lm-cy-title-wrap">
            <span class="lm-cy-sys">SYS://NEURAL_ARCHIVE // READY</span>
            <span class="lm-cy-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
          </div>
          ${toolbarHtml}
        </div>
        <div class="lm-cy-hud">
          <span>SHARDS: <strong>${String(stats.totalChats).padStart(2, '0')}</strong></span>
          <span>PACKETS: <strong>${formatCompactNumber(stats.totalMessages)}</strong></span>
          <span>MEM: <strong>${escapeHtml(formatBytes(stats.totalBytes))}</strong></span>
          <span>PIN: <strong class="lm-cy-warn">${stats.pinnedCount}</strong></span>
        </div>
      `;
    },
  },
};
