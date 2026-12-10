// Takes over the chat operations OTHER scripts perform on our behalf.
//
// The tavern exposes exactly one public surface to extensions (`globalThis.SillyTavern`),
// and `getContext()` hands out `renameChat`. Deleting is not in there at all, so the only
// hook for a delete is the HTTP request itself.
//
// Two rules keep this honest:
//   1. Nothing is intercepted while our panel is off screen. A dialog nobody can see must
//      never sit in front of someone else's action.
//   2. A cancelled delete still answers the caller with a success-shaped no-op, because
//      there is no way to say "vetoed" over HTTP without making the caller show an error.
//      Nothing was deleted, so the caller's own refresh shows the truth.
LM.guard = (() => {
  const { host, toast } = LM.env;
  const ROOT_ID = 'st-lm-root';
  const DELETE_RE = /\/api\/(?:chats|backups)\/delete\b/;

  let originalGetContext = null;
  let originalFetch = null;
  let depth = 0;           // our own requests must never bounce back into a dialog
  let ask = null;          // the renderer's dialog instance, lent to us once it exists
  let ops = null;          // how to actually rename, so the result looks like ours

  /** Pure: is this a chat-deletion request? Exported for the tests. */
  function isChatDelete(url, method) {
    return String(method || '').toUpperCase() === 'DELETE' && DELETE_RE.test(String(url || ''));
  }

  /** Pure: `Save 12.jsonl` and `Save 12` must land on the same new name. */
  function normalizeChatName(name) {
    return String(name || '').trim().replace(/\.jsonl$/i, '').trim();
  }

  function enabled() {
    const s = (LM.store && LM.store.state) || {};
    return { rename: s.takeoverRename !== false, remove: Boolean(s.takeoverDelete) };
  }

  /** The dialogs are a factory: the renderer owns the instance and lends it to us here. */
  function useDialogs(instance) {
    ask = instance || null;
  }

  /** The renderer's own rename path (pins, covers, cache), preferred over the tavern's. */
  function useChatOps(next) {
    ops = next || null;
  }

  /** Dialogs mount inside the panel, so they only exist (and are only visible) while it is open. */
  function canAsk() {
    if (!ask || typeof ask.confirm !== 'function' || typeof ask.prompt !== 'function') return false;
    const root = host.document ? host.document.getElementById(ROOT_ID) : null;
    return Boolean(root && root.classList && root.classList.contains('is-open'));
  }

  /**
   * Renaming has to land in the folder the caller means. The tavern renames in the *session*
   * character, while our own path renames in whatever entity the panel is showing — so while
   * the user is browsing another character the two disagree and we must not take over.
   */
  function viewingSession() {
    const s = (LM.store && LM.store.state) || {};
    return Boolean(s.ctx?.valid && s.sessionCtx?.valid && s.ctx.key === s.sessionCtx.key);
  }

  function patchContext() {
    const api = host.SillyTavern;
    if (!api || typeof api.getContext !== 'function' || api.getContext.__lmGuarded) return false;
    originalGetContext = api.getContext;
    const patched = function patchedGetContext(...args) {
      const ctx = originalGetContext.apply(this, args);
      if (!ctx || typeof ctx.renameChat !== 'function' || ctx.renameChat.__lmGuarded) return ctx;
      const rename = ctx.renameChat;
      const wrapped = async function patchedRenameChat(oldFileName, newName) {
        if (!enabled().rename || !canAsk() || !viewingSession()) return rename.call(ctx, oldFileName, newName);
        // The tavern speaks in bare names (it appends .jsonl itself), so accept either form
        const current = normalizeChatName(newName);
        const oldBase = normalizeChatName(oldFileName);
        const answer = await ask.prompt({
          title: '其他脚本要重命名聊天存档',
          message: `「${oldBase}」→ 输入新的名字。取消则这条请求不会执行。`,
          defaultValue: current,
          confirmLabel: '重命名',
          cancelLabel: '取消',
        });
        if (answer === null || answer === undefined) {
          toast('info', '已取消其他脚本的重命名请求');
          return undefined;
        }
        const finalName = normalizeChatName(answer) || current;
        // Prefer our own rename so pins, covers and the cached list stay in sync, and so the
        // tavern's "Renaming chat…" loader never covers the panel. Fall back to the tavern if
        // our path refuses (a chat we do not own) or throws.
        if (finalName !== current && ops && typeof ops.renameTo === 'function') {
          try {
            const res = await ops.renameTo(oldBase, finalName);
            if (res && res.ok !== false) return res;
          } catch (err) {
            console.warn('[LogManager:guard] own rename failed, handing over to the tavern:', err);
          }
        }
        return rename.call(ctx, oldBase, finalName);
      };
      wrapped.__lmGuarded = true;
      ctx.renameChat = wrapped;
      return ctx;
    };
    patched.__lmGuarded = true;
    api.getContext = patched;
    return true;
  }

  function patchFetch() {
    if (typeof host.fetch !== 'function' || host.fetch.__lmGuarded) return false;
    originalFetch = host.fetch;
    const patched = function patchedFetch(input, init) {
      let url = '';
      let method = 'GET';
      if (typeof input === 'string') url = input;
      else if (input && typeof input === 'object') {
        url = input.url || '';
        method = input.method || method;
      }
      if (init && init.method) method = init.method;
      if (depth > 0 || !isChatDelete(url, method) || !enabled().remove || !canAsk()) {
        return originalFetch.call(this, input, init);
      }
      return (async () => {
        const ok = await ask.confirm({
          title: '其他脚本要删除聊天存档',
          message: `请求删除：${url.split('/').pop()}。取消则不会删除，也不会报错。`,
          confirmLabel: '删除',
          cancelLabel: '不删',
          danger: true,
        });
        if (!ok) {
          toast('info', '已取消其他脚本的删除请求');
          const body = JSON.stringify({ ok: true, cancelled: 'logmanager' });
          return new host.Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
        }
        depth += 1;
        try {
          return await originalFetch.call(host, input, init);
        } finally {
          depth -= 1;
        }
      })();
    };
    patched.__lmGuarded = true;
    host.fetch = patched;
    return true;
  }

  /** Install or remove both hooks to match the current preferences. Idempotent. */
  function sync() {
    const p = enabled();
    if (p.rename && !host.SillyTavern?.getContext?.__lmGuarded) patchContext();
    if (p.remove && host.fetch && !host.fetch.__lmGuarded) patchFetch();
    if (!p.rename && host.SillyTavern?.getContext?.__lmGuarded && originalGetContext) {
      host.SillyTavern.getContext = originalGetContext;
      originalGetContext = null;
    }
    if (!p.remove && host.fetch?.__lmGuarded && originalFetch) {
      host.fetch = originalFetch;
      originalFetch = null;
    }
  }

  function destroy() {
    if (host.SillyTavern?.getContext?.__lmGuarded && originalGetContext) {
      host.SillyTavern.getContext = originalGetContext;
    }
    if (host.fetch?.__lmGuarded && originalFetch) host.fetch = originalFetch;
    originalGetContext = null;
    originalFetch = null;
    depth = 0;
    ask = null;
    ops = null;
  }

  return { sync, destroy, useDialogs, useChatOps, isChatDelete, normalizeChatName };
})();
