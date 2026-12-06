// ST LogManager — Tavern Helper Loader (Manual Update Mode)
// Boots instantaneously from local cache with ZERO background network traffic.
// Updates ONLY when first installed (no cache) or when you manually click Hot-Reload (⚡) in the Theme Studio.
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

  async function fetchWithTimeout(url, ms = 8000) {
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
      const res = await fetchWithTimeout(`https://api.github.com/repos/${REPO}/commits/${BRANCH}?t=${Date.now()}`, 4500);
      const data = await res.json();
      if (data?.sha && /^[0-9a-f]{7,40}$/i.test(data.sha)) return data.sha;
    } catch {}
    return BRANCH;
  }

  async function fetchFastest(subPath, ref) {
    const bust = `t=${Date.now()}`;
    const urls = [
      `https://cdn.jsdelivr.net/gh/${REPO}@${ref}/${subPath}?${bust}`,
      `https://fastly.jsdelivr.net/gh/${REPO}@${ref}/${subPath}?${bust}`,
      `https://raw.githubusercontent.com/${REPO}/${ref}/${subPath}?${bust}`,
    ];
    if (typeof Promise.any === 'function') {
      return Promise.any(urls.map((u) => fetchWithTimeout(u)));
    }
    for (const u of urls) {
      try { return await fetchWithTimeout(u); } catch {}
    }
    throw new Error('All mirrors failed');
  }

  // 1. Instant boot from local cache (zero network requests!)
  try {
    const cachedCode = host.localStorage?.getItem(CACHE_CODE_KEY);
    if (cachedCode) {
      runBundle(cachedCode);
      return;
    }
  } catch (err) {
    console.warn('[ST LogManager Loader] Cache boot skipped:', err);
  }

  // 2. First-time install only: fetch bundle from fastest mirror & cache it
  try {
    const ref = await resolveRef();
    const res = await fetchFastest('dist/logmanager.bundle.js', ref);
    const code = await res.text();
    runBundle(code);
    const hashMatch = code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i);
    try {
      host.localStorage?.setItem(CACHE_CODE_KEY, code);
      if (hashMatch?.[1]) host.localStorage?.setItem(CACHE_HASH_KEY, hashMatch[1]);
    } catch {}
  } catch (err) {
    console.error('[ST LogManager Loader] Initial download failed:', err);
    host.toastr?.error?.('LogManager 首次远程加载失败，请检查网络连接', 'LogManager');
  }
})();
