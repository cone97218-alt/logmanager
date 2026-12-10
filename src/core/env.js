// Environment detection, runtime lifecycle, storage & formatting utilities
LM.env = (() => {
  const host = (typeof window !== 'undefined' && window.parent && window.parent !== window)
    ? window.parent
    : globalScope;
  const doc = host.document;
  const frame = typeof window !== 'undefined' ? window.frameElement : null;
  const frameDoc = typeof document !== 'undefined' ? document : doc;
  const RUNTIME_KEY = Symbol.for('st-logmanager-runtime-v1');
  const STORAGE_PREFIX = 'st-lm:';

  const storage = {
    get(key, fallback = null) {
      try {
        const raw = host.localStorage?.getItem(STORAGE_PREFIX + key);
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        host.localStorage?.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      } catch {
        // Ignore quota / privacy errors
      }
    },
    remove(key) {
      try {
        host.localStorage?.removeItem(STORAGE_PREFIX + key);
      } catch {}
    },
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseFileSizeBytes(sizeStr) {
    if (typeof sizeStr === 'number' && Number.isFinite(sizeStr)) return sizeStr;
    const s = String(sizeStr || '').trim();
    const m = s.match(/^([\d.]+)\s*(b|kb|mb|gb|kib|mib|gib)?$/i);
    if (!m) return 0;
    const val = parseFloat(m[1]);
    const unit = (m[2] || 'b').toLowerCase();
    const mult = {
      b: 1,
      kb: 1024,
      kib: 1024,
      mb: 1024 * 1024,
      mib: 1024 * 1024,
      gb: 1024 * 1024 * 1024,
      gib: 1024 * 1024 * 1024,
    }[unit] || 1;
    return Math.round(val * mult);
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  // Resolving getContext() once per chat (thousands of rows) is pure overhead: getContext
  // rebuilds a large object every call, so grab the parser once and reuse it.
  let stTsParser = null;
  function getStTimestampParser() {
    if (stTsParser) return stTsParser;
    try {
      const ctx = host.SillyTavern?.getContext?.();
      if (typeof ctx?.timestampToMoment === 'function') {
        stTsParser = (str) => ctx.timestampToMoment(str);
      }
    } catch {}
    return stTsParser;
  }

  function parseTimestamp(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw > 1e12 ? raw : raw * 1000;
    }
    if (!raw) return 0;
    const str = String(raw).trim();
    // Try SillyTavern's timestampToMoment if available
    try {
      const parse = getStTimestampParser();
      if (parse) {
        const m = parse(str);
        if (m && typeof m.isValid === 'function' && m.isValid()) {
          return m.valueOf();
        }
      }
    } catch {}
    // Handle ST's "YYYY-M-D @HHh MMm SSs" format
    const stMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:\s*@?(\d{1,2})h\s*(\d{1,2})m(?:\s*(\d{1,2})s)?)?/);
    if (stMatch) {
      const [, y, mo, d, h = '0', mi = '0', s = '0'] = stMatch;
      return new Date(+y, +mo - 1, +d, +h, +mi, +s).getTime();
    }
    const parsed = Date.parse(str);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function formatCompactDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const sameYear = d.getFullYear() === now.getFullYear();
    const sameDay = sameYear && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (sameYear) return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  }

  function formatDayKey(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function formatCompactNumber(num) {
    const n = Number(num) || 0;
    if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function debounce(fn, wait = 240) {
    let timer = null;
    const debounced = (...args) => {
      if (timer) host.clearTimeout(timer);
      timer = host.setTimeout(() => {
        timer = null;
        fn(...args);
      }, wait);
    };
    debounced.cancel = () => {
      if (timer) {
        host.clearTimeout(timer);
        timer = null;
      }
    };
    return debounced;
  }

  function toast(type, msg, title = 'LogManager') {
    try {
      const t = host.toastr;
      if (t && typeof t[type] === 'function') {
        t[type](msg, title);
        return;
      }
    } catch {}
    console.log(`[LogManager:${type}]`, msg);
  }

  function frameIsAlive() {
    return !frame || (frame.isConnected && frame.contentDocument === frameDoc);
  }

  return {
    host,
    doc,
    frame,
    frameDoc,
    RUNTIME_KEY,
    storage,
    escapeHtml,
    parseFileSizeBytes,
    formatBytes,
    parseTimestamp,
    formatCompactDate,
    formatDayKey,
    formatCompactNumber,
    debounce,
    toast,
    frameIsAlive,
  };
})();
