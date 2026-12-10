// SmartTheme-adaptive base design tokens & mobile-first structural styles (isolated under #st-lm-root)
LM.baseStyles = (() => {
  const CSS = `
#st-lm-root {
  --lm-ink: var(--SmartThemeBodyColor, #18181b);
  --lm-muted: color-mix(in srgb, var(--lm-ink) 56%, transparent);
  --lm-faint: color-mix(in srgb, var(--lm-ink) 36%, transparent);
  --lm-accent: var(--SmartThemeQuoteColor, var(--lm-ink));
  --lm-bg: var(--SmartThemeChatTintColor, rgba(244, 244, 246, 0.96));
  --lm-glass: var(--SmartThemeBlurTintColor, rgba(255, 255, 255, 0.88));
  --lm-drawer-bg: color-mix(in srgb, var(--lm-bg) 92%, var(--lm-glass));
  --lm-card: color-mix(in srgb, var(--lm-glass) 86%, color-mix(in srgb, var(--lm-ink) 2.5%, transparent));
  --lm-card-solid: color-mix(in srgb, var(--lm-bg) 90%, var(--lm-glass));
  --lm-card-hover: color-mix(in srgb, var(--lm-glass) 96%, color-mix(in srgb, var(--lm-ink) 6%, transparent));
  --lm-recessed: color-mix(in srgb, var(--lm-ink) 5%, var(--lm-bg));
  --lm-pill: color-mix(in srgb, var(--lm-ink) 6.5%, transparent);
  --lm-pill-hover: color-mix(in srgb, var(--lm-ink) 12%, transparent);
  --lm-line: color-mix(in srgb, var(--lm-ink) 10%, transparent);
  --lm-line-strong: color-mix(in srgb, var(--lm-ink) 22%, transparent);
  --lm-shadow: color-mix(in srgb, var(--SmartThemeShadowColor, #000000) 16%, transparent);
  --lm-shadow-deep: color-mix(in srgb, var(--SmartThemeShadowColor, #000000) 32%, transparent);
  --lm-solid: #18181b;
  --lm-solid-ink: #ffffff;
  --lm-danger: #ef4444;
  --lm-danger-bg: rgba(239, 68, 68, 0.14);
  --lm-radius-shell: 26px;
  --lm-radius-card: 18px;
  --lm-radius-pill: 999px;
  --lm-serif: "Georgia", "Noto Serif SC", "Songti SC", "STSong", serif;
  --lm-mono: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
  --lm-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Microsoft YaHei", sans-serif;
  --lm-ease: cubic-bezier(0.22, 1, 0.36, 1);

  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  z-index: 30000 !important;
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding: clamp(10px, 2.5vw, 28px);
  box-sizing: border-box;
  font-family: var(--lm-sans);
  color: var(--lm-ink);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s var(--lm-ease);
  -webkit-tap-highlight-color: transparent;
}

@supports (color: rgb(from #000 r g b / 1)) {
  #st-lm-root {
    /* Panels are true surfaces, not glass: a 3% leak lets the list text ghost through
       every drawer and preview, which reads as cheap frosted plastic on a phone. */
    --lm-drawer-bg: rgb(from var(--lm-bg) r g b / 1);
    --lm-card-solid: rgb(from var(--lm-bg) r g b / 1);
    --lm-card: color-mix(in srgb, rgb(from var(--lm-bg) r g b / 0.92) 88%, var(--lm-ink) 3%);
    --lm-card-hover: color-mix(in srgb, rgb(from var(--lm-bg) r g b / 0.96) 84%, var(--lm-ink) 6%);
  }
}

@supports (color: contrast-color(rgb(from #000 r g b / 1))) {
  #st-lm-root {
    --lm-solid: rgb(from var(--lm-ink) r g b / 1);
    --lm-solid-ink: contrast-color(var(--lm-solid));
  }
}

#st-lm-root.is-open {
  opacity: 1;
  pointer-events: auto;
}

#st-lm-root *,
#st-lm-root *::before,
#st-lm-root *::after {
  box-sizing: border-box;
}

/* Global optional scrollbar hiding (default ON, toggleable in Studio) */
#st-lm-root[data-lm-scrollbar="hidden"],
#st-lm-root[data-lm-scrollbar="hidden"] * {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}

#st-lm-root[data-lm-scrollbar="hidden"]::-webkit-scrollbar,
#st-lm-root[data-lm-scrollbar="hidden"] *::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

/* Force true Font Awesome 6 Free thin-line Regular (400) vs Solid (900) so ST theme weights never turn outlines into solid blobs */
#st-lm-root i.fa-regular {
  font-family: "Font Awesome 6 Free" !important;
  font-weight: 400 !important;
  font-style: normal !important;
}

#st-lm-root i.fa-solid {
  font-family: "Font Awesome 6 Free" !important;
  font-weight: 900 !important;
  font-style: normal !important;
}

#st-lm-root [data-lm-part="backdrop"] {
  position: fixed;
  inset: 0;
  background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 44%, transparent);
  backdrop-filter: blur(16px) saturate(1.12);
  -webkit-backdrop-filter: blur(16px) saturate(1.12);
}

#st-lm-root [data-lm-part="shell"] {
  position: relative;
  z-index: 1;
  width: min(920px, 100%);
  height: min(86vh, 780px);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: var(--lm-radius-shell);
  background: var(--lm-card-solid);
  border: 1px solid var(--lm-line-strong);
  box-shadow:
    0 28px 70px -24px var(--lm-shadow-deep),
    0 8px 24px -12px var(--lm-shadow),
    inset 0 1px 0 color-mix(in srgb, #fff 28%, transparent);
  backdrop-filter: blur(36px) saturate(1.22);
  -webkit-backdrop-filter: blur(36px) saturate(1.22);
  overflow: hidden;
  transform: translateY(10px) scale(0.985);
  transition: transform 0.28s var(--lm-ease);
}

#st-lm-root.is-open [data-lm-part="shell"] {
  transform: translateY(0) scale(1);
}

#st-lm-root.is-split [data-lm-part="shell"] {
  width: min(1140px, 100%);
}

/* Designer Icon Buttons & Tinted Squircle Medallions */
#st-lm-root .lm-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  color: color-mix(in srgb, var(--lm-ink) 72%, transparent);
  font-size: 13.5px;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.16s var(--lm-ease), color 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
}

#st-lm-root .lm-icon-btn i {
  transition: transform 0.2s var(--lm-ease);
}

#st-lm-root .lm-icon-btn:hover {
  color: var(--lm-ink);
  background: var(--lm-pill);
  border-color: var(--lm-line);
  transform: translateY(-1px);
}

#st-lm-root .lm-icon-btn:active {
  transform: scale(0.91);
}

#st-lm-root .lm-icon-btn.is-active {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  border-color: var(--lm-solid);
  box-shadow: 0 4px 12px -4px var(--lm-shadow-deep);
}

#st-lm-root .lm-icon-btn.is-pinned-active i {
  transform: rotate(35deg);
}

#st-lm-root .lm-icon-btn.is-danger:hover {
  background: var(--lm-danger-bg);
  border-color: rgba(239, 68, 68, 0.34);
  color: var(--lm-danger);
}

#st-lm-root .lm-icon-btn.is-spinning i {
  animation: lmSpin 0.8s linear infinite;
}

#st-lm-root .lm-icon-medallion {
  width: 34px;
  height: 34px;
  border-radius: 11px;
  border: 1px solid var(--lm-line);
  background: linear-gradient(145deg, color-mix(in srgb, var(--lm-ink) 8%, transparent), color-mix(in srgb, var(--lm-ink) 2%, transparent));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 36%, transparent);
  color: var(--lm-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
  transition: transform 0.2s var(--lm-ease), background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

#st-lm-root .lm-tool-group {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--lm-radius-pill);
  border: 1px solid var(--lm-line);
  background: color-mix(in srgb, var(--lm-glass) 88%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 28%, transparent);
  flex-shrink: 0;
  z-index: 25;
}

/* Pure GPU-composited floating tool pill (zero header reflow, 120fps silky on mobile) */
#st-lm-root .lm-tool-extras {
  position: absolute;
  right: calc(100% + 6px);
  top: 50%;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: var(--lm-radius-pill);
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-card-solid);
  box-shadow: 0 10px 28px -8px var(--lm-shadow-deep), 0 2px 8px -2px var(--lm-shadow);
  transform: translate3d(0, -50%, 0) scale(1);
  transform-origin: right center;
  opacity: 1;
  transition: transform 0.13s cubic-bezier(0.2, 0, 0, 1), opacity 0.11s ease;
  will-change: transform, opacity;
}

#st-lm-root .lm-tool-extras-inner {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

#st-lm-root .lm-tool-extras .lm-icon-btn {
  color: var(--lm-ink) !important;
}

#st-lm-root .lm-tool-extras .lm-icon-btn.is-active {
  background: var(--lm-solid) !important;
  color: var(--lm-solid-ink) !important;
  border-color: var(--lm-solid) !important;
}

#st-lm-root [data-lm-part="toolbar"].is-collapsed .lm-tool-extras {
  transform: translate3d(10px, -50%, 0) scale(0.94);
  opacity: 0;
  pointer-events: none;
}

#st-lm-root .lm-tool-toggle i {
  transition: transform 0.13s cubic-bezier(0.2, 0, 0, 1);
}

#st-lm-root [data-lm-part="toolbar"]:not(.is-collapsed) .lm-tool-toggle i {
  transform: rotate(180deg);
}

/* Universal Shared Compact Timeline Strip (themed via --lm-accent / --lm-solid across all themes) */
#st-lm-root [data-lm-part="timeline"] {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 12px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
}

#st-lm-root [data-lm-part="timeline"]::-webkit-scrollbar {
  display: none;
}

#st-lm-root .lm-pulse-btn {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  height: 32px;
  min-width: 18px;
  padding: 0 2px;
  border: none;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
}

#st-lm-root .lm-pulse-bar {
  width: 5px;
  min-height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
  transition: height 0.26s var(--lm-ease), background-color 0.16s ease, transform 0.16s ease;
}

#st-lm-root .lm-pulse-btn:hover .lm-pulse-bar {
  background: color-mix(in srgb, var(--lm-accent) 72%, var(--lm-ink));
  transform: scaleX(1.25);
}

#st-lm-root .lm-pulse-btn.is-active .lm-pulse-bar {
  background: var(--lm-solid);
  transform: scaleX(1.3);
}

#st-lm-root .lm-pulse-lbl {
  font-family: var(--lm-mono);
  font-size: 8.5px;
  color: var(--lm-faint);
  line-height: 1;
}

#st-lm-root .lm-pulse-btn.is-active .lm-pulse-lbl {
  color: var(--lm-ink);
  font-weight: 700;
}

/* Organic Horizontal Date/Issue Tab Timeline (styled natively by each theme) */
#st-lm-root [data-lm-part="timeline"].is-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border-radius: 0;
  background: transparent;
  border: none;
  overflow-x: auto;
  scrollbar-width: none;
}

#st-lm-root .lm-tl-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  color: var(--lm-muted);
  font-family: var(--lm-mono);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

#st-lm-root .lm-tl-tab:hover {
  color: var(--lm-ink);
  border-color: var(--lm-line-strong);
}

#st-lm-root .lm-tl-tab.is-active {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-tl-tab-n {
  font-size: 9.5px;
  opacity: 0.72;
}

/* Controls Row */
#st-lm-root [data-lm-part="controls"] {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-bottom: 1px solid var(--lm-line);
  flex-wrap: wrap;
  flex-shrink: 0;
}

#st-lm-root .lm-search-box {
  position: relative;
  flex: 1 1 200px;
  min-width: 150px;
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 5px 0 12px;
  border-radius: var(--lm-radius-pill);
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
}

#st-lm-root .lm-search-box:focus-within {
  border-color: var(--lm-line-strong);
  background: var(--lm-card-hover);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--lm-ink) 6%, transparent);
}

#st-lm-root .lm-search-icon {
  color: var(--lm-faint);
  font-size: 12px;
  margin-right: 8px;
  flex-shrink: 0;
}

#st-lm-root .lm-search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none !important;
  outline: none !important;
  background: transparent !important;
  color: var(--lm-ink) !important;
  font-family: var(--lm-sans);
  font-size: 13px;
  padding: 0;
  margin: 0;
  box-shadow: none !important;
}

#st-lm-root .lm-search-input::placeholder {
  color: var(--lm-faint);
}

#st-lm-root .lm-search-box .lm-icon-btn {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

#st-lm-root .lm-controls-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}

#st-lm-root .lm-controls-right::-webkit-scrollbar {
  display: none;
}

#st-lm-root .lm-filter-chips {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: var(--lm-radius-pill);
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  flex-shrink: 0;
}

#st-lm-root .lm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: var(--lm-radius-pill);
  border: none;
  background: transparent;
  color: var(--lm-muted);
  font-family: var(--lm-mono);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.16s ease, color 0.16s ease, transform 0.14s ease;
}

#st-lm-root .lm-chip:hover {
  color: var(--lm-ink);
}

#st-lm-root .lm-chip.is-active {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
}

#st-lm-root .lm-chip-count {
  font-size: 10px;
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}

/* Main Workspace */
#st-lm-root [data-lm-part="workspace"] {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

#st-lm-root [data-lm-part="feed-scroll"] {
  flex: 1 1 auto;
  min-width: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 12px 18px calc(22px + env(safe-area-inset-bottom, 0px));
  scrollbar-width: thin;
  scrollbar-color: var(--lm-line-strong) transparent;
}

#st-lm-root [data-lm-part="feed-scroll"]::-webkit-scrollbar {
  width: 5px;
}

#st-lm-root [data-lm-part="feed-scroll"]::-webkit-scrollbar-thumb {
  background: var(--lm-line-strong);
  border-radius: 999px;
}

#st-lm-root [data-lm-part="feed"] {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

#st-lm-root [data-lm-part="feed"].is-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
}

/* Chat Card Base */
#st-lm-root [data-lm-part="card"] {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 13px 15px;
  border-radius: var(--lm-radius-card);
  background: var(--lm-card);
  border: 1px solid var(--lm-line);
  cursor: pointer;
  content-visibility: auto;
  contain-intrinsic-size: auto 86px;
  transition: background-color 0.18s ease, border-color 0.18s ease, transform 0.18s var(--lm-ease), box-shadow 0.18s ease;
}

#st-lm-root [data-lm-part="card"]:hover {
  background: var(--lm-card-hover);
  border-color: var(--lm-line-strong);
}

#st-lm-root [data-lm-part="card"].is-focused {
  outline: 1.5px solid var(--lm-ink);
  outline-offset: -1.5px;
}

#st-lm-root [data-lm-part="card"].is-current {
  border-color: color-mix(in srgb, var(--lm-ink) 34%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 24%, transparent);
}

#st-lm-root [data-lm-part="card"].is-pinned::before {
  content: "";
  position: absolute;
  left: 0;
  top: 13px;
  bottom: 13px;
  width: 3px;
  border-radius: 0 999px 999px 0;
  background: var(--lm-ink);
}

#st-lm-root [data-lm-part="card"].is-selected {
  background: color-mix(in srgb, var(--lm-ink) 9%, var(--lm-card));
  border-color: var(--lm-ink);
}

#st-lm-root [data-lm-part="card"].is-removing {
  opacity: 0;
  transform: translateX(18px) scale(0.97);
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

#st-lm-root .lm-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

#st-lm-root .lm-card-title-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

#st-lm-root .lm-card-check {
  width: 18px;
  height: 18px;
  border-radius: 6px;
  border: 1.5px solid var(--lm-line-strong);
  background: transparent;
  color: var(--lm-solid-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  flex-shrink: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

#st-lm-root [data-lm-part="card"].is-selected .lm-card-check {
  background: var(--lm-solid);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-card-active-dot {
  color: var(--lm-ink);
  font-size: 9px;
  flex-shrink: 0;
  opacity: 0.9;
}

#st-lm-root .lm-card-pin-mark {
  color: var(--lm-muted);
  font-size: 10px;
  flex-shrink: 0;
  transform: rotate(35deg);
}

#st-lm-root .lm-card-title {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-inline-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1.5px solid var(--lm-ink) !important;
  background: var(--lm-bg) !important;
  color: var(--lm-ink) !important;
  font-size: 13px;
  font-weight: 600;
  outline: none !important;
}

#st-lm-root .lm-card-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

#st-lm-root .lm-card-hover-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.16s ease;
}

#st-lm-root [data-lm-part="card"]:hover .lm-card-hover-actions,
#st-lm-root [data-lm-part="card"]:focus-within .lm-card-hover-actions,
#st-lm-root [data-lm-part="card"].is-editing .lm-card-hover-actions {
  opacity: 1;
}

#st-lm-root .lm-card-mobile-trigger {
  display: none;
}

#st-lm-root .lm-card-actions .lm-icon-btn {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

#st-lm-root .lm-card-preview {
  font-size: 12.2px;
  line-height: 1.5;
  color: var(--lm-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

#st-lm-root .lm-card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-family: var(--lm-mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: var(--lm-faint);
}

#st-lm-root .lm-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

#st-lm-root .lm-meta-item i {
  font-size: 10px;
  opacity: 0.82;
}

/* Mobile-First Bottom Action Sheet */
#st-lm-root [data-lm-part="sheet-backdrop"] {
  position: absolute;
  inset: 0;
  z-index: 24;
  background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 36%, transparent);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  animation: lmFadeIn 0.18s ease;
}

#st-lm-root [data-lm-part="sheet"] {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 25;
  border-radius: 24px 24px 0 0;
  background: color-mix(in srgb, var(--lm-card-solid) 96%, var(--lm-ink) 2%);
  border-top: 1px solid var(--lm-line-strong);
  box-shadow: 0 -16px 42px -12px var(--lm-shadow-deep);
  backdrop-filter: blur(36px) saturate(1.25);
  -webkit-backdrop-filter: blur(36px) saturate(1.25);
  padding: 10px 18px calc(18px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 14px;
  animation: lmSlideUp 0.24s var(--lm-ease);
}

#st-lm-root .lm-sheet-handle {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: var(--lm-line-strong);
  margin: 0 auto 2px;
}

#st-lm-root .lm-sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

#st-lm-root .lm-sheet-title {
  font-family: var(--lm-serif);
  font-size: 15px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-sheet-sub {
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-faint);
  margin-top: 2px;
}

#st-lm-root .lm-sheet-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

#st-lm-root .lm-sheet-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 13px 8px;
  border-radius: 16px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  color: var(--lm-ink);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.14s ease, background-color 0.16s ease, border-color 0.16s ease;
}

#st-lm-root .lm-sheet-tile:active {
  transform: scale(0.95);
}

#st-lm-root .lm-sheet-tile.is-active {
  border-color: var(--lm-ink);
  background: color-mix(in srgb, var(--lm-ink) 8%, var(--lm-recessed));
}

#st-lm-root .lm-sheet-tile.is-danger {
  color: var(--lm-danger);
  border-color: rgba(239, 68, 68, 0.24);
  background: rgba(239, 68, 68, 0.08);
}

#st-lm-root .lm-sheet-tile.is-danger .lm-icon-medallion {
  color: var(--lm-danger);
  border-color: rgba(239, 68, 68, 0.28);
  background: rgba(239, 68, 68, 0.12);
}

/* Live Message Peek Drawer (Desktop Split-Pane + Mobile Full-Sheet) */
#st-lm-root [data-lm-part="peek-slot"] {
  display: none;
  flex-shrink: 0;
}

#st-lm-root [data-lm-part="peek-slot"].is-visible {
  z-index: 25;
  display: flex;
  flex: 0 0 46%;
  width: 46%;
  min-width: 340px;
  max-width: 520px;
  height: 100%;
}

#st-lm-root [data-lm-part="peek"] {
  width: 100%;
  height: 100%;
  border-left: 1px solid var(--lm-line);
  background: var(--lm-drawer-bg);
  backdrop-filter: blur(34px);
  -webkit-backdrop-filter: blur(34px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: lmSlideInRight 0.2s var(--lm-ease);
}

#st-lm-root .lm-peek-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--lm-line);
  flex-shrink: 0;
}

#st-lm-root .lm-peek-head-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

#st-lm-root .lm-peek-title {
  font-family: var(--lm-serif);
  font-size: 14.5px;
  font-weight: 600;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-peek-sub {
  font-family: var(--lm-mono);
  font-size: 10px;
  color: var(--lm-faint);
}

#st-lm-root .lm-peek-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 14px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 10px;
  scrollbar-width: thin;
  scrollbar-color: var(--lm-line-strong) transparent;
}

#st-lm-root .lm-peek-msg {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  font-size: 12.8px;
  line-height: 1.62;
}

/* Optimistic first paint: the list's last message, shown while the full chat downloads */
#st-lm-root .lm-peek-msg.is-seed {
  opacity: 0.72;
  border-style: dashed;
}

#st-lm-root .lm-peek-msg.is-seed .lm-peek-msg-text {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

#st-lm-root .lm-peek-msg.is-user {
  background: color-mix(in srgb, var(--lm-ink) 6.5%, var(--lm-recessed));
  border-color: var(--lm-line-strong);
}

#st-lm-root .lm-peek-msg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-faint);
}

#st-lm-root .lm-peek-msg-name {
  font-family: var(--lm-sans);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-peek-msg-date {
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

#st-lm-root .lm-peek-msg-text {
  color: color-mix(in srgb, var(--lm-ink) 78%, transparent);
  white-space: pre-wrap;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 10;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Batch Floating Dock */
#st-lm-root [data-lm-part="batch-dock"] {
  position: absolute;
  left: 50%;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  z-index: 12;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 6px 14px;
  border-radius: var(--lm-radius-pill);
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  box-shadow: 0 16px 36px -10px var(--lm-shadow-deep);
  animation: lmFadeUp 0.2s var(--lm-ease);
}

#st-lm-root [data-lm-part="batch-dock"] .lm-batch-count {
  font-family: var(--lm-mono);
  font-size: 11.5px;
  font-weight: 700;
  margin-right: 4px;
}

#st-lm-root [data-lm-part="batch-dock"] .lm-icon-btn {
  color: var(--lm-solid-ink);
  background: color-mix(in srgb, var(--lm-solid-ink) 14%, transparent);
}

#st-lm-root [data-lm-part="batch-dock"] .lm-icon-btn:hover {
  background: color-mix(in srgb, var(--lm-solid-ink) 24%, transparent);
}

/* High-Legibility Slide-Over Drawers (Theme Studio & Chat Backups) */
#st-lm-root [data-lm-part="studio"],
#st-lm-root [data-lm-part="backups"] {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(390px, 100%);
  z-index: 26;
  background: var(--lm-card-solid);
  border-left: 1px solid var(--lm-line-strong);
  backdrop-filter: blur(40px) saturate(1.3);
  -webkit-backdrop-filter: blur(40px) saturate(1.3);
  box-shadow: -18px 0 46px -16px var(--lm-shadow-deep);
  display: flex;
  flex-direction: column;
  animation: lmSlideInRight 0.22s var(--lm-ease);
}

#st-lm-root .lm-drawer-scrim {
  position: absolute;
  inset: 0;
  z-index: 25;
  background: color-mix(in srgb, var(--SmartThemeShadowColor, #000) 28%, transparent);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  animation: lmFadeIn 0.18s ease;
}

#st-lm-root .lm-studio-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 14px;
  border-bottom: 1px solid var(--lm-line);
}

#st-lm-root .lm-studio-title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
}

#st-lm-root .lm-studio-body {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 14px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 16px;
}

#st-lm-root .lm-studio-section-title {
  font-family: var(--lm-mono);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--lm-faint);
  margin-bottom: 8px;
}

#st-lm-root .lm-theme-cats {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

#st-lm-root .lm-theme-cat {
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  color: var(--lm-muted);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

#st-lm-root .lm-theme-cat.is-active {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-theme-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

#st-lm-root .lm-theme-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  color: var(--lm-ink);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

#st-lm-root .lm-theme-row:hover {
  border-color: var(--lm-line-strong);
  background: var(--lm-card-hover);
}

#st-lm-root .lm-theme-row.is-active {
  border-color: var(--lm-ink);
  background: color-mix(in srgb, var(--lm-ink) 7%, var(--lm-recessed));
}

#st-lm-root .lm-theme-swatch {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  flex-shrink: 0;
  border: 1px solid var(--lm-line);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
}

#st-lm-root .lm-theme-row-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

#st-lm-root .lm-theme-row-name {
  font-size: 12.5px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-theme-row-desc {
  font-size: 10.5px;
  color: var(--lm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-theme-row-check {
  width: 18px;
  text-align: center;
  font-size: 11px;
  color: var(--lm-ink);
  flex-shrink: 0;
}

#st-lm-root .lm-sheet-cover-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
}

#st-lm-root .lm-sheet-cover-preview {
  width: 34px;
  height: 44px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid var(--lm-line);
  flex-shrink: 0;
  background: var(--lm-card);
}

#st-lm-root .lm-patch-list,
#st-lm-root .lm-backup-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

#st-lm-root .lm-patch-item,
#st-lm-root .lm-backup-scope {
  display: flex;
  gap: 4px;
  margin: 2px 0 6px;
  flex-shrink: 0;
}

#st-lm-root .lm-backup-scope-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--lm-line);
  background: transparent;
  color: var(--lm-muted);
  font-family: var(--lm-sans);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  max-width: 52%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-backup-scope-btn.is-active {
  background: var(--lm-ink);
  border-color: var(--lm-ink);
  color: var(--lm-solid-ink);
}

#st-lm-root .lm-backup-icons {
  display: inline-flex;
  gap: 2px;
  flex-shrink: 0;
}

#st-lm-root .lm-backup-actions {
  display: inline-flex;
  gap: 3px;
  flex-shrink: 0;
}

#st-lm-root .lm-backup-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 7px;
  border-radius: 7px;
  border: 1px solid var(--lm-line);
  background: transparent;
  color: var(--lm-muted);
  font-family: var(--lm-sans);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

#st-lm-root .lm-backup-btn i { font-size: 9px; }
#st-lm-root .lm-backup-btn:active { background: var(--lm-pill-hover); }
#st-lm-root .lm-backup-btn.is-danger {
  color: var(--lm-danger);
  border-color: color-mix(in srgb, var(--lm-danger) 32%, var(--lm-line));
}

#st-lm-root .lm-backup-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
  font-size: 12px;
}

#st-lm-root .lm-patch-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

#st-lm-root .lm-patch-name {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-patch-sub {
  font-family: var(--lm-mono);
  font-size: 10px;
  color: var(--lm-faint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-patch-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
}

#st-lm-root .lm-field,
#st-lm-root .lm-textarea {
  width: 100%;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--lm-line) !important;
  background: var(--lm-bg) !important;
  color: var(--lm-ink) !important;
  font-family: var(--lm-mono);
  font-size: 11.5px;
  outline: none !important;
}

#st-lm-root .lm-textarea {
  min-height: 74px;
  resize: vertical;
}

#st-lm-root .lm-studio-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--lm-line);
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-faint);
}

/* Studio Display Preference Toggle Row */
#st-lm-root .lm-pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  border: 1px solid var(--lm-line);
  background: var(--lm-recessed);
}

#st-lm-root .lm-pref-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

#st-lm-root .lm-pref-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--lm-ink);
}

#st-lm-root .lm-pref-desc {
  font-size: 10.5px;
  color: var(--lm-faint);
}

#st-lm-root .lm-pref-desc code {
  padding: 0 3px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--lm-ink) 8%, transparent);
  font-family: var(--lm-mono);
  font-size: 10px;
}

/* A preference that needs an input: label on top, field below */
#st-lm-root .lm-pref-row-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}

#st-lm-root .lm-hide-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

#st-lm-root .lm-hide-row .lm-field {
  flex: 1;
  min-width: 0;
}

#st-lm-root .lm-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-pill);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

#st-lm-root .lm-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--lm-ink);
  transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1), background-color 0.16s ease;
}

#st-lm-root .lm-switch.is-on {
  background: var(--lm-solid);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-switch.is-on::after {
  transform: translateX(16px);
  background: var(--lm-solid-ink);
}

/* Skeleton & Empty States */
#st-lm-root .lm-skeleton {
  height: 76px;
  border-radius: var(--lm-radius-card);
  background: linear-gradient(90deg, var(--lm-recessed) 25%, var(--lm-pill) 50%, var(--lm-recessed) 75%);
  background-size: 200% 100%;
  animation: lmShimmer 1.3s ease-in-out infinite;
}

#st-lm-root .lm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 46px 20px;
  border-radius: 20px;
  border: 1px dashed var(--lm-line-strong);
  color: var(--lm-muted);
  font-size: 12.5px;
  text-align: center;
}

/* Windowed feed sentinel: keeps the DOM bounded on very large archives */
#st-lm-root .lm-jump-here {
  margin-top: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-ink);
  color: var(--lm-solid-ink);
  font-family: var(--lm-sans);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

#st-lm-root .lm-jump-here:active { opacity: 0.86; }

#st-lm-root .lm-feed-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 12px;
  margin: 6px 0 10px;
  font-family: var(--lm-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--lm-faint);
  cursor: pointer;
  border-radius: 12px;
}

#st-lm-root .lm-feed-more:hover {
  color: var(--lm-ink);
  background: var(--lm-recessed);
}

#st-lm-root .lm-empty i {
  font-size: 24px;
  opacity: 0.5;
}

/* Drag & Drop Overlay */
#st-lm-root [data-lm-part="dropzone"] {
  position: absolute;
  inset: 12px;
  z-index: 30;
  border-radius: 20px;
  border: 2px dashed var(--lm-ink);
  background: color-mix(in srgb, var(--lm-bg) 90%, transparent);
  backdrop-filter: blur(16px);
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--lm-ink);
  pointer-events: none;
}

#st-lm-root.is-dragging [data-lm-part="dropzone"] {
  display: flex;
}

#st-lm-root [data-lm-part="dropzone"] i {
  font-size: 30px;
}

/* Inline Delete Confirmation Popover */
#st-lm-root .lm-confirm-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
  border-radius: var(--lm-radius-pill);
  background: var(--lm-danger-bg);
  border: 1px solid rgba(239, 68, 68, 0.35);
}

#st-lm-root .lm-confirm-pill .lm-icon-btn {
  width: 26px;
  height: 26px;
  font-size: 11px;
}

#st-lm-root .lm-confirm-pill .lm-confirm-yes {
  background: var(--lm-danger);
  color: #fff;
}

/* ── "Browsing someone else" session banner (hidden unless previewing) ── */
#st-lm-root [data-lm-part="session-banner"] {
  display: none;
}

#st-lm-root [data-lm-part="session-banner"].is-on {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--lm-accent) 9%, var(--lm-recessed));
  border-bottom: 1px solid var(--lm-line);
  animation: lmFadeIn 0.18s ease;
}

#st-lm-root .lm-sb-eye {
  color: var(--lm-accent);
  font-size: 11px;
  flex-shrink: 0;
}

#st-lm-root .lm-sb-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 1.35;
  color: var(--lm-muted);
}

#st-lm-root .lm-sb-text b {
  color: var(--lm-ink);
  font-weight: 600;
}

#st-lm-root .lm-sb-back {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--lm-line-strong);
  background: transparent;
  color: var(--lm-ink);
  font-family: var(--lm-sans);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  max-width: 46%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-sb-back:active {
  background: var(--lm-pill-hover);
}

/* ── Jump-in-progress layer: hides the tavern's raw loading screen ── */
#st-lm-root [data-lm-part="switch-slot"] {
  position: absolute;
  inset: 0;
  z-index: 58;
  display: none;
}

#st-lm-root [data-lm-part="switch-slot"].is-on {
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--lm-ink) 16%, transparent);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
}

#st-lm-root .lm-switch-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: min(300px, 82%);
  padding: 26px 28px 22px;
  border-radius: 20px;
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-card-solid);
  background-image: linear-gradient(var(--lm-card-solid), var(--lm-card-solid));
  box-shadow: 0 24px 60px -20px var(--lm-shadow-deep);
  animation: lmConfirmPop 0.22s var(--lm-ease);
}

#st-lm-root .lm-switch-av {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  overflow: hidden;
  background: var(--lm-recessed);
  color: var(--lm-faint);
  font-size: 22px;
  animation: lmPulse 1.7s ease-in-out infinite;
}

#st-lm-root .lm-switch-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

#st-lm-root .lm-switch-title {
  font-size: 13px;
  color: var(--lm-muted);
  text-align: center;
}

#st-lm-root .lm-switch-title b {
  color: var(--lm-ink);
  font-weight: 700;
}

#st-lm-root .lm-switch-bar {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 3px;
  background: var(--lm-pill);
  overflow: hidden;
}

#st-lm-root .lm-switch-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  border-radius: 3px;
  background: var(--lm-ink);
  animation: lmSwitchBar 1.05s ease-in-out infinite;
}

#st-lm-root .lm-switch-hint {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.04em;
  color: var(--lm-faint);
}

/* A fact worth reading (who the tavern now speaks as) rather than a loading whisper */
#st-lm-root .lm-switch-hint.is-note {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--lm-sans);
  font-size: 11.5px;
  letter-spacing: 0;
  color: var(--lm-ink);
  margin-top: -4px;
  padding: 3px 11px 3px 4px;
  border-radius: var(--lm-radius-pill);
  border: 1px solid var(--lm-line);
  background: var(--lm-pill);
  animation: lmFadeIn 0.18s ease;
}

#st-lm-root .lm-switch-hint.is-note img {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  flex-shrink: 0;
}

@keyframes lmSwitchBar {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}

@keyframes lmPulse {
  0%, 100% { box-shadow: 0 0 0 2px var(--lm-line-strong); }
  50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--lm-ink) 9%, transparent); }
}

/* ── Cross-entity switcher: a full page inside the shell (mobile-first) ── */
#st-lm-root [data-lm-part="picker-slot"] {
  position: absolute;
  inset: 0;
  z-index: 55;
  display: none;
}

#st-lm-root [data-lm-part="picker-slot"].is-open {
  display: block;
}

#st-lm-root .lm-picker-scrim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--lm-ink) 12%, transparent);
  animation: lmFadeIn 0.16s ease;
}

#st-lm-root [data-lm-part="picker"] {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  /* Double-stacked tint: a full-page layer must be truly opaque, never a see-through ghost */
  background: var(--lm-card-solid);
  background-image: linear-gradient(var(--lm-card-solid), var(--lm-card-solid));
  border-radius: inherit;
  overflow: hidden;
  animation: lmPickerIn 0.2s var(--lm-ease);
}

#st-lm-root .lm-picker-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 16px 16px 10px;
}

#st-lm-root .lm-picker-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

#st-lm-root .lm-picker-eyebrow {
  font-family: var(--lm-mono);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--lm-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

#st-lm-root .lm-picker-title {
  font-family: var(--lm-serif);
  font-size: 21px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--lm-ink);
  line-height: 1.2;
}

#st-lm-root .lm-picker-search {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 16px 10px;
  padding: 0 12px;
  height: 38px;
  border-radius: 12px;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  color: var(--lm-faint);
  flex-shrink: 0;
}

#st-lm-root .lm-picker-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none !important;
  outline: none !important;
  background: transparent !important;
  box-shadow: none !important;
  padding: 0 !important;
  font-family: var(--lm-sans);
  font-size: 13px;
  color: var(--lm-ink);
}

#st-lm-root .lm-picker-input::placeholder {
  color: var(--lm-faint);
}

#st-lm-root .lm-picker-return {
  display: flex;
  align-items: center;
  gap: 9px;
  width: calc(100% - 32px);
  margin: 0 16px 8px;
  padding: 7px 10px;
  border-radius: 12px;
  border: 1px dashed var(--lm-line-strong);
  background: transparent;
  color: var(--lm-ink);
  text-align: left;
  cursor: pointer;
  flex-shrink: 0;
}

#st-lm-root .lm-picker-return:active {
  background: var(--lm-recessed);
}

#st-lm-root .lm-picker-return-text {
  flex: 1;
  min-width: 0;
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--lm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-picker-return-go {
  color: var(--lm-faint);
  flex-shrink: 0;
}

#st-lm-root .lm-picker-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 8px 8px;
}

#st-lm-root .lm-pick-row {
  position: relative;
  display: grid;
  grid-template-columns: 18px 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-bottom: 1px solid var(--lm-line);
  border-radius: 0;
  background: transparent;
  color: var(--lm-ink);
  text-align: left;
  cursor: pointer;
  content-visibility: auto;
  contain-intrinsic-size: auto 68px;
  transition: background-color 0.14s ease;
}

#st-lm-root .lm-pick-row:last-of-type {
  border-bottom: none;
}

#st-lm-root .lm-pick-row:active,
#st-lm-root .lm-pick-row:hover {
  background: var(--lm-card-hover);
}

#st-lm-root .lm-pick-row.is-viewing {
  background: linear-gradient(90deg, color-mix(in srgb, var(--lm-accent) 10%, transparent), transparent 72%);
}

#st-lm-root .lm-pick-row.is-viewing::before {
  content: "";
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 2px;
  background: var(--lm-ink);
}

#st-lm-root .lm-pick-idx {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.08em;
  color: var(--lm-faint);
  font-variant-numeric: tabular-nums;
}

#st-lm-root .lm-pick-portrait {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 58px;
  border-radius: 9px;
  overflow: hidden;
  background: var(--lm-recessed);
  border: 1px solid var(--lm-line);
  color: var(--lm-faint);
  font-size: 15px;
  flex-shrink: 0;
}

#st-lm-root .lm-pick-portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 22%;
  display: block;
}

#st-lm-root .lm-pick-portrait.is-tiny {
  width: 22px;
  height: 22px;
  border-radius: 7px;
}

#st-lm-root .lm-pick-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

#st-lm-root .lm-pick-name-row {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

#st-lm-root .lm-pick-star {
  flex-shrink: 0;
  font-size: 8px;
  color: color-mix(in srgb, #e0b162 76%, var(--lm-ink));
  opacity: 0.95;
}

/* Favourites filter — only rendered when the tavern actually has favourites */
#st-lm-root .lm-picker-chips {
  display: flex;
  gap: 6px;
  padding: 0 16px 9px;
  flex-shrink: 0;
}

#st-lm-root .lm-picker-chips:empty {
  display: none;
}

#st-lm-root .lm-pick-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--lm-line);
  background: transparent;
  color: var(--lm-muted);
  font-family: var(--lm-sans);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

#st-lm-root .lm-pick-chip b {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  font-weight: 700;
  opacity: 0.7;
}

#st-lm-root .lm-pick-chip i {
  font-size: 9px;
}

#st-lm-root .lm-pick-chip.is-active {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-pick-chip.is-active b {
  opacity: 0.6;
}

#st-lm-root .lm-pick-name {
  flex: 0 1 auto;
  min-width: 0;
  font-family: var(--lm-serif);
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--lm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-pick-sub {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.02em;
  color: var(--lm-faint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-pick-badge {
  font-family: var(--lm-mono);
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 3px 6px;
  border-radius: 5px;
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  flex-shrink: 0;
}

#st-lm-root .lm-pick-badge.is-soft {
  background: transparent;
  border: 1px solid var(--lm-line-strong);
  color: var(--lm-muted);
}

#st-lm-root .lm-pick-go {
  color: var(--lm-faint);
  font-size: 11px;
  flex-shrink: 0;
}

#st-lm-root .lm-picker-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 46px 20px;
  color: var(--lm-faint);
  font-size: 12px;
}

#st-lm-root .lm-picker-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 16px 12px;
  border-top: 1px solid var(--lm-line);
  font-family: var(--lm-mono);
  font-size: 9px;
  letter-spacing: 0.04em;
  color: var(--lm-faint);
  flex-shrink: 0;
}

#st-lm-root .lm-picker-tip {
  text-align: right;
  opacity: 0.85;
}

/* Away-from-home indicator on the always-visible toolbar switch */
#st-lm-root .lm-char-switch.is-previewing {
  border-color: color-mix(in srgb, var(--lm-accent) 46%, var(--lm-line-strong));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--lm-accent) 16%, transparent);
}

#st-lm-root .lm-char-switch.is-previewing img {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

@keyframes lmPickerIn {
  from { opacity: 0; transform: translateY(10px) scale(0.992); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* Themed In-App Confirmation Modal (replaces native window.confirm) */
#st-lm-root [data-lm-part="confirm-slot"] {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

#st-lm-root [data-lm-part="confirm-slot"].is-open {
  display: flex;
}

#st-lm-root .lm-confirm-scrim {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.44);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  animation: lmFadeIn 0.14s ease;
}

#st-lm-root .lm-confirm-card {
  position: relative;
  z-index: 1;
  width: min(336px, 100%);
  padding: 18px 18px 14px;
  border-radius: 18px;
  background: var(--lm-card-solid);
  border: 1px solid var(--lm-line-strong);
  box-shadow: 0 22px 54px -16px var(--lm-shadow-deep), 0 4px 16px -6px var(--lm-shadow);
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: lmConfirmPop 0.16s cubic-bezier(0.2, 0, 0, 1);
}

#st-lm-root .lm-confirm-title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--lm-ink);
  display: flex;
  align-items: center;
  gap: 8px;
}

#st-lm-root .lm-confirm-msg {
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--lm-muted);
  word-break: break-word;
}

#st-lm-root .lm-confirm-input {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--lm-line-strong) !important;
  background: var(--lm-recessed) !important;
  color: var(--lm-ink) !important;
  font-family: var(--lm-sans);
  font-size: 12.5px;
  outline: none !important;
}

#st-lm-root .lm-confirm-input:focus {
  border-color: var(--lm-solid) !important;
}

#st-lm-root .lm-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

#st-lm-root .lm-confirm-btn {
  height: 34px;
  padding: 0 16px;
  border-radius: var(--lm-radius-pill);
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-recessed);
  color: var(--lm-ink);
  font-family: var(--lm-sans);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.12s ease, opacity 0.12s ease, background-color 0.14s ease;
}

#st-lm-root .lm-confirm-btn:active {
  transform: scale(0.95);
}

#st-lm-root .lm-confirm-btn.is-primary {
  background: var(--lm-solid);
  color: var(--lm-solid-ink);
  border-color: var(--lm-solid);
}

#st-lm-root .lm-confirm-btn.is-danger {
  background: var(--lm-danger);
  color: #ffffff;
  border-color: var(--lm-danger);
}

@keyframes lmConfirmPop {
  from { opacity: 0; transform: scale(0.94) translateY(6px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

@keyframes lmSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes lmShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@keyframes lmFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes lmFadeUp {
  from { opacity: 0; transform: translate(-50%, 10px); }
  to { opacity: 1; transform: translate(-50%, 0); }
}

@keyframes lmSlideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

@keyframes lmSlideInRight {
  from { opacity: 0; transform: translateX(16px); }
  to { opacity: 1; transform: translateX(0); }
}

/* Mobile & Touch-First Adaptation */
@media (max-width: 720px), (hover: none) {
  #st-lm-root .lm-card-hover-actions {
    display: none !important;
  }
  #st-lm-root .lm-card-mobile-trigger {
    display: inline-flex !important;
  }
  #st-lm-root [data-lm-part="card"].is-editing .lm-card-hover-actions {
    display: inline-flex !important;
    opacity: 1 !important;
  }
  #st-lm-root [data-lm-part="card"].is-editing .lm-card-mobile-trigger {
    display: none !important;
  }
}

@media (max-width: 720px) {
  #st-lm-root {
    padding: 0;
  }
  #st-lm-root [data-lm-part="shell"] {
    width: 100% !important;
    height: 100vh !important;
    height: 100dvh !important;
    max-height: 100dvh !important;
    border-radius: 0;
    border: none;
    padding-top: env(safe-area-inset-top, 0px);
  }
  #st-lm-root .lm-icon-btn {
    width: 30px;
    height: 30px;
    font-size: 13px;
  }
  #st-lm-root .lm-tool-group {
    padding: 2px;
    gap: 1px;
  }
  #st-lm-root [data-lm-part="toolbar"] .lm-icon-btn {
    width: 28px;
    height: 28px;
    font-size: 12.5px;
  }
  #st-lm-root [data-lm-part="controls"] {
    padding: 8px 12px;
    gap: 7px;
  }
  #st-lm-root .lm-search-box {
    flex: 1 1 100%;
    height: 38px;
  }
  #st-lm-root .lm-controls-right {
    width: 100%;
    justify-content: space-between;
  }
  #st-lm-root [data-lm-part="feed-scroll"] {
    padding: 10px 12px calc(24px + env(safe-area-inset-bottom, 0px));
  }
  #st-lm-root [data-lm-part="feed"].is-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  #st-lm-root [data-lm-part="peek-slot"].is-visible {
    position: absolute;
    inset: 0;
    flex: none;
    z-index: 25;
    width: 100%;
    min-width: 0;
    max-width: 100%;
    height: 100%;
    z-index: 22;
  }
  #st-lm-root [data-lm-part="peek"] {
    border-left: none;
  }
  #st-lm-root [data-lm-part="studio"],
  #st-lm-root [data-lm-part="backups"] {
    width: 100%;
    border-left: none;
  }
}

/* Prominent warning block inside a confirm dialog */
#st-lm-root .lm-confirm-warn {
  margin-top: 2px;
  padding: 9px 10px;
  border-radius: 9px;
  border-left: 3px solid var(--lm-danger);
  background: color-mix(in srgb, var(--lm-danger) 10%, transparent);
  color: var(--lm-ink);
  font-size: 11.5px;
  line-height: 1.55;
}

/* ── Self-drawn toasts ──────────────────────────────────────────────────── */
#st-lm-root .lm-toast-layer {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 10px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 70;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: min(92%, 420px);
  pointer-events: none;
}

#st-lm-root .lm-toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 8px 14px;
  border-radius: var(--lm-radius-pill);
  border: 1px solid var(--lm-line-strong);
  background: var(--lm-card-solid);
  box-shadow: 0 14px 32px -14px var(--lm-shadow-deep), 0 2px 6px -2px var(--lm-shadow);
  color: var(--lm-ink);
  font-size: 12px;
  line-height: 1.45;
  animation: lmToastIn 0.2s var(--lm-ease);
}

#st-lm-root .lm-toast.is-out {
  animation: lmToastOut 0.22s var(--lm-ease) forwards;
}

#st-lm-root .lm-toast i {
  font-size: 12px;
  flex-shrink: 0;
  opacity: 0.9;
}

#st-lm-root .lm-toast.is-success i { color: #0f9d58; }
#st-lm-root .lm-toast.is-info i { color: var(--lm-accent); }
#st-lm-root .lm-toast.is-warning i { color: #d97706; }
#st-lm-root .lm-toast.is-error i { color: var(--lm-danger); }

#st-lm-root .lm-toast.is-error {
  border-color: color-mix(in srgb, var(--lm-danger) 42%, var(--lm-line-strong));
}

#st-lm-root .lm-toast-msg {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

@keyframes lmToastIn {
  from { opacity: 0; transform: translateY(-8px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes lmToastOut {
  to { opacity: 0; transform: translateY(-6px) scale(0.98); }
}

/* ── Full-text index status strip ───────────────────────────────────────── */
#st-lm-root [data-lm-part="index-strip"] {
  display: none;
  align-items: center;
  gap: 10px;
  padding: 7px 14px;
  border-bottom: 1px solid var(--lm-line);
  background: color-mix(in srgb, var(--lm-ink) 4%, var(--lm-card-solid));
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-muted);
  flex-shrink: 0;
}

#st-lm-root [data-lm-part="index-strip"].is-on {
  display: flex;
}

#st-lm-root .lm-idx-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-idx-label i {
  font-size: 10px;
  opacity: 0.85;
}

#st-lm-root .lm-idx-bar {
  position: relative;
  width: 84px;
  height: 3px;
  border-radius: 3px;
  background: var(--lm-pill);
  overflow: hidden;
  flex-shrink: 0;
}

#st-lm-root .lm-idx-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 3px;
  background: var(--lm-ink);
  transition: width 0.18s var(--lm-ease);
}

#st-lm-root [data-lm-part="index-strip"].is-ready {
  color: var(--lm-ink);
}

#st-lm-root [data-lm-part="index-strip"].is-warn {
  color: var(--lm-warn, #b4701f);
}

/* ── Backup preview ──────────────────────────────────────────────────────
   A backup gets its own opaque, full-cover sheet: the backup's facts on top,
   its last messages below. It never borrows the translucent inline peek, so
   nothing from the drawer or the list can bleed through it. */
#st-lm-root [data-lm-part="bpeek-slot"] {
  display: none;
}

#st-lm-root [data-lm-part="bpeek-slot"].is-open {
  display: flex;
  position: absolute;
  inset: 0;
  z-index: 40;
  background: var(--lm-card-solid);
  animation: lmFadeIn 0.14s ease;
}

#st-lm-root .lm-bpeek {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--lm-card-solid);
}

#st-lm-root .lm-bpeek-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 13px;
  border-bottom: 1px solid var(--lm-line);
  flex-shrink: 0;
}

#st-lm-root .lm-bpeek-head-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

#st-lm-root .lm-bpeek-eyebrow {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--lm-faint);
}

#st-lm-root .lm-bpeek-title {
  font-family: var(--lm-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--lm-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

#st-lm-root .lm-bpeek-sub {
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-faint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-bpeek-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

#st-lm-root .lm-bpeek .lm-peek-body {
  padding-top: 12px;
}

/* ── Matched context inside a search hit ─────────────────────────────────
   Appended as the last child of the card, so it inherits each theme's card
   frame instead of guessing at every theme's internal structure. */
#st-lm-root .lm-ctx {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed var(--lm-line);
}

#st-lm-root .lm-ctx-chip {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 6px;
  padding: 5px 11px;
  border: 1px solid var(--lm-line);
  border-radius: 999px;
  background: var(--lm-pill);
  color: var(--lm-muted);
  font-family: var(--lm-mono);
  font-size: 10.5px;
  line-height: 1;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: color 0.16s var(--lm-ease), background 0.16s var(--lm-ease);
}

#st-lm-root .lm-ctx-chip i {
  font-size: 9.5px;
  opacity: 0.8;
}

#st-lm-root .lm-ctx-chip:hover,
#st-lm-root .lm-ctx-chip.is-open {
  color: var(--lm-ink);
  background: color-mix(in srgb, var(--lm-ink) 9%, var(--lm-card-solid));
}

#st-lm-root .lm-ctx-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--lm-ink) 4%, var(--lm-card-solid));
  border-left: 2px solid color-mix(in srgb, var(--lm-ink) 26%, transparent);
  font-size: 12px;
  line-height: 1.6;
  color: var(--lm-ink);
  /* Three windows of five floors gets tall; bound it so the card stays scannable */
  max-height: 42vh;
  overflow-y: auto;
  overscroll-behavior: contain;
}

#st-lm-root .lm-ctx-body.is-loading,
#st-lm-root .lm-ctx-body.is-error {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  color: var(--lm-muted);
  font-family: var(--lm-mono);
  font-size: 10.5px;
}

#st-lm-root .lm-ctx-body.is-error {
  border-left-color: var(--lm-warn, #b4701f);
  color: var(--lm-warn, #b4701f);
}

#st-lm-root .lm-ctx-head {
  font-family: var(--lm-mono);
  font-size: 10px;
  color: var(--lm-muted);
  text-transform: uppercase;
}

#st-lm-root .lm-ctx-window + .lm-ctx-window {
  padding-top: 10px;
  border-top: 1px dashed var(--lm-line);
}

#st-lm-root .lm-ctx-msg {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  opacity: 0.66;
}

#st-lm-root .lm-ctx-msg.is-hit {
  opacity: 1;
}

#st-lm-root .lm-ctx-who {
  display: flex;
  flex-direction: column;
  font-family: var(--lm-mono);
  font-size: 9.5px;
  line-height: 1.3;
  color: var(--lm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#st-lm-root .lm-ctx-msg.is-hit .lm-ctx-who {
  color: var(--lm-ink);
}

#st-lm-root .lm-ctx-who i {
  font-style: normal;
  opacity: 0.9;
}

#st-lm-root .lm-ctx-who b {
  font-weight: 600;
  opacity: 0.65;
}

#st-lm-root .lm-ctx-text {
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
  color: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

#st-lm-root .lm-ctx-msg.is-hit .lm-ctx-text {
  color: var(--lm-ink);
}

#st-lm-root .lm-ctx-text mark {
  padding: 1px 3px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--lm-ink) 26%, transparent);
  color: var(--lm-ink);
  font-weight: 600;
}

/* A grid cell is too narrow for a name column, so the context stacks there */
#st-lm-root [data-lm-part="feed"].is-grid .lm-ctx-msg {
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
}

@media (prefers-reduced-motion: reduce) {
  #st-lm-root,
  #st-lm-root * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;
  return { CSS };
})();
