// Base styles part · Tokens, scrollbars, icons, toolbar, timelines, controls
LM.styles = LM.styles || [];
LM.styles.push(`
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

/* -- Switch-only: show just the switch card, no panel backdrop/shell.
   The card stays inside #st-lm-root so it inherits all current theme vars. -- */
#st-lm-root.is-switch-only {
  opacity: 1;
  pointer-events: none;
}
#st-lm-root.is-switch-only [data-lm-part="backdrop"],
#st-lm-root.is-switch-only [data-lm-part="shell"] > :not([data-lm-part="switch-slot"]) {
  display: none !important;
}
#st-lm-root.is-switch-only [data-lm-part="shell"] {
  width: 100%;
  height: 100%;
  background: none;
  border: 0;
  box-shadow: none;
  transform: none;
  pointer-events: none;
}
`);
