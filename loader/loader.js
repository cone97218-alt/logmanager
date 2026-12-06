// ST LogManager — Tavern Helper Loader (Startup Background Auto-Update + Manual Hot-Reload)
// Stale-proof: resolves latest commit SHA for immutable jsDelivr fetches, or raw-first + jsDelivr purge fallback.
(async function () {
  'use strict';

  const REPO = 'cone97218-alt/logmanager';
  const BRANCH = 'main';
  const CACHE_CODE_KEY = 'st-lm:remote-bundle-cache';
  const CACHE_HASH_KEY = 'st-lm:remote-bundle-hash';

  const host = (window.parent && window.parent !== window) ? window.parent : window;

  function runBundle(code) {
    if (!code || code.length < 200 || !code.includes('ST LogManager')) {
      throw new Error('Invalid bundle');
    }
    const fn = new Function(code);
    fn();
  }

  async function fetchWithTimeout(url, ms = 9000) {
    const ctrl = new host.AbortController();
    const timer = host.setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await host.fetch(url, { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } finally {
      host.clearTimeout(timer);
    }
  }

  async function resolveRef() {
    try {
      const res = await fetchWithTimeout(`https://api.github.com/repos/${REPO}/commits/${BRANCH}?t=${Date.now()}`, 5000);
      const data = await res.json();
      if (data?.sha && /^[0-9a-f]{7,40}$/i.test(data.sha)) return { ref: data.sha, isSha: true };
    } catch {}
    return { ref: BRANCH, isSha: false };
  }

  async function fetchFresh(subPath, refInfo) {
    const bust = `t=${Date.now()}`;
    if (refInfo.isSha) {
      const urls = [
        `https://cdn.jsdelivr.net/gh/${REPO}@${refInfo.ref}/${subPath}?${bust}`,
        `https://fastly.jsdelivr.net/gh/${REPO}@${refInfo.ref}/${subPath}?${bust}`,
        `https://raw.githubusercontent.com/${REPO}/${refInfo.ref}/${subPath}?${bust}`,
      ];
      if (typeof Promise.any === 'function') {
        return Promise.any(urls.map((u) => fetchWithTimeout(u)));
      }
      for (const u of urls) {
        try { return await fetchWithTimeout(u); } catch {}
      }
      throw new Error('All mirrors failed');
    }

    try {
      return await fetchWithTimeout(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${subPath}?${bust}`, 8000);
    } catch {}

    try {
      await fetchWithTimeout(`https://purge.jsdelivr.net/gh/${REPO}@${BRANCH}/${subPath}`, 3500);
    } catch {}

    for (const u of [
      `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/${subPath}?${bust}`,
      `https://fastly.jsdelivr.net/gh/${REPO}@${BRANCH}/${subPath}?${bust}`,
    ]) {
      try { return await fetchWithTimeout(u); } catch {}
    }
    throw new Error('All mirrors failed');
  }

  // 1. Instant boot from local cache (0ms startup latency, offline-safe)
  let bootedFromCache = false;
  let cachedHash = '';
  try {
    const cachedCode = host.localStorage?.getItem(CACHE_CODE_KEY);
    cachedHash = host.localStorage?.getItem(CACHE_HASH_KEY) || '';
    if (cachedCode) {
      runBundle(cachedCode);
      bootedFromCache = true;
    }
  } catch (err) {
    console.warn('[ST LogManager Loader] Cache boot skipped:', err);
  }

  // 2. Background version check once on ST page startup & seamless hot-swap if newer
  try {
    const refInfo = await resolveRef();
    let shouldDownload = !bootedFromCache;
    let remoteHash = '';

    try {
      const verRes = await fetchFresh('dist/version.json', refInfo);
      const ver = await verRes.json();
      remoteHash = ver?.buildHash || '';
      if (remoteHash && remoteHash !== cachedHash) shouldDownload = true;
    } catch {
      if (!bootedFromCache) shouldDownload = true;
    }

    if (shouldDownload) {
      const res = await fetchFresh('dist/logmanager.bundle.js', refInfo);
      const code = await res.text();
      runBundle(code);
      const hashMatch = code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i);
      const finalHash = remoteHash || hashMatch?.[1] || '';
      try {
        host.localStorage?.setItem(CACHE_CODE_KEY, code);
        if (finalHash) host.localStorage?.setItem(CACHE_HASH_KEY, finalHash);
      } catch {}
    }
  } catch (err) {
    console.error('[ST LogManager Loader] Background update failed:', err);
    if (!bootedFromCache) {
      host.toastr?.error?.('LogManager 远程加载失败，请检查网络连接', 'LogManager');
    }
  }
})();
