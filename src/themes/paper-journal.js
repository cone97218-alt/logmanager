// Flagship Theme 6: Paper Journal — Warm Cream Parchment, Espresso Serif Typography & Wax-Seal Crimson Accents
LM.themes = LM.themes || {};
LM.themes.paperJournal = {
  id: 'paper-journal',
  name: 'Paper Journal',
  description: '复古手账信笺 · 暖纸墨香衬线体 · 火漆红书签印记',
  icon: 'fa-solid fa-book-open',
  groupByMonth: true,
  css: `
#st-lm-root[data-lm-theme="paper-journal"] {
  --lm-radius-shell: 20px;
  --lm-radius-card: 10px;
}

#st-lm-root[data-lm-theme="paper-journal"][data-lm-mode="light"] {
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
  --lm-line: rgba(44, 34, 27, 0.12);
  --lm-line-strong: rgba(44, 34, 27, 0.24);
  --lm-solid: #9e3a32;
  --lm-solid-ink: #fdf9f3;
}

#st-lm-root[data-lm-theme="paper-journal"][data-lm-mode="dark"] {
  --lm-ink: #ebe1d1;
  --lm-muted: #a69682;
  --lm-faint: #786a5a;
  --lm-accent: #d96256;
  --lm-bg: #1a1613;
  --lm-glass: #221d19;
  --lm-drawer-bg: #1e1916;
  --lm-card: #241e1a;
  --lm-card-solid: #1a1613;
  --lm-card-hover: #2c2520;
  --lm-recessed: #211c18;
  --lm-pill: rgba(235, 225, 209, 0.07);
  --lm-pill-hover: rgba(235, 225, 209, 0.13);
  --lm-line: rgba(235, 225, 209, 0.11);
  --lm-line-strong: rgba(217, 98, 86, 0.4);
  --lm-solid: #d96256;
  --lm-solid-ink: #1a1613;
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="shell"] {
  background:
    radial-gradient(color-mix(in srgb, var(--lm-ink) 6%, transparent) 1px, transparent 0),
    var(--lm-bg);
  background-size: 18px 18px;
  border: 1px solid var(--lm-line-strong);
}

#st-lm-root[data-lm-theme="paper-journal"] [data-lm-part="hero"] {
  padding: 14px 18px 12px;
  border-bottom: 1px double var(--lm-line-strong);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

/* In-Feed Diary Month Chapter Dividers */
#st-lm-root[data-lm-theme="paper-journal"] .lm-month-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 2px 2px;
  font-family: var(--lm-serif);
  font-style: italic;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: var(--lm-accent);
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-month-divider::before,
#st-lm-root[data-lm-theme="paper-journal"] .lm-month-divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: repeating-linear-gradient(90deg, var(--lm-line-strong) 0, var(--lm-line-strong) 3px, transparent 3px, transparent 7px);
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-search-box {
  border-radius: 0;
  border: none;
  border-bottom: 1.5px solid var(--lm-line-strong);
  background: transparent;
  padding-left: 4px;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-search-box:focus-within {
  border-bottom-color: var(--lm-accent);
  box-shadow: none;
  background: transparent;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-vol {
  font-family: var(--lm-serif);
  font-style: italic;
  font-size: 11px;
  color: var(--lm-accent);
  letter-spacing: 0.04em;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-name {
  font-family: var(--lm-serif);
  font-size: 21px;
  font-weight: 700;
  color: var(--lm-ink);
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
  color: var(--lm-muted);
  padding-top: 6px;
  border-top: 1px dashed var(--lm-line);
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
    renderHero({ ctx, stats, toolbarHtml, escapeHtml, formatBytes, formatCompactNumber }) {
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
      `;
    },
  },
};
