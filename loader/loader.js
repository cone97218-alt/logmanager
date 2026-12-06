// ST LogManager — Tavern Helper Remote Auto-Update & Real-Time Hot-Reload Loader
// Install once in 酒馆助手 (全局脚本); updates automatically from GitHub without reinstalling.
(async function () {
  'use strict';

  const REPO = 'cone97218-alt/logmanager';
  const BRANCH = 'main';
  const BASES = [
    `https://raw.githubusercontent.com/${REPO}/${BRANCH}`,
    `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}`,
  ];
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

  async function fetchFirstOk(subPath) {
    const bust = `t=${Date.now()}`;
    let lastErr;
    for (const base of BASES) {
      try {
        const res = await host.fetch(`${base}/${subPath}?${bust}`, { cache: 'no-store' });
        if (res.ok) return res;
        lastErr = new Error(`HTTP ${res.status}`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Remote fetch failed');
  }

  // 1. Instant boot from local cache if available (0ms startup latency, offline-safe)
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

  // 2. Background version check & seamless real-time hot-reload
  try {
    let shouldDownload = !bootedFromCache;
    let remoteHash = '';

    try {
      const verRes = await fetchFirstOk('dist/version.json');
      const ver = await verRes.json();
      remoteHash = ver?.buildHash || '';
      if (remoteHash && remoteHash !== cachedHash) {
        shouldDownload = true;
      }
    } catch {
      if (!bootedFromCache) shouldDownload = true;
    }

    if (shouldDownload) {
      const res = await fetchFirstOk('dist/logmanager.bundle.js');
      const code = await res.text();
      runBundle(code);
      try {
        host.localStorage?.setItem(CACHE_CODE_KEY, code);
        if (remoteHash) host.localStorage?.setItem(CACHE_HASH_KEY, remoteHash);
      } catch {}
    }
  } catch (err) {
    console.error('[ST LogManager Loader] Remote update failed:', err);
    if (!bootedFromCache) {
      host.toastr?.error?.('LogManager 远程加载失败，请检查网络连接', 'LogManager');
    }
  }
})();
