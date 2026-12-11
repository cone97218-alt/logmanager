// Base styles part · Session banner, jump layer, cross-entity picker
LM.styles = LM.styles || [];
LM.styles.push(`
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

/* ── Standalone jump card for requests coming from other scripts.
   No panel, no scrim, no backdrop-filter: the card just floats over the chat. ── */
#st-lm-switch-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: none;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
#st-lm-switch-overlay.is-on {
  display: flex;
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

#st-lm-root .lm-switch-card, #st-lm-switch-overlay .lm-switch-card {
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

/* 独立浮层不依赖 color-mix / rgb(from) 主题派生色：Android WebView 上可能整个声明失效，
   结果就是「有弹窗但透明」。直接用酒馆原生主题变量兜一个不透明底色。 */
#st-lm-switch-overlay .lm-switch-card {
  background: var(--SmartThemeChatTintColor, rgba(32, 32, 34, 0.97));
  border: 1px solid var(--SmartThemeQuoteColor, rgba(150, 150, 160, 0.55));
  color: var(--SmartThemeBodyColor, #f4f4f5);
  box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.7);
}
#st-lm-switch-overlay .lm-switch-title,
#st-lm-switch-overlay .lm-switch-title b,
#st-lm-switch-overlay .lm-switch-hint {
  color: var(--SmartThemeBodyColor, #f4f4f5);
}

#st-lm-root .lm-switch-av, #st-lm-switch-overlay .lm-switch-av {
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

#st-lm-root .lm-switch-av img, #st-lm-switch-overlay .lm-switch-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

#st-lm-root .lm-switch-title, #st-lm-switch-overlay .lm-switch-title {
  font-size: 13px;
  color: var(--lm-muted);
  text-align: center;
}

#st-lm-root .lm-switch-title b, #st-lm-switch-overlay .lm-switch-title b {
  color: var(--lm-ink);
  font-weight: 700;
}

#st-lm-root .lm-switch-bar, #st-lm-switch-overlay .lm-switch-bar {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 3px;
  background: var(--lm-pill);
  overflow: hidden;
}

#st-lm-root .lm-switch-bar i, #st-lm-switch-overlay .lm-switch-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  border-radius: 3px;
  background: var(--lm-ink);
  animation: lmSwitchBar 1.05s ease-in-out infinite;
}

#st-lm-root .lm-switch-hint, #st-lm-switch-overlay .lm-switch-hint {
  font-family: var(--lm-mono);
  font-size: 9.5px;
  letter-spacing: 0.04em;
  color: var(--lm-faint);
}

/* A fact worth reading (who the tavern now speaks as) rather than a loading whisper */
#st-lm-root .lm-switch-hint.is-note, #st-lm-switch-overlay .lm-switch-hint.is-note {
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

#st-lm-root .lm-switch-hint.is-note img, #st-lm-switch-overlay .lm-switch-hint.is-note img {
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

/* Entrance cascade for a freshly opened picker: rows and their portraits arrive one after
   another instead of all at once. The class only exists during that transition, and the
   per-row delay is set inline by picker.js, so filtering never replays it. */
#st-lm-root .lm-picker-list.is-fresh > *,
#st-lm-root .lm-picker-list.is-fresh button {
  animation: lmPickRise 0.32s var(--lm-ease) both;
}

@keyframes lmPickRise {
  from {
    opacity: 0;
    transform: translateY(7px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  #st-lm-root .lm-picker-list.is-fresh > *,
  #st-lm-root .lm-picker-list.is-fresh button {
    animation: none;
  }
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

`);
