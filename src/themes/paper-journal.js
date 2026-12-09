// Flagship Theme 6: Paper Journal — Warm Cream Parchment, Espresso Serif Typography & Wax-Seal Crimson Accents
LM.themes = LM.themes || {};
LM.themes.paperJournal = {
  id: 'paper-journal',
  name: 'Paper Journal',
  description: '复古手账信笺 · 暖纸墨香衬线体 · 火漆红书签印记',
  icon: 'fa-solid fa-book-open',
  category: 'editorial',
  swatch: ['#9e3a32', '#d4b483'],
  timelineVariant: 'tabs',
  pickerMeta: {
    eyebrow: 'TABLE OF CONTENTS',
    title: '目录',
    placeholder: '翻找名字…',
    tip: '点选只切换浏览 · 不会离开当前聊天',
  },
  css: `
/* ── Character switcher: journal index cards (No. + wax seal) ── */
#st-lm-root[data-lm-theme="paper-journal"] .lm-picker-head {
  padding: 16px 18px 8px; border-bottom: 1px dashed var(--lm-line-strong);
}
#st-lm-root[data-lm-theme="paper-journal"] .lm-picker-eyebrow { color: var(--lm-accent); letter-spacing: 0.2em; }
#st-lm-root[data-lm-theme="paper-journal"] .lm-picker-title {
  font-family: Georgia, "Noto Serif SC", serif; font-size: 22px; font-weight: 600; letter-spacing: 0.04em;
}
#st-lm-root[data-lm-theme="paper-journal"] .lm-picker-search {
  border-radius: 2px; height: 36px; margin: 0 18px 8px;
  background: color-mix(in srgb, var(--lm-ink) 4%, transparent);
}
#st-lm-root[data-lm-theme="paper-journal"] .lm-picker-list { padding: 0 12px 10px; }

.pk-row {
  display: flex; align-items: center; gap: 12px; width: 100%;
  margin-top: 10px; padding: 12px 14px 12px 12px;
  border: 1px solid var(--lm-line);
  border-left: 3px solid var(--lm-accent);
  border-radius: 3px;
  background:
    repeating-linear-gradient(180deg, transparent 0, transparent 27px, color-mix(in srgb, var(--lm-ink) 5%, transparent) 27px, color-mix(in srgb, var(--lm-ink) 5%, transparent) 28px),
    var(--lm-card);
  text-align: left; cursor: pointer;
}
.pk-row:active { transform: translateY(1px); }
.pk-row.is-viewing {
  background:
    repeating-linear-gradient(180deg, transparent 0, transparent 27px, color-mix(in srgb, var(--lm-ink) 6%, transparent) 27px, color-mix(in srgb, var(--lm-ink) 6%, transparent) 28px),
    color-mix(in srgb, var(--lm-accent) 7%, var(--lm-card));
}
.pk-no {
  flex-shrink: 0; font-family: var(--lm-mono); font-size: 9px; letter-spacing: 0.08em;
  color: var(--lm-faint); writing-mode: vertical-rl; text-orientation: mixed;
  padding: 2px 0;
}
.pk-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.pk-title {
  font-family: Georgia, "Noto Serif SC", serif; font-size: 15.5px; font-weight: 600; color: var(--lm-ink);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pk-sub {
  font-size: 10.5px; color: var(--lm-muted); font-style: italic;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pk-seal {
  flex-shrink: 0; width: 9px; height: 9px; border-radius: 50%;
  background: var(--lm-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--lm-accent) 22%, transparent);
}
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
  padding: 14px 18px 0;
  border-bottom: 1px double var(--lm-line-strong);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

/* Postage-Stamp / Red Ink Date Chops (手账日期印章) */
#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamps {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 4px 2px 10px;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamps::-webkit-scrollbar {
  display: none;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 2px;
  border: 1px dashed var(--lm-line-strong);
  background: var(--lm-card);
  color: var(--lm-muted);
  font-family: var(--lm-serif);
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.18s var(--lm-ease), color 0.16s ease, border-color 0.16s ease;
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp:hover {
  color: var(--lm-accent);
  border-color: var(--lm-accent);
}

#st-lm-root[data-lm-theme="paper-journal"] .lm-pj-stamp.is-active {
  color: var(--lm-accent);
  border: 1.5px solid var(--lm-accent);
  background: color-mix(in srgb, var(--lm-accent) 10%, var(--lm-card));
  font-weight: 700;
  transform: rotate(-3deg);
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
    // Table of contents: numbered entries on ruled paper, wax-seal dot for favourites
    renderCharacterPicker({ entities, state, escapeHtml }) {
      const viewing = state.ctx?.key;
      const session = state.sessionCtx?.key;
      const rows = entities.map((e, i) => {
        const isSession = e.key === session;
        const sub = e.kind === 'group'
          ? `${e.memberCount || 0} 位成员`
          : (e.lastChat ? `最近 · ${e.lastChat}` : '尚无记录');
        return `<button type="button" class="pk-row${e.key === viewing ? ' is-viewing' : ''}"
          data-action="pick-entity" data-key="${escapeHtml(e.key)}" aria-selected="${e.key === viewing}">
          <span class="pk-no">No.${String(i + 1).padStart(2, '0')}</span>
          <span class="pk-main">
            <span class="pk-title">${escapeHtml(e.name)}${isSession ? ' · 当前' : ''}</span>
            <span class="pk-sub">${escapeHtml(sub)}</span>
          </span>
          ${e.fav ? '<span class="pk-seal" title="已收藏"></span>' : ''}
        </button>`;
      }).join('');
      return `<div class="pk-toc">${rows}</div>`;
    },
    renderTimeline({ buckets, activeKey, escapeHtml }) {
      if (!buckets.length) return '';
      const stamps = buckets.slice().reverse().map((b) =>
        `<button type="button" class="lm-pj-stamp ${activeKey === b.key ? 'is-active' : ''}" data-action="timeline" data-bucket="${escapeHtml(b.key)}" title="${escapeHtml(b.key)} · ${b.count} 卷">${escapeHtml(b.label)} · ${b.count}卷</button>`
      ).join('');
      return `<div class="lm-pj-stamps" aria-label="日期印章">${stamps}</div>`;
    },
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
