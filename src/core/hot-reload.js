// Remote update check & real-time hot-reload engine (no page refresh required)
LM.hotReload = (() => {
  const { host, storage, toast } = LM.env;
  const BUNDLE_CACHE_KEY = 'remote-bundle-cache';
  const BUNDLE_META_KEY = 'remote-bundle-meta';

  function getRemoteUrls() {
    const customBase = storage.get('custom-remote-base', null);
    const repo = LM.REPO;
    const branch = LM.BRANCH;
    const bases = customBase
      ? [customBase.replace(/\/+$/, '')]
      : [
          `https://raw.githubusercontent.com/${repo}/${branch}`,
          `https://cdn.jsdelivr.net/gh/${repo}@${branch}`,
        ];
    return bases;
  }

  async function fetchFirstOk(paths, signal) {
    let lastError = null;
    const bust = `t=${Date.now()}`;
    for (const url of paths) {
      try {
        const sep = url.includes('?') ? '&' : '?';
        const res = await host.fetch(`${url}${sep}${bust}`, { cache: 'no-store', signal });
        if (res.ok) return res;
        lastError = new Error(`HTTP ${res.status} (${url})`);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('All remote sources failed');
  }

  async function checkVersion() {
    const bases = getRemoteUrls();
    const res = await fetchFirstOk(bases.map((b) => `${b}/dist/version.json`));
    const info = await res.json();
    const hasUpdate = Boolean(info?.buildHash && info.buildHash !== LM.BUILD_HASH);
    return {
      currentVersion: LM.VERSION,
      currentHash: LM.BUILD_HASH,
      remoteVersion: info?.version || 'unknown',
      remoteHash: info?.buildHash || '',
      buildTime: info?.buildTime || '',
      hasUpdate,
    };
  }

  async function reloadNow({ silent = false } = {}) {
    const bases = getRemoteUrls();
    const res = await fetchFirstOk(bases.map((b) => `${b}/dist/logmanager.bundle.js`));
    const code = await res.text();
    if (!code || code.length < 200 || !code.includes('ST LogManager')) {
      throw new Error('Invalid remote bundle content');
    }

    // Save to local cache for instant offline boot on next startup
    try {
      host.localStorage?.setItem(`st-lm:${BUNDLE_CACHE_KEY}`, code);
      storage.set(BUNDLE_META_KEY, { updatedAt: Date.now(), size: code.length });
    } catch {}

    const wasOpen = Boolean(LM.store?.state?.open);

    // Tear down current instance cleanly before executing the new bundle
    try {
      host[LM.env.RUNTIME_KEY]?.();
    } catch (err) {
      console.warn('[LogManager] Cleanup before hot-reload warning:', err);
    }

    // Execute new bundle in current window scope
    const runner = new Function(code);
    runner();

    // If modal was open, seamlessly reopen it with the newly loaded version
    if (wasOpen && typeof host.STLogManager?.open === 'function') {
      host.STLogManager.open();
    }

    if (!silent) {
      const nextVer = host.STLogManager?.version || '';
      toast('success', `已热加载至最新版本 ${nextVer}`, 'LogManager');
    }
    return true;
  }

  return {
    getRemoteUrls,
    checkVersion,
    reloadNow,
  };
})();
