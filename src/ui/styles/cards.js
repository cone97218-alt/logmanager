// Base styles part · Chat cards, action sheet, live peek, batch dock
LM.styles = LM.styles || [];
LM.styles.push(`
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

`);
