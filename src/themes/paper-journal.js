// Flagship Theme 6: Paper Journal — Warm Cream Parchment, Espresso Serif Typography & Wax-Seal Crimson Accents
LM.themes = LM.themes || {};
LM.themes.paperJournal = {
  id: 'paper-journal',
  name: 'Paper Journal',
  description: '复古手账信笺 · 暖纸墨香衬线体 · 火漆红书签印记',
  icon: 'fa-solid fa-book-open',
  css: `
#st-lm-root[data-lm-theme="paper-journal"] {
  --lm-ink: #2c221b;
  --lm-muted: #6c5b4c;
  --lm-faint: #9b8876;
  --lm-accent: #9e3a32;
  --lm-bg: #f6f1e7;
  --lm-glass: #fbf8f1;
  --lm-drawer-bg: #f8f3e9;
  --lm-card: #fcf9f2;
  --lm-card-solid: #f6f1e7;
  --lm-card-hover: #fffdf8;
  --lm-recessed: #efe8da;
  --lm-pill: rgba(44, 34, 27, 0.06);
  --lm-pill-hover: rgba(44, 34, 27, 0.12);
  --lm-line: rgba(44, 34, 27, 0.11);
  --lm-line-strong: rgba(44, 34, 27, 0.24);
  --lm-solid: #9e3a32;
  --lm-solid-ink: #fdf9f3;
  --lm-radius-shell: 22px;
  --lm-radius-card: 12px;
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="shell"] {
  background:
    radial-gradient(rgba(44, 34, 27, 0.055) 1px, transparent 0),
    #f6f1e7;
  background-size: 18px 18px;
  border: 1px solid rgba(44, 34, 27, 0.18);
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="hero"] {
  padding: 14px 18px 12px;
  border-bottom: 1px double rgba(44, 34, 27, 0.22);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-title-block {
  min-width: 0;
  flex: 1;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-vol {
  font-family: var(--lm-serif);
  font-style: italic;
  font-size: 11px;
  color: #9e3a32;
  letter-spacing: 0.04em;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-name {
  font-family: var(--lm-serif);
  font-size: 21px;
  font-weight: 700;
  color: #2c221b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-colophon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--lm-serif);
  font-size: 11.5px;
  color: #6c5b4c;
  padding-top: 6px;
  border-top: 1px dashed rgba(44, 34, 27, 0.16);
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="card"] {
  box-shadow: 0 2px 8px -4px rgba(44, 34, 27, 0.14);
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="card"].is-pinned::before {
  background: #9e3a32;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-card-title {
  font-family: var(--lm-serif);
  font-size: 14px;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-card-preview {
  font-family: var(--lm-serif);
  font-style: italic;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-card-active-dot {
  color: #9e3a32;
}
`,
  slots: {
    renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
      return `
        <div class="lm-pj-top">
          <div class="lm-pj-title-block">
            <div class="lm-pj-vol">Chronicle · Vol. ${stats.totalChats}</div>
            <div class="lm-pj-name" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</div>
          </div>
          ${toolbarHtml}
        </div>
        <div class="lm-pj-colophon">
          <span>共收录 ${stats.totalChats} 卷 · ${formatCompactNumber(stats.totalMessages)} 段对话</span>
          <span>${escapeHtml(formatBytes(stats.totalBytes))}</span>
        </div>
        ${buckets.length > 1 ? timelineHtml : ''}
      `;
    },
  },
};
