// Live story peek and the backup preview that replaces it. Both render message lists into
// their own slots; the peek module keeps no state of its own, it only reads store.state.
LM.peekPanel = ({ getRoot, deps }) => {
  function peekMsgHtml(m) {
    const ts = deps.parseTimestamp(m.sendDate);
    const dateLabel = ts ? deps.formatCompactDate(ts) : (m.sendDate || '');
    // Defensive: one 200KB message must never bloat the DOM
    const text = m.mes.length > 2000 ? `${m.mes.slice(0, 2000)}…` : m.mes;
    return `
      <div class="lm-peek-msg ${m.isUser ? 'is-user' : ''}">
        <div class="lm-peek-msg-head">
          <span class="lm-peek-msg-name">${deps.escapeHtml(m.name)}</span>
          <span class="lm-peek-msg-date">${deps.escapeHtml(dateLabel)}</span>
        </div>
        <div class="lm-peek-msg-text">${deps.escapeHtml(text)}</div>
      </div>
    `;
  }

  function render() {
    const slot = getRoot().querySelector('[data-lm-part="peek-slot"]');
    if (!slot) return;
    const s = deps.store.state;
    const isMobile = deps.host.innerWidth <= 720;
    // A backup preview owns a full-cover sheet of its own, so the inline peek must step aside
    const shouldShow = !(s.peekIsBackup && s.peekFile)
      && (Boolean(s.peekFile) || (s.layout === 'split' && !isMobile));

    if (!shouldShow) {
      slot.classList.remove('is-visible');
      slot.innerHTML = '';
      return;
    }

    slot.classList.add('is-visible');

    // Mount outer <aside> ONCE so switching chats or finishing load NEVER replays slide-in animation (zero flicker!)
    let aside = slot.querySelector('[data-lm-part="peek"]');
    if (!aside) {
      slot.innerHTML = `
        <aside data-lm-part="peek">
          <div class="lm-peek-head">
            <div class="lm-peek-head-left">
              <span class="lm-peek-title"></span>
              <span class="lm-peek-sub"></span>
            </div>
            <div class="lm-peek-actions" style="display:inline-flex;gap:4px;flex-shrink:0"></div>
          </div>
          <div class="lm-peek-body"></div>
        </aside>
      `;
      aside = slot.querySelector('[data-lm-part="peek"]');
    }

    const titleEl = aside.querySelector('.lm-peek-title');
    const subEl = aside.querySelector('.lm-peek-sub');
    const actionsEl = aside.querySelector('.lm-peek-actions');
    const bodyEl = aside.querySelector('.lm-peek-body');

    if (!s.peekFile) {
      titleEl.textContent = '剧情速览';
      titleEl.title = '剧情速览';
      subEl.textContent = '选择左侧任意存档即可预览';
      actionsEl.innerHTML = `<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${deps.icons.render('close')}</button>`;
      bodyEl.innerHTML = `
        <div class="lm-empty" style="border:none;margin:auto 0">
          ${deps.icons.render('peek')}
          <span>点选左侧存档即可速览末尾对话</span>
        </div>
      `;
      return;
    }

    titleEl.textContent = s.peekFile;
    titleEl.title = s.peekFile;
    const away = deps.isAway(s);
    subEl.textContent = (s.peekLoading
      ? '正在读取对话正文…'
      : (s.peekData ? `末尾 ${s.peekData.messages?.length || 0} / 共 ${s.peekData.total || 0} 条消息` : ''))
      + (away ? ' · 预览，未切换' : '');

    const primaryAction = `<button type="button" class="lm-icon-btn is-active" data-action="open-peeked" data-file="${deps.escapeHtml(s.peekFile)}" title="${away ? '切换到该角色并加载此对话' : '加载此对话'}">${deps.icons.render(away ? 'switchChar' : 'openArrow')}</button>`;

    actionsEl.innerHTML = `${primaryAction}<button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭速览">${deps.icons.render('close')}</button>`;

    const bodyHtml = s.peekLoading
      ? `${s.peekSeed
        ? `<div class="lm-peek-msg is-seed">
             <div class="lm-peek-msg-head"><span class="lm-peek-msg-name">最后一条</span><span class="lm-peek-msg-date">读取中…</span></div>
             <div class="lm-peek-msg-text">${deps.escapeHtml(s.peekSeed)}</div>
           </div>`
        : ''}<div class="lm-skeleton"></div>`
      : (s.peekData?.messages?.length
        ? s.peekData.messages.map(peekMsgHtml).join('')
        : `<div class="lm-empty" style="border:none;margin:auto 0">${deps.icons.render('empty')}<span>该存档暂无消息正文</span></div>`);

    bodyEl.innerHTML = bodyHtml;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // Backup preview: its own opaque full-cover sheet (header = the backup's
  // facts, body = the last messages). Never shares the translucent peek pane,
  // which is why it used to read as frosted glass over the drawer.
  // ═══════════════════════════════════════════════════════════════════════
  function renderBackup() {
    const slot = getRoot()?.querySelector('[data-lm-part="bpeek-slot"]');
    if (!slot) return;
    const s = deps.store.state;
    const active = Boolean(s.peekIsBackup && s.peekFile);
    if (!active) {
      if (slot.classList.contains('is-open')) {
        slot.classList.remove('is-open');
        slot.innerHTML = '';
      }
      return;
    }

    const meta = (s.backups || []).find((b) => b.fileName === s.peekFile) || null;
    const bits = [];
    if (meta?.timestamp) bits.push(deps.formatCompactDate(meta.timestamp));
    if (meta?.fileSizeStr) bits.push(meta.fileSizeStr);
    if (meta?.messageCount) bits.push(`${meta.messageCount} 条消息`);
    const subText = s.peekLoading
      ? '正在读取备份正文…'
      : (bits.length ? bits.join(' · ') : `${s.peekData?.messages?.length || 0} 条消息`);

    let sheet = slot.querySelector('.lm-bpeek');
    if (!sheet) {
      slot.innerHTML = `
        <section class="lm-bpeek" role="dialog" aria-label="备份预览">
          <header class="lm-bpeek-head">
            <div class="lm-bpeek-head-main">
              <div class="lm-bpeek-eyebrow">备份预览</div>
              <div class="lm-bpeek-title"></div>
              <div class="lm-bpeek-sub"></div>
            </div>
            <div class="lm-bpeek-actions"></div>
          </header>
          <div class="lm-peek-body lm-bpeek-body"></div>
        </section>
      `;
      sheet = slot.querySelector('.lm-bpeek');
      slot.classList.add('is-open');
    } else if (!slot.classList.contains('is-open')) {
      slot.classList.add('is-open');
    }

    const titleEl = sheet.querySelector('.lm-bpeek-title');
    if (titleEl) {
      titleEl.textContent = s.peekFile;
      titleEl.title = s.peekFile;
    }
    const subEl = sheet.querySelector('.lm-bpeek-sub');
    if (subEl) subEl.textContent = subText;

    const actionsEl = sheet.querySelector('.lm-bpeek-actions');
    actionsEl.innerHTML = `
      <button type="button" class="lm-icon-btn" data-action="backup-download" data-backup="${deps.escapeHtml(s.peekFile)}" title="下载 JSONL 备份">${deps.icons.render('exportJsonl')}</button>
      <button type="button" class="lm-icon-btn is-active" data-action="backup-restore" data-backup="${deps.escapeHtml(s.peekFile)}" title="还原为一份新存档">${deps.icons.render('restore')}</button>
      <button type="button" class="lm-icon-btn" data-action="close-peek" title="关闭预览">${deps.icons.render('close')}</button>
    `;

    const bodyEl = sheet.querySelector('.lm-bpeek-body');
    bodyEl.innerHTML = s.peekLoading
      ? '<div class="lm-skeleton"></div><div class="lm-skeleton"></div><div class="lm-skeleton"></div>'
      : (s.peekData?.messages?.length
        ? s.peekData.messages.map(peekMsgHtml).join('')
        : `<div class="lm-empty" style="border:none;margin:auto 0">${deps.icons.render('empty')}<span>该备份里没有可预览的消息正文</span></div>`);
  }

  return { render, renderBackup };
};
