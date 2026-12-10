// Confirm / prompt dialogs, self-drawn (never the browser's native confirm).
// Extracted from renderer.js verbatim; the renderer only needs isOpen() plus the three
// entry points, so the resolve state can live here instead of in the view layer.
LM.dialogs = ({ getRoot, deps }) => {
  let confirmResolver = null;
  let confirmMode = 'confirm'; // 'confirm' | 'prompt'

  function close(accepted = false) {
    const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
    let result = accepted === 'extra' ? 'extra' : Boolean(accepted);
    if (confirmMode === 'prompt') {
      const input = slot?.querySelector('.lm-confirm-input');
      result = accepted ? (input ? input.value : '') : null;
    }
    if (slot) {
      slot.classList.remove('is-open');
      slot.innerHTML = '';
    }
    const resolve = confirmResolver;
    confirmResolver = null;
    confirmMode = 'confirm';
    if (resolve) resolve(result);
  }

  function confirm({ title = '请确认', message = '', confirmLabel = '确认', cancelLabel = '取消', danger = false, warn = '', extraLabel = '' } = {}) {
    if (confirmResolver) close(false);
    const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
    if (!slot) return Promise.resolve(true);

    return new Promise((resolve) => {
      confirmResolver = resolve;
      confirmMode = 'confirm';
      slot.innerHTML = `
        <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
        <div class="lm-confirm-card" role="alertdialog" aria-modal="true" aria-label="${deps.escapeHtml(title)}">
          <div class="lm-confirm-title">${deps.escapeHtml(title)}</div>
          <div class="lm-confirm-msg">${deps.escapeHtml(message)}</div>
          ${warn ? `<div class="lm-confirm-warn">${deps.escapeHtml(warn)}</div>` : ''}
          <div class="lm-confirm-actions">
            <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${deps.escapeHtml(cancelLabel)}</button>
            ${extraLabel ? `<button type="button" class="lm-confirm-btn" data-action="confirm-extra">${deps.escapeHtml(extraLabel)}</button>` : ''}
            <button type="button" class="lm-confirm-btn ${danger ? 'is-danger' : 'is-primary'}" data-action="confirm-ok">${deps.escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;
      slot.classList.add('is-open');
    });
  }

  function prompt({ title = '请输入', message = '', placeholder = '', defaultValue = '', confirmLabel = '确定', cancelLabel = '取消' } = {}) {
    if (confirmResolver) close(false);
    const slot = getRoot()?.querySelector('[data-lm-part="confirm-slot"]');
    if (!slot) return Promise.resolve(null);

    return new Promise((resolve) => {
      confirmResolver = resolve;
      confirmMode = 'prompt';
      slot.innerHTML = `
        <div class="lm-confirm-scrim" data-action="confirm-cancel"></div>
        <div class="lm-confirm-card" role="dialog" aria-modal="true" aria-label="${deps.escapeHtml(title)}">
          <div class="lm-confirm-title">${deps.escapeHtml(title)}</div>
          ${message ? `<div class="lm-confirm-msg">${deps.escapeHtml(message)}</div>` : ''}
          <input type="text" class="lm-confirm-input" value="${deps.escapeHtml(defaultValue)}" placeholder="${deps.escapeHtml(placeholder)}" autocomplete="off" spellcheck="false">
          <div class="lm-confirm-actions">
            <button type="button" class="lm-confirm-btn" data-action="confirm-cancel">${deps.escapeHtml(cancelLabel)}</button>
            <button type="button" class="lm-confirm-btn is-primary" data-action="confirm-ok">${deps.escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;
      slot.classList.add('is-open');
      const input = slot.querySelector('.lm-confirm-input');
      if (input) {
        input.focus();
        input.select();
        input.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); close(true); }
        });
      }
    });
  }

  function isOpen() {
    return Boolean(confirmResolver);
  }

  return { confirm, prompt, close, isOpen };
};
