// Main entry point: clean previous instance, mount themes/patches/hook, expose public API
(() => {
  const { host, frame, RUNTIME_KEY, frameIsAlive } = LM.env;

  // Tear down any previously running instance (essential for real-time hot-reload!)
  if (typeof host[RUNTIME_KEY] === 'function') {
    try { host[RUNTIME_KEY](); } catch (err) { console.warn('[LogManager] Previous cleanup error:', err); }
  }

  LM.themeEngine.initBase();
  LM.themeEngine.registerTheme(LM.themes.veilAtelier);
  LM.themeEngine.registerTheme(LM.themes.insLux);
  LM.themeEngine.registerTheme(LM.themes.xTimeline);
  LM.themeEngine.registerTheme(LM.themes.phHub);
  LM.themeEngine.registerTheme(LM.themes.paperJournal);
  LM.themeEngine.registerTheme(LM.themes.picaComic);
  LM.themeEngine.registerTheme(LM.themes.natureJournal);
  LM.themeEngine.registerTheme(LM.themes.ao3Archive);
  LM.themeEngine.registerTheme(LM.themes.jjwxc);
  LM.themeEngine.applyActiveTheme();
  LM.entryHook.mount();

  // Answer other scripts' chat operations ourselves instead of letting the tavern do it
  LM.guard.sync();

  let stopped = false;
  function cleanup() {
    if (stopped) return;
    stopped = true;
    LM.guard.destroy();
    LM.entryHook.unmount();
    LM.renderer.destroy();
    LM.covers.destroy();
    LM.themeEngine.destroy();
    // The peek worker lives in the page, not in the panel: release it on hot-reload so
    // repeated reloads never leave orphaned workers holding chat payloads in memory.
    try { LM.bridge.disposePeekWorker(); } catch {}
    if (host[RUNTIME_KEY] === cleanup) delete host[RUNTIME_KEY];
    if (host.STLogManager?._cleanup === cleanup) delete host.STLogManager;
  }

  host[RUNTIME_KEY] = cleanup;

  /**
   * 按聊天文件名切档。给相册、目录这类需要「跳到某个档」的脚本用。
   * 复用面板自己的 listEntities + switchToEntity：它会先把 char.chat 指到目标再选角色，
   * 一次加载就到位，不像酒馆原生那样先开默认档再丢弃。
   */
  async function openChatByFile(chatId, opts = {}) {
    const file = LM.bridge.normalizeChatId(chatId);
    if (!file) return false;
    const ctx = LM.bridge.getContext();
    if (ctx && LM.bridge.normalizeChatId(ctx.chatId) === file) return true;

    const avatar = String(opts.avatar || '').trim();
    const entities = LM.bridge.listEntities();
    const entity =
      (avatar && entities.find((item) => item.avatarId === avatar)) ||
      entities.find((item) => item.kind === 'char' && LM.bridge.normalizeChatId(item.lastChat) === file) ||
      entities.find((item) => item.kind === 'group' && LM.bridge.normalizeChatId(item.lastChat) === file);
    if (!entity) return false;

    await LM.bridge.switchToEntity(entity, { chatFile: file });
    return true;
  }

  // Public runtime API for external themes, patches, and debugging
  host.STLogManager = {
    apiVersion: 1,
    version: `${LM.VERSION}+${LM.BUILD_HASH}`,
    open: () => LM.renderer.open(),
    close: () => LM.renderer.close(),
    /** 切到指定聊天档；chatId 就是聊天文件名（带不带 .jsonl 都行）。 */
    openChat: (chatId, opts) => openChatByFile(chatId, opts),
    /**
     * 完整跳转：和面板里点卡片走同一条流程（遮罩动画 + 20s 看门狗 + 落地校验）。
     * 外部脚本只发这一个请求就行，不要自己再调 ST 的接口。
     */
    jumpToChat: (chatId, opts) => LM.renderer.jumpToChatFile?.(chatId, opts),
    /** 只读诊断：相册的「复制诊断信息」会带上它。 */
    debugSwitch: () => LM.renderer.switchDebug?.() ?? null,
    /** 当前聊天档文件名；没开聊天返回空串。 */
    currentChat: () => LM.bridge.normalizeChatId(LM.bridge.getContext()?.chatId),
    isOpen: () => Boolean(host.document?.getElementById('st-lm-root')),
    registerTheme: (def) => LM.themeEngine.registerTheme(def),
    setTheme: (id) => LM.themeEngine.setTheme(id),
    listThemes: () => LM.themeEngine.listThemes(),
    addPatch: (patch) => LM.themeEngine.addPatch(patch),
    listPatches: () => LM.themeEngine.listPatches(),
    checkVersion: () => LM.hotReload.checkVersion(),
    hotReload: (opts) => LM.hotReload.reloadNow(opts),
    _cleanup: cleanup,
  };

  // Apply persisted user patches asynchronously (non-blocking)
  void LM.themeEngine.applyAllPatches();

  // Auto-cleanup if Tavern Helper iframe is unloaded or reloaded
  if (frame) {
    window.addEventListener('unload', cleanup, { once: true });
    frame.addEventListener('load', () => {
      if (!frameIsAlive()) cleanup();
    }, { once: true });
  }

  console.log(`[ST LogManager] Ready v${LM.VERSION}+${LM.BUILD_HASH}`);
})();
