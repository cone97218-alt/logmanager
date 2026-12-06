// Remote update check & real-time hot-reload engine (multi-mirror, SHA-pinned CDN, timeout-safe)
LM.hotReload = (() => {
  const { host, storage, toast } = LM.env;
  const BUNDLE_CACHE_KEY = 'st-lm:remote-bundle-cache';
  const BUNDLE_HASH_KEY = 'st-lm:remote-bundle-hash';
  const FETCH_TIMEOUT_MS = 8000;

  async function fetchWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
    const ctrl = new host.AbortController();
    const timer = host.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await host.fetch(url, { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } finally {
      host.clearTimeout(timer);
    }
  }

  async function resolveLatestRef() {
    const customBase = storage.get('custom-remote-base', null);
    if (customBase) return { customBase: customBase.replace(/\/+$/, ''), ref: LM.BRANCH };
    try {
      const res = await fetchWithTimeout(
        `https://api.github.com/repos/${LM.REPO}/commits/${LM.BRANCH}?t=${Date.now()}`,
        4500
      );
      const data = await res.json();
      if (data?.sha && /^[0-9a-f]{7,40}$/i.test(data.sha)) {
        return { customBase: null, ref: data.sha };
      }
    } catch {}
    return { customBase: null, ref: LM.BRANCH };
  }

  function buildMirrorUrls(subPath, refInfo) {
    const bust = `t=${Date.now()}`;
    if (refInfo.customBase) {
      return [`${refInfo.customBase}/${subPath}?${bust}`];
    }
    const { ref } = refInfo;
    return [
      `https://cdn.jsdelivr.net/gh/${LM.REPO}@${ref}/${subPath}?${bust}`,
      `https://fastly.jsdelivr.net/gh/${LM.REPO}@${ref}/${subPath}?${bust}`,
      `https://raw.githubusercontent.com/${LM.REPO}/${ref}/${subPath}?${bust}`,
    ];
  }

  async function fetchFastest(urls) {
    const errors = [];
    // Race all mirrors in parallel; first OK response wins
    if (typeof Promise.any === 'function') {
      try {
        return await Promise.any(urls.map((u) => fetchWithTimeout(u)));
      } catch (agg) {
        throw new Error(agg?.errors?.[0]?.message || '所有镜像源请求失败');
      }
    }
    for (const u of urls) {
      try {
        return await fetchWithTimeout(u);
      } catch (err) {
        errors.push(err);
      }
    }
    throw errors[0] || new Error('所有镜像源请求失败');
  }

  async function checkVersion() {
    const refInfo = await resolveLatestRef();
    const res = await fetchFastest(buildMirrorUrls('dist/version.json', refInfo));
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
    const refInfo = await resolveLatestRef();
    const res = await fetchFastest(buildMirrorUrls('dist/logmanager.bundle.js', refInfo));
    const code = await res.text();
    if (!code || code.length < 200 || !code.includes('ST LogManager')) {
      throw new Error('拉取到的脚本内容无效');
    }

    // Extract build hash from bundle header if present
    const hashMatch = code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i);
    const nextHash = hashMatch ? hashMatch[1] : '';

    // Save to local cache BEFORE swapping so refresh always uses the latest version
    try {
      host.localStorage?.setItem(BUNDLE_CACHE_KEY, code);
      if (nextHash) host.localStorage?.setItem(BUNDLE_HASH_KEY, nextHash);
    } catch {}

    const wasOpen = Boolean(LM.store?.state?.open);

    // Tear down current instance cleanly right before executing new bundle
    try {
      host[LM.env.RUNTIME_KEY]?.();
    } catch (err) {
      console.warn('[LogManager] Cleanup before hot-reload warning:', err);
    }

    const runner = new Function(code);
    runner();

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
    checkVersion,
    reloadNow,
  };
})();
