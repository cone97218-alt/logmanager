// Base styles part · Confirm modal, mobile pass, toasts, search surfaces
LM.styles = LM.styles || [];
LM.styles.push(`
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
`);
