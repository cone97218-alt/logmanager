// Theme & patch studio drawer: rendered into its own slot, with no view of the list.
// Extracted from renderer.js verbatim; only the module-scope bindings were rebound.
LM.studioPanel = ({ getRoot, deps }) => {
  let category = 'all';

  // Each preference switch, mapped to the state key it mirrors.
  // tests/run.mjs fails if a role="switch" action in this file is missing here.
  const SWITCH_STATE = {
    'toggle-scrollbars': 'hideScrollbars',
    'toggle-confirm-switch': 'confirmBeforeSwitch',
    'toggle-confirm-new-chat': 'confirmBeforeNewChat',
    'toggle-confirm-char-switch': 'confirmBeforeCharacterSwitch',
    'toggle-remember-browsed': 'rememberBrowsed',
    'toggle-merge-notices': 'mergeTavernNotices',
    'toggle-switch-timing': 'showSwitchTiming',
    'toggle-takeover-rename': 'takeoverRename',
    'toggle-takeover-delete': 'takeoverDelete',
  };

  function switchValue(s, key) {
    // This one defaults to ON when it was never written, so it reads as "not false"
    if (key === 'takeoverRename') return s.takeoverRename !== false;
    return Boolean(s[key]);
  }

  /** Repaint just the switches. A preference change must not rebuild the theme lists. */
  function renderSwitches() {
    const slot = getRoot().querySelector('[data-lm-part="studio-slot"]');
    if (!slot) return;
    const s = deps.store.state;
    for (const [action, key] of Object.entries(SWITCH_STATE)) {
      const el = slot.querySelector(`[data-action="${action}"]`);
      if (!el) continue;
      const on = switchValue(s, key);
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-checked', String(on));
    }
  }

  function render() {
    const slot = getRoot().querySelector('[data-lm-part="studio-slot"]');
    if (!slot) return;
    const s = deps.store.state;
    if (!s.studioOpen) {
      slot.innerHTML = '';
      return;
    }

    const activeTheme = deps.themeEngine.getActiveTheme();
    const allThemes = deps.themeEngine.listThemes();
    const filteredThemes = category === 'all'
      ? allThemes
      : allThemes.filter((t) => t.category === category);
    const patches = deps.themeEngine.listPatches();

    const catsHtml = `
      <div class="lm-theme-cats">
        <button type="button" class="lm-theme-cat ${category === 'all' ? 'is-active' : ''}" data-action="studio-cat" data-cat="all">全部 (${allThemes.length})</button>
        <button type="button" class="lm-theme-cat ${category === 'editorial' ? 'is-active' : ''}" data-action="studio-cat" data-cat="editorial">高定</button>
        <button type="button" class="lm-theme-cat ${category === 'app' ? 'is-active' : ''}" data-action="studio-cat" data-cat="app">仿 APP</button>
      </div>
    `;

    const themesHtml = filteredThemes.map((t) => {
      const [c1, c2] = t.swatch || ['#18181b', '#71717a'];
      const isAct = activeTheme?.id === t.id;
      return `
        <button type="button" class="lm-theme-row ${isAct ? 'is-active' : ''}" data-action="select-theme" data-theme="${deps.escapeHtml(t.id)}">
          <span class="lm-theme-swatch" style="background:linear-gradient(135deg, ${deps.escapeHtml(c1)}, ${deps.escapeHtml(c2)})"><i class="fa-fw ${deps.escapeHtml(t.icon)}" aria-hidden="true"></i></span>
          <span class="lm-theme-row-info">
            <span class="lm-theme-row-name">${deps.escapeHtml(t.name)}</span>
            <span class="lm-theme-row-desc">${deps.escapeHtml(t.description)}</span>
          </span>
          <span class="lm-theme-row-check">${isAct ? deps.icons.render('check') : ''}</span>
        </button>
      `;
    }).join('');

    const patchesHtml = patches.length
      ? patches.map((p) => `
        <div class="lm-patch-item">
          <div class="lm-patch-meta">
            <span class="lm-patch-name">${deps.escapeHtml(p.name)}</span>
            <span class="lm-patch-sub">${deps.escapeHtml(p.type.toUpperCase())} · ${p.source === 'url' ? deps.escapeHtml(p.url) : 'Inline'}</span>
          </div>
          <button type="button" class="lm-icon-btn ${p.enabled ? 'is-active' : ''}" data-action="patch-toggle" data-patch-id="${deps.escapeHtml(p.id)}" title="${p.enabled ? '已启用（点击停用）' : '已停用（点击启用）'}">${deps.icons.render('check')}</button>
          <button type="button" class="lm-icon-btn is-danger" data-action="patch-remove" data-patch-id="${deps.escapeHtml(p.id)}" title="移除补丁">${deps.icons.render('delete')}</button>
        </div>
      `).join('')
      : `<div style="font-size:11.5px;color:var(--lm-faint);padding:4px 2px">暂无自定义补丁，可在下方添加远程链接或 CSS 片段。</div>`;

    const existingAside = slot.querySelector('[data-lm-part="studio"]');
    if (existingAside) {
      const catsWrap = existingAside.querySelector('.lm-theme-cats-wrap');
      const themeList = existingAside.querySelector('.lm-theme-list');
      const patchList = existingAside.querySelector('.lm-patch-list');
      if (catsWrap) catsWrap.innerHTML = catsHtml;
      if (themeList) themeList.innerHTML = themesHtml;
      if (patchList) patchList.innerHTML = patchesHtml;
      renderSwitches();
      return;
    }

    slot.innerHTML = `
      <div class="lm-drawer-scrim" data-action="toggle-studio"></div>
      <aside data-lm-part="studio">
        <div class="lm-studio-head">
          <span class="lm-studio-title">
            <span class="lm-icon-medallion">${deps.icons.render('themes')}</span>
            <span>外观主题与补丁工坊</span>
          </span>
          <button type="button" class="lm-icon-btn" data-action="toggle-studio" title="关闭">${deps.icons.render('close')}</button>
        </div>
        <div class="lm-studio-body">
          <div>
            <div class="lm-studio-section-title">Themes · 外观主题 (${allThemes.length})</div>
            <div class="lm-theme-cats-wrap">${catsHtml}</div>
            <div class="lm-theme-list">${themesHtml}</div>
          </div>

          <div>
            <div class="lm-studio-section-title">Display · 显示与交互偏好</div>
            <div style="display:flex;flex-direction:column;gap:6px">
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">隐藏全局滚动条</span>
                  <span class="lm-pref-desc">关闭后将在列表与抽屉中显示原生滚动条</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.hideScrollbars)}" class="lm-switch ${s.hideScrollbars ? 'is-on' : ''}" data-action="toggle-scrollbars" title="切换隐藏滚动条"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">跳转聊天前二次确认</span>
                  <span class="lm-pref-desc">防止滑动列表时误触切走当前对话</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeSwitch)}" class="lm-switch ${s.confirmBeforeSwitch ? 'is-on' : ''}" data-action="toggle-confirm-switch" title="切换跳转二次确认"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">新建聊天前二次确认</span>
                  <span class="lm-pref-desc">点击新建对话按钮前先弹窗确认</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeNewChat)}" class="lm-switch ${s.confirmBeforeNewChat ? 'is-on' : ''}" data-action="toggle-confirm-new-chat" title="切换新建聊天二次确认"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">切换角色前二次确认</span>
                  <span class="lm-pref-desc">跨角色跳转会切换当前角色并加载对方存档，操作前先弹窗确认</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.confirmBeforeCharacterSwitch)}" class="lm-switch ${s.confirmBeforeCharacterSwitch ? 'is-on' : ''}" data-action="toggle-confirm-char-switch" title="切换角色二次确认"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">记住上次浏览的角色</span>
                  <span class="lm-pref-desc">关闭面板时若正在预览其他角色，下次打开回到该角色；关闭此选项则始终回到当前聊天角色</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.rememberBrowsed)}" class="lm-switch ${s.rememberBrowsed ? 'is-on' : ''}" data-action="toggle-remember-browsed" title="记住上次浏览的角色"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">合并酒馆的用户设定提示</span>
                  <span class="lm-pref-desc">酒馆切换聊天时会弹出“已自动选择用户设定”的提示；开启后由本面板统一显示，不再重复弹窗</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.mergeTavernNotices)}" class="lm-switch ${s.mergeTavernNotices ? 'is-on' : ''}" data-action="toggle-merge-notices" title="合并酒馆的用户设定提示"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">显示切换耗时日志</span>
                  <span class="lm-pref-desc">排查卡顿时开启：每次切换后额外提示一条耗时（角色 / 加载各多少毫秒），平时保持关闭</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.showSwitchTiming)}" class="lm-switch ${s.showSwitchTiming ? 'is-on' : ''}" data-action="toggle-switch-timing" title="显示切换耗时日志"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">接管其他脚本的重命名</span>
                  <span class="lm-pref-desc">其他脚本通过酒馆接口重命名聊天时，改由本面板询问新名字；只在面板打开时生效</span>
                </div>
                <button type="button" role="switch" aria-checked="${s.takeoverRename !== false}" class="lm-switch ${s.takeoverRename !== false ? 'is-on' : ''}" data-action="toggle-takeover-rename" title="接管其他脚本的重命名"></button>
              </div>
              <div class="lm-pref-row">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">接管其他脚本的删除</span>
                  <span class="lm-pref-desc">其他脚本发起删除时先由本面板确认。注意：取消只能让请求「成功但什么也没删」，因为无法向调用方说明「被否决」</span>
                </div>
                <button type="button" role="switch" aria-checked="${Boolean(s.takeoverDelete)}" class="lm-switch ${s.takeoverDelete ? 'is-on' : ''}" data-action="toggle-takeover-delete" title="接管其他脚本的删除"></button>
              </div>
              <div class="lm-pref-row lm-pref-row-stack">
                <div class="lm-pref-info">
                  <span class="lm-pref-title">隐藏指定标签内的内容</span>
                  <span class="lm-pref-desc">填入标签名（逗号分隔），标签里的内容不会出现在列表预览、剧情速览、搜索上下文里，也不参与全文搜索。支持 <code>think</code>、<code>&lt;details&gt;</code>、<code>.thought</code> 三种写法</span>
                </div>
                <div class="lm-hide-row">
                  <input type="text" class="lm-field lm-hide-tags" value="${deps.escapeHtml(s.hiddenTags)}" placeholder="例如：think, details, .thought" autocomplete="off" spellcheck="false">
                  ${s.hiddenTags ? `<button type="button" class="lm-icon-btn" data-action="clear-hide-tags" title="清空过滤规则" aria-label="清空过滤规则">${deps.icons.render('clear')}</button>` : ''}
                </div>
              </div>
            </div>
          </div>

          <div>
            <div class="lm-studio-section-title">Patches · 已加载补丁</div>
            <div class="lm-patch-list">${patchesHtml}</div>
          </div>

          <div>
            <div class="lm-studio-section-title">Add Patch · 添加远程或本地补丁</div>
            <form class="lm-patch-form" data-form="add-patch">
              <input type="text" class="lm-field" name="name" placeholder="补丁名称（可选）">
              <div style="display:flex;gap:6px">
                <select class="lm-field" name="type" style="flex:1">
                  <option value="css">CSS 样式补丁</option>
                  <option value="js">JS 主题/脚本补丁</option>
                </select>
                <select class="lm-field" name="source" style="flex:1">
                  <option value="url">远程 URL</option>
                  <option value="inline">内联代码</option>
                </select>
              </div>
              <input type="url" class="lm-field" name="url" placeholder="https://raw.githubusercontent.com/.../patch.css">
              <textarea class="lm-textarea" name="content" placeholder="内联 CSS / JS 代码（选择内联模式时填写）" style="display:none"></textarea>
              <div style="display:flex;justify-content:flex-end">
                <button type="submit" class="lm-icon-btn is-active" title="添加并立即应用" aria-label="添加并立即应用">${deps.icons.render('plus')}</button>
              </div>
            </form>
          </div>
        </div>
        <div class="lm-studio-footer">
          <span>v${deps.escapeHtml(deps.version)} · #${deps.escapeHtml(deps.buildHash)}</span>
          <button type="button" class="lm-icon-btn" data-action="hot-reload" title="从 GitHub 实时热重载最新版本">${deps.icons.render('hotReload')}</button>
        </div>
      </aside>
    `;

    const form = slot.querySelector('[data-form="add-patch"]');
    const srcSelect = form?.querySelector('[name="source"]');
    const urlInput = form?.querySelector('[name="url"]');
    const codeInput = form?.querySelector('[name="content"]');
    srcSelect?.addEventListener('change', () => {
      const isInline = srcSelect.value === 'inline';
      urlInput.style.display = isInline ? 'none' : '';
      codeInput.style.display = isInline ? '' : 'none';
    });
  }

  function setCategory(next) {
    category = next;
    render();
  }

  return { render, renderSwitches, setCategory };
};
