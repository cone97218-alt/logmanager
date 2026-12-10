// Base styles part · Studio & backups drawers, preferences, states
LM.styles = LM.styles || [];
LM.styles.push(`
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
  color: var(--lm-muted);  font-size: 12.5px;
  text-align: center;
}

/* Why the read failed, kept on screen: a toast is gone before a phone user can copy it */
#st-lm-root .lm-empty-detail {
  font-family: var(--lm-mono);
  font-size: 10.5px;
  color: var(--lm-accent);
  opacity: 0.85;
  word-break: break-word;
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

`);
