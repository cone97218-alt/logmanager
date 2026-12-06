// Flagship Theme: Nature Journal — Iconic Academic Journal Aesthetic (Clean White, Serif Masthead, Crimson & Scholar Blue)
LM.themes = LM.themes || {};
LM.themes.natureJournal = {
  id: 'nature-journal',
  name: 'Nature',
  description: '仿 Nature 学术顶刊 · 极简纯白衬线刊头 · 论文摘要与发表时间轴',
  icon: 'fa-solid fa-graduation-cap',
  css: `
#st-lm-root[data-lm-theme="nature-journal"] {
  --lm-ink: #1a1a1a;
  --lm-muted: #555555;
  --lm-faint: #767676;
  --lm-accent: #c41230;
  --lm-bg: #ffffff;
  --lm-glass: #f8f8f8;
  --lm-drawer-bg: #ffffff;
  --lm-card: #ffffff;
  --lm-card-solid: #ffffff;
  --lm-card-hover: #fafafa;
  --lm-recessed: #f3f3f3;
  --lm-pill: rgba(26, 26, 26, 0.06);
  --lm-pill-hover: rgba(26, 26, 26, 0.12);
  --lm-line: #e2e2e2;
  --lm-line-strong: #1a1a1a;
  --lm-solid: #1a1a1a;
  --lm-solid-ink: #ffffff;
  --lm-radius-shell: 6px;
  --lm-radius-card: 2px;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="shell"] {
  background: #ffffff;
  border: 1px solid #d4d4d4;
  border-top: 4px solid #c41230;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="hero"] {
  padding: 0;
  border-bottom: 2px solid #1a1a1a;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 18px;
  background: #1a1a1a;
  color: #e5e5e5;
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-main {
  padding: 12px 18px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-masthead {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-logo {
  font-family: var(--lm-serif);
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #1a1a1a;
  line-height: 1;
  flex-shrink: 0;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-subject {
  font-family: var(--lm-serif);
  font-size: 14px;
  color: #555555;
  border-left: 1px solid #cccccc;
  padding-left: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-metrics {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: #555555;
  flex-wrap: wrap;
}

/* Academic Paper Feed */
#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) {
  gap: 0;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
  border-radius: 0;
  border: none;
  border-bottom: 1px solid #e2e2e2;
  padding: 14px 4px;
  background: transparent;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:hover {
  background: #fafafa;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="card"].is-pinned::before {
  background: #c41230;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--lm-sans);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #555555;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker .is-red {
  color: #c41230;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-kicker .is-open {
  color: #006699;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-card-title {
  font-family: var(--lm-serif);
  font-size: 15.5px;
  font-weight: 700;
  color: #1a1a1a;
}

#st-lm-root[data-lm-theme="nature-journal"] [data-lm-part="card"]:hover .lm-card-title {
  color: #006699;
  text-decoration: underline;
  text-underline-offset: 3px;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-card-preview {
  font-family: var(--lm-sans);
  font-size: 12.5px;
  line-height: 1.55;
  color: #444444;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-cite {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 11px;
  color: #666666;
}

#st-lm-root[data-lm-theme="nature-journal"] .lm-nat-authors {
  font-weight: 600;
  color: #1a1a1a;
}

@media (max-width: 720px) {
  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-main {
    padding: 10px 12px;
  }
  #st-lm-root[data-lm-theme="nature-journal"] .lm-nat-logo {
    font-size: 21px;
  }
}
`,
  slots: {
    renderHero({ ctx, stats, buckets, toolbarHtml, timelineHtml, escapeHtml, formatBytes, formatCompactNumber }) {
      const year = new Date().getFullYear();
      return `
        <div class="lm-nat-strip">
          <span>NATURE PORTFOLIO · ARCHIVE</span>
          <span>VOL. ${year} · ${stats.totalChats} ARTICLES</span>
        </div>
        <div class="lm-nat-main">
          <div class="lm-nat-top">
            <div class="lm-nat-masthead">
              <span class="lm-nat-logo">nature</span>
              <span class="lm-nat-subject" title="${escapeHtml(ctx.name)}">${escapeHtml(ctx.name)}</span>
            </div>
            ${toolbarHtml}
          </div>
          <div class="lm-nat-metrics">
            <span>Articles: ${stats.totalChats} · Citations (msg): ${formatCompactNumber(stats.totalMessages)}</span>
            <span>Dataset: ${escapeHtml(formatBytes(stats.totalBytes))}</span>
          </div>
          ${buckets.length > 1 ? timelineHtml : ''}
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
          <div class="lm-nat-kicker">
            <span class="${isPinned ? 'is-red' : ''}">${isPinned ? 'FEATURED ARTICLE' : 'ARTICLE'}</span>
            ${isCurrent ? '<span class="is-open">· OPEN ACCESS</span>' : ''}
            ${item.messageCount >= 50 ? '<span>· REVIEW</span>' : ''}
          </div>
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
          <div class="lm-nat-cite">
            <span class="lm-nat-authors">${escapeHtml(ctx.name)} et al.</span>
            <span>Published ${escapeHtml(formatCompactDate(item.timestamp))}</span>
            <span>· ${item.messageCount} msgs</span>
            <span>· ${escapeHtml(item.fileSizeStr)}</span>
          </div>
        </article>
      `;
    },
  },
};
