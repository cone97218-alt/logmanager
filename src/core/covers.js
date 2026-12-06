// High-performance per-chat custom cover storage: IndexedDB + Lossless direct Blob (<=2MB) + High-Res WebP fallback + ObjectURL cache
LM.covers = (() => {
  const { host, doc } = LM.env;
  const DB_NAME = 'st-logmanager-covers-v1';
  const STORE_NAME = 'covers';
  const MAX_DIRECT_BYTES = 2 * 1024 * 1024; // <= 2MB stored 100% lossless as original Blob (preserves GIFs too)
  const MAX_DIM = 1600;                     // Only oversized >2MB photos are gently downscaled to 1600px Retina-crisp
  const QUALITY = 0.92;

  let dbPromise = null;
  const urlCache = new Map(); // key: `${entityKey}::${fileName}` -> string (ObjectURL or remote URL)
  const loadedEntities = new Set();

  function makeKey(entityKey, fileName) {
    return `${entityKey || ''}::${fileName || ''}`;
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = host.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
    return dbPromise;
  }

  async function prepareImageBlob(file) {
    // Store original image losslessly when <= 2MB or animated GIF (zero re-encoding quality loss)
    if (file.size <= MAX_DIRECT_BYTES || file.type === 'image/gif') {
      return file;
    }

    const imgUrl = host.URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new host.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('图片解码失败'));
        el.src = imgUrl;
      });

      const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

      const canvas = doc.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);

      const blob = await new Promise((resolve) => {
        canvas.toBlob((b) => {
          if (b) return resolve(b);
          canvas.toBlob((b2) => resolve(b2), 'image/jpeg', QUALITY);
        }, 'image/webp', QUALITY);
      });
      if (!blob) return file;
      // If re-encoded blob isn't smaller than original, keep original file losslessly
      return blob.size < file.size ? blob : file;
    } finally {
      host.URL.revokeObjectURL(imgUrl);
    }
  }

  async function preloadForEntity(entityKey) {
    if (!entityKey || loadedEntities.has(entityKey)) return;
    loadedEntities.add(entityKey);
    try {
      const db = await openDb();
      const prefix = `${entityKey}::`;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) { resolve(); return; }
          const rec = cursor.value;
          if (rec?.key?.startsWith(prefix) && !urlCache.has(rec.key)) {
            if (rec.kind === 'blob' && rec.blob) {
              urlCache.set(rec.key, host.URL.createObjectURL(rec.blob));
            } else if (rec.kind === 'url' && rec.url) {
              urlCache.set(rec.key, rec.url);
            }
          }
          cursor.continue();
        };
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      loadedEntities.delete(entityKey);
      console.warn('[LogManager:covers] preload warning:', err);
    }
  }

  function get(entityKey, fileName) {
    return urlCache.get(makeKey(entityKey, fileName)) || '';
  }

  function setCacheUrl(key, nextUrl) {
    const prev = urlCache.get(key);
    if (prev && prev.startsWith('blob:')) {
      try { host.URL.revokeObjectURL(prev); } catch {}
    }
    if (nextUrl) urlCache.set(key, nextUrl);
    else urlCache.delete(key);
  }

  async function setFromFile(entityKey, fileName, file) {
    const blob = await prepareImageBlob(file);
    const key = makeKey(entityKey, fileName);
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ key, kind: 'blob', blob, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const objUrl = host.URL.createObjectURL(blob);
    setCacheUrl(key, objUrl);
    return objUrl;
  }

  async function setFromUrl(entityKey, fileName, url) {
    const clean = String(url || '').trim();
    if (!clean) return remove(entityKey, fileName);
    const key = makeKey(entityKey, fileName);
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ key, kind: 'url', url: clean, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    setCacheUrl(key, clean);
    return clean;
  }

  async function remove(entityKey, fileName) {
    const key = makeKey(entityKey, fileName);
    setCacheUrl(key, '');
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }

  async function rename(entityKey, oldFileName, newFileName) {
    const oldKey = makeKey(entityKey, oldFileName);
    const newKey = makeKey(entityKey, newFileName);
    if (oldKey === newKey) return;
    try {
      const db = await openDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(oldKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (!rec) return;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const st = tx.objectStore(STORE_NAME);
        st.put({ ...rec, key: newKey, updatedAt: Date.now() });
        st.delete(oldKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const existingUrl = urlCache.get(oldKey);
      if (existingUrl) {
        urlCache.delete(oldKey);
        urlCache.set(newKey, existingUrl);
      }
    } catch {}
  }

  function destroy() {
    for (const url of urlCache.values()) {
      if (url && url.startsWith('blob:')) {
        try { host.URL.revokeObjectURL(url); } catch {}
      }
    }
    urlCache.clear();
    loadedEntities.clear();
  }

  return {
    preloadForEntity,
    get,
    setFromFile,
    setFromUrl,
    remove,
    rename,
    destroy,
  };
})();
