// Flagship Theme 1: Veil Atelier — Editorial magazine hero w/ HD masked portrait, serif+mono, dashed divider, pulse timeline
LM.themes = LM.themes || {};
LM.themes.veilAtelier = {
  id: 'veil-atelier',
  name: 'Veil Atelier',
  description: '画报立绘渐隐舞台 · 衬线与等宽混排 · 交互式时间脉搏',
  icon: 'fa-regular fa-compass',
  category: 'editorial',
  swatch: ['#27272a', '#a1a1aa'],
  css: `
#st-lm-root[data-lm-theme="veil-atelier"][data-lm-mode="dark"] {
  --lm-ink: #f1f0ee;
  --lm-muted: rgba(241, 240, 238, 0.58);
  --lm-faint: rgba(241, 240, 238, 0.36);
  --lm-bg: #141417;
  --lm-glass: rgba(26, 26, 30, 0.9);
  --lm-drawer-bg: rgba(20, 20, 24, 0.98);
  --lm-card: rgba(28, 28, 33, 0.92);
  --lm-card-solid: rgba(20, 20, 24, 0.97);
  --lm-card-hover: rgba(38, 38, 45, 0.96);
  --lm-recessed: rgba(255, 255, 255, 0.05);
  --lm-pill: rgba(255, 255, 255, 0.08);
  --lm-pill-hover: rgba(255, 255, 255, 0.14);
  --lm-line: rgba(255, 255, 255, 0.1);
  --lm-line-strong: rgba(255, 255, 255, 0.22);
  --lm-solid: #f1f0ee;
  --lm-solid-ink: #141417;
}

#st-lm-root[data-lm-theme="veil-atelier"][data-lm-mode="light"] {
  --lm-ink: #1a1918;
  --lm-muted: rgba(26, 25, 24, 0.56);
  --lm-faint: rgba(26, 25, 24, 0.38);
  --lm-bg: #f6f4f0;
  --lm-glass: rgba(255, 255, 255, 0.88);
  --lm-drawer-bg: rgba(248, 246, 242, 0.98);
  --lm-card: rgba(255, 255, 255, 0.9);
  --lm-card-solid: rgba(246, 244, 240, 0.97);
  --lm-card-hover: rgba(255, 255, 255, 0.98);
  --lm-recessed: rgba(26, 25, 24, 0.045);
  --lm-pill: rgba(26, 25, 24, 0.06);
  --lm-pill-hover: rgba(26, 25, 24, 0.11);
  --lm-line: rgba(26, 25, 24, 0.09);
  --lm-line-strong: rgba(26, 25, 24, 0.2);
  --lm-solid: #1a1918;
  --lm-solid-ink: #ffffff;
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"] {
  position: relative;
  min-height: 178px;
  padding: 16px 20px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-bottom: 1px solid var(--lm-line);
  overflow: hidden;
  flex-shrink: 0;
  isolation: isolate;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-media {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 78%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 78%, transparent 100%);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bg {
  position: absolute;
  top: 0;
  right: 0;
  width: 68%;
  height: 100%;
  object-fit: cover;
  object-position: 56% 18%;
  opacity: 0.92;
  filter: contrast(1.04) saturate(1.04);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.86) 46%, #000 66%, rgba(0, 0, 0, 0.94) 92%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.86) 46%, #000 66%, rgba(0, 0, 0, 0.94) 92%, transparent 100%);
  transition: transform 0.85s var(--lm-ease);
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"]:hover .lm-hero-bg {
  transform: scale(1.03);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top > div:first-child {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--lm-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--lm-muted);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
  margin-top: 3px;
  font-family: var(--lm-serif);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--lm-ink);
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-divider {
  position: relative;
  z-index: 2;
  width: 46%;
  height: 1px;
  margin: 12px 0 10px;
  background: repeating-linear-gradient(90deg, var(--lm-line-strong) 0, var(--lm-line-strong) 4px, transparent 4px, transparent 8px);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bottom {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-stats {
  display: flex;
  align-items: baseline;
  gap: 18px;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  font-variant-numeric: tabular-nums;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-num {
  font-size: 28px;
  font-weight: 300;
  letter-spacing: -0.04em;
  line-height: 1;
  color: var(--lm-ink);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-unit {
  font-family: var(--lm-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--lm-muted);
  text-transform: uppercase;
}

/* Interactive Archive Pulse Timeline */
#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"] {
  display: inline-flex;
  align-items: flex-end;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--lm-glass) 76%, transparent);
  border: 1px solid var(--lm-line);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  height: 36px;
  min-width: 14px;
  padding: 0 2px;
  border: none;
  background: transparent;
  cursor: pointer;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-bar {
  width: 5px;
  min-height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
  transition: height 0.28s var(--lm-ease), background-color 0.16s ease, transform 0.16s ease;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn:hover .lm-pulse-bar {
  background: color-mix(in srgb, var(--lm-ink) 64%, transparent);
  transform: scaleX(1.25);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn.is-active .lm-pulse-bar {
  background: var(--lm-ink);
  transform: scaleX(1.3);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-lbl {
  font-family: var(--lm-mono);
  font-size: 8.5px;
  color: var(--lm-faint);
  line-height: 1;
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-pulse-btn.is-active .lm-pulse-lbl {
  color: var(--lm-ink);
  font-weight: 700;
}

/* Unified Frosted Atelier List Container */
#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) {
  gap: 0;
  border-radius: 22px;
  background: var(--lm-card);
  border: 1px solid var(--lm-line);
  box-shadow:
    0 12px 32px -22px var(--lm-shadow-deep),
    inset 0 1px 0 color-mix(in srgb, #fff 20%, transparent);
  overflow: hidden;
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"] {
  border-radius: 0;
  border: none;
  border-bottom: 1px solid var(--lm-line);
  background: transparent;
  box-shadow: none;
  padding: 13px 17px;
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:last-child {
  border-bottom: none;
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"]:hover {
  background: var(--lm-card-hover);
}

#st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="feed"]:not(.is-grid) [data-lm-part="card"].is-current {
  background: linear-gradient(90deg, color-mix(in srgb, var(--lm-accent) 9%, transparent), transparent 64%);
}

#st-lm-root[data-lm-theme="veil-atelier"] .lm-card-preview {
  font-family: var(--lm-serif);
  font-size: 12.5px;
}

@media (max-width: 720px) {
  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="hero"] {
    min-height: 146px;
    padding: 12px 14px 10px;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-top {
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-name {
    font-size: 19px;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] .lm-stat-num {
    font-size: 23px;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] .lm-hero-bottom {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"] {
    width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    justify-content: flex-start;
  }
  #st-lm-root[data-lm-theme="veil-atelier"] [data-lm-part="timeline"]::-webkit-scrollbar {
    display: none;
  }
}
`,
};
