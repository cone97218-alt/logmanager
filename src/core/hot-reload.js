// Remote update check & real-time hot-reload engine (stale-proof: SHA-pinned CDN or raw-first + jsDelivr purge)
LM.hotReload = (() => {
  const { host, storage, toast } = LM.env;
  const BUNDLE_CACHE_KEY = 'st-lm:remote-bundle-cache';
  const BUNDLE_HASH_KEY = 'st-lm:remote-bundle-hash';
  const FETCH_TIMEOUT_MS = 9000;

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
    if (customBase) return { customBase: customBase.replace(/\/+$/, ''), ref: LM.BRANCH, isSha: false };
    try {
      const res = await fetchWithTimeout(
        `https://api.github.com/repos/${LM.REPO}/commits/${LM.BRANCH}?t=${Date.now()}`,
        5000
      );
      const data = await res.json();
      if (data?.sha && /^[0-9a-f]{7,40}$/i.test(data.sha)) {
        return { customBase: null, ref: data.sha, isSha: true };
      }
    } catch {}
    return { customBase: null, ref: LM.BRANCH, isSha: false };
  }

  async function fetchFresh(subPath, refInfo) {
    const bust = `t=${Date.now()}`;
    if (refInfo.customBase) {
      return fetchWithTimeout(`${refInfo.customBase}/${subPath}?${bust}`);
    }

    // Case 1: We have an exact commit SHA -> jsDelivr @SHA is immutable & 100% fresh, safe to race all mirrors!
    if (refInfo.isSha) {
      const urls = [
        `https://cdn.jsdelivr.net/gh/${LM.REPO}@${refInfo.ref}/${subPath}?${bust}`,
        `https://fastly.jsdelivr.net/gh/${LM.REPO}@${refInfo.ref}/${subPath}?${bust}`,
        `https://raw.githubusercontent.com/${LM.REPO}/${refInfo.ref}/${subPath}?${bust}`,
      ];
      if (typeof Promise.any === 'function') {
        return Promise.any(urls.map((u) => fetchWithTimeout(u)));
      }
      for (const u of urls) {
        try { return await fetchWithTimeout(u); } catch {}
      }
      throw new Error('所有镜像源请求失败');
    }

    // Case 2: No SHA (GitHub API rate-limited or timed out) -> NEVER let stale jsDelivr @main win a race!
    // Try raw.githubusercontent.com first; if it fails, purge jsDelivr cache then fetch from jsDelivr.
    try {
      return await fetchWithTimeout(`https://raw.githubusercontent.com/${LM.REPO}/${LM.BRANCH}/${subPath}?${bust}`, 8000);
    } catch {}

    try {
      await fetchWithTimeout(`https://purge.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}`, 3500);
    } catch {}

    const fallbacks = [
      `https://cdn.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}?${bust}`,
      `https://fastly.jsdelivr.net/gh/${LM.REPO}@${LM.BRANCH}/${subPath}?${bust}`,
    ];
    for (const u of fallbacks) {
      try { return await fetchWithTimeout(u); } catch {}
    }
    throw new Error('所有镜像源请求失败');
  }

  async function checkVersion() {
    const refInfo = await resolveLatestRef();
    const res = await fetchFresh('dist/version.json', refInfo);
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

  let reloadInFlight = null;

  async function reloadNow({ silent = false } = {}) {
    if (reloadInFlight) return reloadInFlight;
    reloadInFlight = (async () => {
      const prevVersion = `${LM.VERSION}+${LM.BUILD_HASH}`;
      const prevHash = LM.BUILD_HASH;

      const refInfo = await resolveLatestRef();
      const res = await fetchFresh('dist/logmanager.bundle.js', refInfo);
      const code = await res.text();
      if (!code || code.length < 200 || !code.includes('ST LogManager')) {
        throw new Error('拉取到的脚本内容无效');
      }

      const hashMatch = code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i);
      const nextHash = hashMatch ? hashMatch[1] : '';
      if (!nextHash) throw new Error('拉取到的脚本里没有构建哈希');

      // Cross-check the payload against the published manifest. A mismatch means a stale CDN
      // edge or a half-finished release; running it would mix two builds and the cached hash
      // would then hide the difference from every later check.
      let manifestHash = '';
      try {
        const verRes = await fetchFresh('dist/version.json', refInfo);
        const ver = await verRes.json();
        manifestHash = String(ver?.buildHash || '');
      } catch {}
      if (manifestHash && manifestHash !== nextHash) {
        throw new Error(`版本不一致：version.json=${manifestHash}，脚本=${nextHash}`);
      }

      try {
        host.localStorage?.setItem(BUNDLE_CACHE_KEY, code);
        if (nextHash) host.localStorage?.setItem(BUNDLE_HASH_KEY, nextHash);
      } catch {}

      const wasOpen = Boolean(LM.store?.state?.open);
      const wasStudioOpen = Boolean(LM.store?.state?.studioOpen);

      try {
        host[LM.env.RUNTIME_KEY]?.();
      } catch (err) {
        console.warn('[LogManager] Cleanup before hot-reload warning:', err);
      }

      const runner = new Function(code);
      runner();

      if (wasOpen && typeof host.STLogManager?.open === 'function') {
        await host.STLogManager.open();
        if (wasStudioOpen) {
          const studioBtn = host.document.querySelector('#st-lm-root [data-action="toggle-studio"]');
          if (studioBtn) studioBtn.click();
        }
      }

      if (!silent) {
        const nextVer = host.STLogManager?.version || '';
        if (nextHash && nextHash === prevHash) {
          toast('info', `当前已是最新版本 (${nextVer})，已重新挂载`, 'LogManager');
        } else {
          toast('success', `热更新成功：${prevVersion} → ${nextVer}`, 'LogManager');
        }
      }
      return true;
    })();

    try {
      return await reloadInFlight;
    } finally {
      reloadInFlight = null;
    }
  }

  return {
    checkVersion,
    reloadNow,
  };
})();
