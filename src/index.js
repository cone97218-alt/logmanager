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

  // Public runtime API for external themes, patches, and debugging
  host.STLogManager = {
    version: `${LM.VERSION}+${LM.BUILD_HASH}`,
    open: () => LM.renderer.open(),
    close: () => LM.renderer.close(),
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
