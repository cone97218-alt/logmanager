// Entry-point hook: transparently overrides native #option_select_chat (zero new buttons)
LM.entryHook = (() => {
  const { host, doc } = LM.env;
  const { renderer, store, bridge } = LM;
  let abortCtrl = null;
  let stEventCleanups = [];

  function mount() {
    unmount();
    abortCtrl = new host.AbortController();
    const { signal } = abortCtrl;

    // Capture-phase click interception on native "Manage chat files" (#option_select_chat)
    doc.addEventListener('click', (e) => {
      const trigger = e.target?.closest?.('#option_select_chat');
      if (!trigger) return;

      // Stop SillyTavern's blocking displayPastChats() & native popup
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      // Close the bottom-left #options popup menu cleanly
      const optionsMenu = doc.getElementById('options');
      if (optionsMenu) {
        if (host.jQuery) host.jQuery(optionsMenu).hide();
        else optionsMenu.style.display = 'none';
      }

      void renderer.open();
    }, { capture: true, signal });

    // Listen to ST chat lifecycle events to keep SWR cache & peek cache fresh
    try {
      const ctx = bridge.getContext();
      const es = ctx?.eventSource;
      const et = ctx?.eventTypes;
      if (es?.on && es?.removeListener && et) {
        const invalidate = () => {
          bridge.clearPeekCache();
          if (store.state.open) {
            void renderer.refreshChats({ force: true });
          }
        };
        for (const key of ['CHAT_CHANGED', 'CHAT_DELETED']) {
          const ev = et[key];
          if (ev) {
            es.on(ev, invalidate);
            stEventCleanups.push(() => es.removeListener(ev, invalidate));
          }
        }
      }
    } catch {}
  }

  function unmount() {
    abortCtrl?.abort();
    abortCtrl = null;
    for (const fn of stEventCleanups) {
      try { fn(); } catch {}
    }
    stEventCleanups = [];
  }

  return { mount, unmount };
})();
