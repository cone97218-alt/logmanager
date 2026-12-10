// Cross-entity switcher: a self-contained page inside the shell. It renders into its own
// slot and only reads entity metadata, so it was extracted verbatim from renderer.js.
LM.pickerPanel = ({ getRoot, deps }) => {
  function pickerRowHtml(entity, idx, s) {
    const isViewing = s.ctx?.key === entity.key;
    const isSession = s.sessionCtx?.key === entity.key;
    const meta = [];
    if (entity.kind === 'group') meta.push(`${entity.memberCount || 0} 位成员`);
    else if (entity.tags?.length) meta.push(entity.tags.slice(0, 2).join(' · '));
    if (entity.lastChat) meta.push(`最近 · ${entity.lastChat}`);
    return `
      <button type="button" class="lm-pick-row ${isViewing ? 'is-viewing' : ''} ${isSession ? 'is-session' : ''}"
        data-action="pick-entity" data-key="${deps.escapeHtml(entity.key)}" role="option" aria-selected="${isViewing}">
        <span class="lm-pick-idx">${String(idx + 1).padStart(2, '0')}</span>
        <span class="lm-pick-portrait">${entity.avatarUrl
          ? `<img src="${deps.escapeHtml(entity.avatarUrl)}" alt="" loading="lazy" decoding="async">`
          : deps.icons.render(entity.kind === 'group' ? 'group' : 'character')}</span>
        <span class="lm-pick-main">
          <span class="lm-pick-name-row">
            <span class="lm-pick-name">${deps.escapeHtml(entity.name)}</span>
            ${entity.fav ? `<i class="lm-pick-star fa-solid fa-star" title="已收藏" aria-label="收藏"></i>` : ''}
          </span>
          <span class="lm-pick-sub">${deps.escapeHtml(meta.join(' · ') || (entity.kind === 'group' ? '群组' : '角色'))}</span>
        </span>
        ${isSession
          ? `<span class="lm-pick-badge">当前</span>`
          : isViewing
            ? `<span class="lm-pick-badge is-soft">浏览中</span>`
            : `<span class="lm-pick-go">${deps.icons.render('chevronRight')}</span>`}
      </button>
    `;
  }

  // A freshly opened picker rises in; filtering inside it must not blink, so the class is
  // only applied on the open transition and removed again once the last row has landed.
  let wasOpen = false;

  function staggerRows(listEl) {
    const rows = [...new Set([...listEl.children, ...listEl.querySelectorAll('button')])];
    rows.forEach((el, i) => {
      el.style.animationDelay = `${Math.min(i, 14) * 24}ms`;
    });
    listEl.classList.add('is-fresh');
    LM.env.host.setTimeout(() => {
      listEl.classList.remove('is-fresh');
      rows.forEach((el) => { el.style.animationDelay = ''; });
    }, 900);
  }

  function render() {
    const slot = getRoot()?.querySelector('[data-lm-part="picker-slot"]');
    if (!slot) return;
    const s = deps.store.state;

    if (!s.pickerOpen) {
      wasOpen = false;
      slot.classList.remove('is-open');
      slot.innerHTML = '';
      return;
    }

    const fresh = !wasOpen;
    wasOpen = true;

    slot.classList.add('is-open');

    const activeTheme = deps.themeEngine.getActiveTheme();
    const all = Array.isArray(s.entities) ? s.entities : [];
    const q = s.pickerQuery.trim().toLowerCase();
    const favCount = all.filter((e) => e.fav).length;
    const list = all.filter((e) => {
      if (s.pickerFavOnly && !e.fav) return false;
      if (!q) return true;
      return e.name.toLowerCase().includes(q) || String(e.lastChat || '').toLowerCase().includes(q);
    });
    const previewing = deps.isAway(s) && Boolean(s.sessionCtx?.valid);

    // Mount the shell ONCE so the search input survives filtering (no IME / focus loss)
    let card = slot.querySelector('[data-lm-part="picker"]');
    if (!card) {
      const meta = activeTheme?.pickerMeta || {};
      slot.innerHTML = `
        <div class="lm-picker-scrim" data-action="close-picker"></div>
        <div data-lm-part="picker" role="dialog" aria-modal="true" aria-label="${deps.escapeHtml(meta.title || '切换角色')}">
          <div class="lm-picker-head">
            <div class="lm-picker-heading">
              <span class="lm-picker-eyebrow">${deps.escapeHtml(meta.eyebrow || 'SELECT PORTRAIT · 档案目录')}</span>
              <span class="lm-picker-title">${deps.escapeHtml(meta.title || '切换角色')}</span>
            </div>
            <button type="button" class="lm-icon-btn" data-action="close-picker" title="关闭" aria-label="关闭">${deps.icons.render('close')}</button>
          </div>
          <div class="lm-picker-search">
            ${deps.icons.render('search')}
            <input type="text" class="lm-picker-input" placeholder="${deps.escapeHtml(meta.placeholder || '搜索角色 / 群组…')}" autocomplete="off" spellcheck="false" value="${deps.escapeHtml(s.pickerQuery)}">
            <button type="button" class="lm-icon-btn lm-picker-clear" data-action="clear-picker-query" title="清空搜索" aria-label="清空搜索">${deps.icons.render('clear')}</button>
          </div>
          <div class="lm-picker-chips"></div>
          <div class="lm-picker-return-slot"></div>
          <div class="lm-picker-list" data-lm-part="picker-list" role="listbox" aria-label="角色与群组"></div>
          <div class="lm-picker-foot"><span class="lm-picker-count"></span><span class="lm-picker-tip">${deps.escapeHtml(meta.tip || '点选只切换浏览 · 不会离开当前聊天')}</span></div>
        </div>
      `;
      card = slot.querySelector('[data-lm-part="picker"]');
    }

    const returnSlot = card.querySelector('.lm-picker-return-slot');
    if (returnSlot) {
      returnSlot.innerHTML = previewing ? `
        <button type="button" class="lm-picker-return" data-action="back-to-session">
          <span class="lm-pick-portrait is-tiny">${s.sessionCtx.avatarUrl ? `<img src="${deps.escapeHtml(s.sessionCtx.avatarUrl)}" alt="">` : ''}</span>
          <span class="lm-picker-return-text">正在预览「${deps.escapeHtml(s.ctx.name || '')}」· 回到「${deps.escapeHtml(s.sessionCtx.name || '')}」</span>
          <span class="lm-picker-return-go">${deps.icons.render('chevronRight')}</span>
        </button>` : '';
    }

    const chipsEl = card.querySelector('.lm-picker-chips');
    if (chipsEl) {
      chipsEl.innerHTML = favCount
        ? `<button type="button" class="lm-pick-chip ${s.pickerFavOnly ? '' : 'is-active'}" data-action="picker-fav-filter" data-fav="0">全部 <b>${all.length}</b></button>
           <button type="button" class="lm-pick-chip ${s.pickerFavOnly ? 'is-active' : ''}" data-action="picker-fav-filter" data-fav="1"><i class="fa-fw fa-solid fa-star" aria-hidden="true"></i>收藏 <b>${favCount}</b></button>`
        : '';
    }

    const listEl = card.querySelector('[data-lm-part="picker-list"]');
    if (listEl) {
      listEl.innerHTML = typeof activeTheme?.slots?.renderCharacterPicker === 'function'
        ? activeTheme.slots.renderCharacterPicker({ entities: list, state: s, escapeHtml: deps.escapeHtml, icons: deps.icons })
        : (list.length
          ? list.map((entity, idx) => pickerRowHtml(entity, idx, s)).join('')
          : `<div class="lm-picker-empty">${deps.icons.render('empty')}<span>${q ? '没有匹配的角色' : (s.pickerFavOnly ? '还没有收藏任何角色' : '还没有任何角色')}</span></div>`);
      if (fresh) staggerRows(listEl);
    }

    const countEl = card.querySelector('.lm-picker-count');
    if (countEl) countEl.textContent = s.pickerFavOnly
      ? `收藏 ${favCount} · 共 ${all.length}`
      : `${all.length} 个角色 / 群组`;
    const clearBtn = card.querySelector('.lm-picker-clear');
    if (clearBtn) clearBtn.style.display = q ? '' : 'none';
  }

  /** Switch the panel to browse another entity (never touches the live session). */

  return { render };
};
