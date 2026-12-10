// Pure text helpers for chat bodies — no DOM, no store, no network.
//
// The peek worker is generated as a source string, so these functions are also embedded
// into it with Function.prototype.toString(): they must stay free of any outer-scope
// reference, otherwise the worker copy would break the moment it is called.
LM.chatText = (() => {
  /** Split a user query into the lowercased fragments that must all match. */
  function fragments(query) {
    return String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  }

  /**
   * Keep a message readable when it is long: centre the window on the first occurrence of
   * any fragment, and mark both cut ends. A whole message can be hundreds of KB.
   */
  function clipAround(text, frags) {
    const CLIP = 260;
    if (text.length <= CLIP * 2) return text;
    let at = -1;
    const low = text.toLowerCase();
    for (const f of frags) {
      const p = low.indexOf(f);
      if (p >= 0 && (at < 0 || p < at)) at = p;
    }
    if (at < 0) return text.slice(0, CLIP) + '…';
    const start = Math.max(0, at - Math.floor(CLIP / 2));
    const end = Math.min(text.length, start + Math.floor(CLIP * 1.6));
    return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  }

  /**
   * Match floors across a chat and return a few windows around them.
   * `rows` are raw chat rows (anything with a `mes`), so this works on both threads.
   */
  function buildContext(rows, query, radius, maxMatches) {
    const frags = fragments(query);
    const r = Number(radius) || 2;
    const cap = Number(maxMatches) || 3;
    const hits = [];
    let matches = 0;
    for (let i = 0; i < rows.length; i++) {
      const low = String(rows[i].mes).toLowerCase();
      if (frags.length && frags.every((f) => low.includes(f))) {
        matches++;
        if (hits.length < cap) hits.push(i);
      }
    }
    const windows = hits.map((hitIndex) => {
      const from = Math.max(0, hitIndex - r);
      const to = Math.min(rows.length, hitIndex + r + 1);
      const picked = [];
      for (let i = from; i < to; i++) {
        const m = rows[i];
        picked.push({
          floor: i + 1,
          name: String(m.name || (m.is_user ? 'You' : '')),
          hit: i === hitIndex,
          text: i === hitIndex ? clipAround(String(m.mes), frags) : String(m.mes).slice(0, 180),
        });
      }
      return { index: hitIndex, floor: hitIndex + 1, messages: picked };
    });
    return { matches, windows };
  }

  return { fragments, clipAround, buildContext };
})();
