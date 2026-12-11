// Three-Layer Pluggable Theme & Runtime Patch Engine
// Layer 1: Base semantic tokens (#st-lm-base-style)
// Layer 2: Registered Theme bundles with CSS + optional Slot renderers (#st-lm-theme-style)
// Layer 3: Stackable CSS / JS runtime patches (inline or remote URL, persisted in localStorage)
LM.themeEngine = (() => {
  const { host, doc, storage, toast } = LM.env;
  const BASE_STYLE_ID = 'st-lm-base-style';
  const THEME_STYLE_ID = 'st-lm-theme-style';
  const PATCH_STYLE_PREFIX = 'st-lm-patch-style-';
  const THEME_STORAGE_KEY = 'active-theme-v1';
  const PATCHES_STORAGE_KEY = 'user-patches-v1';

  const themes = new Map();
  let activeThemeId = storage.get(THEME_STORAGE_KEY, 'veil-atelier');
  let userPatches = storage.get(PATCHES_STORAGE_KEY, []) || [];
  const appliedStyleIds = new Set();
  const patchCleanups = new Map();
  const changeListeners = new Set();

  function onChange(fn) {
    changeListeners.add(fn);
    return () => changeListeners.delete(fn);
  }

  function notify() {
    for (const fn of changeListeners) {
      try { fn(getActiveTheme()); } catch (err) { console.error('[LogManager:theme]', err); }
    }
  }

  /**
   * 让切档浮层共享面板的全部主题样式。
   *
   * 主题（含用户自定义补丁）把颜色、圆角、字体等定义在 `#st-lm-root[...]` 上。
   * 浮层是 body 的独立子节点，不是 root 的后代，那些规则一条都命中不了。
   * 以前靠「读 root 的计算值复制给浮层」——那是快照，主题一换就失效，
   * 而且头像/文字/进度条的主题样式也全都拿不到。
   *
   * 注入时把选择器复制一份指向浮层，浮层就真正成为主题的一个宿主：
   * 主题切换、明暗切换、自定义补丁全部自动生效，不需要任何 JS 变量同步。
   * 只替换选择器开头（#st-lm-root），不改声明体。
   */
  function scopeThemeToSwitchOverlay(cssText) {
    if (!cssText) return cssText;
    // 用 :is() 包住两个 id，保持后面的属性/后代选择器仍作用于两者。
    // 不能用逗号（那会拆成两条独立规则，丢掉 [data-lm-theme] 等限定）。
    return String(cssText).replace(
      /#st-lm-root(?=[\[.:\s,{>~+])/g,
      ':is(#st-lm-root, #st-lm-switch-overlay)',
    );
  }

  function injectStyle(id, cssText) {
    let el = doc.getElementById(id);
    if (!el) {
      el = doc.createElement('style');
      el.id = id;
      doc.head.appendChild(el);
    }
    // 只扩展主题与用户补丁；base styles 里有 root 专属的 opacity:0 / position:fixed，
    // 一旦套到浮层（浮层用 is-on 不是 is-open）就会永久透明。
    const scoped = (id === THEME_STYLE_ID || id.startsWith(PATCH_STYLE_PREFIX))
      ? scopeThemeToSwitchOverlay(cssText)
      : cssText;
    el.textContent = scoped || '';
    appliedStyleIds.add(id);
    return el;
  }

  function removeStyle(id) {
    doc.getElementById(id)?.remove();
    appliedStyleIds.delete(id);
  }

  function initBase() {
    injectStyle(BASE_STYLE_ID, LM.baseStyles.CSS);
  }

  /**
   * Register a theme pack.
   * @param {object} themeDef { id, name, description, icon, css, capabilities?, slots? }
   *   `capabilities` lets the core renderer host optional views the pack ships itself
   *   (today: { statsBoard: true }), instead of the core hard-coding theme ids.
   */
  function registerTheme(themeDef) {
    if (!themeDef || !themeDef.id) throw new Error('Theme requires an id');
    themes.set(themeDef.id, {
      id: themeDef.id,
      name: themeDef.name || themeDef.id,
      description: themeDef.description || '',
      icon: themeDef.icon || 'fa-solid fa-swatchbook',
      category: themeDef.category || 'app', // 'editorial' | 'app'
      swatch: Array.isArray(themeDef.swatch) ? themeDef.swatch : ['#18181b', '#71717a'],
      timelineVariant: themeDef.timelineVariant || 'pulse',
      supportsGrid: themeDef.supportsGrid !== false,
      capabilities: themeDef.capabilities || {},
      pickerMeta: themeDef.pickerMeta || null,
      css: themeDef.css || '',
      slots: themeDef.slots || {},
    });
    if (themeDef.id === activeThemeId) {
      applyActiveTheme();
    }
    notify();
  }

  function listThemes() {
    return [...themes.values()];
  }

  function getActiveTheme() {
    return themes.get(activeThemeId) || themes.values().next().value || null;
  }

  function applyActiveTheme() {
    const theme = getActiveTheme();
    if (!theme) return;
    activeThemeId = theme.id;
    injectStyle(THEME_STYLE_ID, theme.css || '');
    const root = doc.getElementById('st-lm-root');
    if (root) root.dataset.lmTheme = theme.id;
  }

  function setTheme(id) {
    if (!themes.has(id)) return false;
    activeThemeId = id;
    storage.set(THEME_STORAGE_KEY, id);
    applyActiveTheme();
    notify();
    return true;
  }

  function persistPatches() {
    storage.set(PATCHES_STORAGE_KEY, userPatches);
  }

  function listPatches() {
    return userPatches;
  }

  async function applyPatch(patch) {
    const styleId = PATCH_STYLE_PREFIX + patch.id;
    // Clean previous run of this patch if any
    if (patchCleanups.has(patch.id)) {
      try { patchCleanups.get(patch.id)?.(); } catch {}
      patchCleanups.delete(patch.id);
    }
    removeStyle(styleId);

    if (!patch.enabled) return;

    try {
      let code = patch.content || '';
      if (patch.source === 'url' && patch.url) {
        const sep = patch.url.includes('?') ? '&' : '?';
        const res = await host.fetch(`${patch.url}${sep}t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        code = await res.text();
      }

      if (patch.type === 'js') {
        const fn = new Function('LM', 'api', code);
        const maybeCleanup = fn(LM, host.STLogManager);
        if (typeof maybeCleanup === 'function') {
          patchCleanups.set(patch.id, maybeCleanup);
        }
      } else {
        injectStyle(styleId, code);
      }
    } catch (err) {
      console.error(`[LogManager:patch] Failed to apply patch "${patch.name}":`, err);
      toast('error', `补丁加载失败：${patch.name}`);
    }
  }

  async function applyAllPatches() {
    for (const patch of userPatches) {
      if (patch.enabled) {
        await applyPatch(patch);
      }
    }
  }

  async function addPatch({ name, type = 'css', source = 'inline', url = '', content = '', enabled = true }) {
    const id = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const patch = {
      id,
      name: (name || '').trim() || (source === 'url' ? url.split('/').pop()?.split('?')[0] : 'Custom Patch'),
      type: type === 'js' ? 'js' : 'css',
      source: source === 'url' ? 'url' : 'inline',
      url: String(url || '').trim(),
      content: String(content || ''),
      enabled: Boolean(enabled),
    };
    userPatches.push(patch);
    persistPatches();
    await applyPatch(patch);
    notify();
    return patch;
  }

  async function togglePatch(id) {
    const patch = userPatches.find((p) => p.id === id);
    if (!patch) return;
    patch.enabled = !patch.enabled;
    persistPatches();
    await applyPatch(patch);
    notify();
  }

  function removePatch(id) {
    const idx = userPatches.findIndex((p) => p.id === id);
    if (idx < 0) return;
    if (patchCleanups.has(id)) {
      try { patchCleanups.get(id)?.(); } catch {}
      patchCleanups.delete(id);
    }
    removeStyle(PATCH_STYLE_PREFIX + id);
    userPatches.splice(idx, 1);
    persistPatches();
    notify();
  }

  function destroy() {
    for (const cleanup of patchCleanups.values()) {
      try { cleanup?.(); } catch {}
    }
    patchCleanups.clear();
    for (const id of [...appliedStyleIds]) {
      removeStyle(id);
    }
    changeListeners.clear();
  }

  return {
    initBase,
    registerTheme,
    listThemes,
    getActiveTheme,
    applyActiveTheme,
    setTheme,
    listPatches,
    addPatch,
    togglePatch,
    removePatch,
    applyAllPatches,
    onChange,
    destroy,
  };
})();
