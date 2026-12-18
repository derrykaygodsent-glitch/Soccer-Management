/* Touchline 26 — letters leave the bag.

   The post bag only ever grew: every office in the game posts to s.mail and
   nothing ever took a letter out, so a long career ended up reading a list of
   three hundred envelopes. This is the rule that clears them, and it is
   deliberately timid:

     · an unread letter never goes,
     · a letter that still wants an answer never goes (the caller decides what
       that means — the inbox's own `pending()` knows),
     · nothing younger than a week goes, read or not,
     · read letters are cleared four weeks after they were posted,
     · and the bag is held to 24 letters, oldest read letters first.

   So a quiet month reads as a post bag, not an archive, and nothing that is
   waiting on the manager is ever swept up with the rest. */
(function(g) {
  'use strict';

  const FLOOR = 7;   /* days a letter is safe whatever else is true */
  const QUIET = 28;  /* days until a read letter is cleared */
  const CAP = 24;    /* letters the bag holds before the oldest read ones go */

  const dayOf = (m, fallback) => (Number.isFinite(m?.day) ? m.day : fallback);

  /* One letter, one question: may this one go? */
  function retirable(m, day, isPending, protect) {
    if (!m || !m.opened) return false;
    if (protect && m.mailId && protect.has(m.mailId)) return false;
    if (day - dayOf(m, day) < FLOOR) return false;
    try {
      if (typeof isPending === 'function' && isPending(m)) return false;
    } catch (err) {
      return false; /* a letter we cannot judge is a letter we keep */
    }
    return true;
  }

  /* Pure: what would be kept, and what would go. */
  function plan(list, opts) {
    const o = opts || {};
    const mail = Array.isArray(list) ? list : [];
    const day = Number.isFinite(o.day) ? o.day : 0;
    const protect = new Set((o.protect || []).filter(Boolean));
    const gone = mail.filter(m => retirable(m, day, o.isPending, protect) && day - dayOf(m, day) >= QUIET);
    let kept = gone.length ? mail.filter(m => !gone.includes(m)) : mail.slice();
    while (kept.length > CAP) {
      const candidates = kept
        .filter(m => retirable(m, day, o.isPending, protect))
        .sort((a, b) => dayOf(a, day) - dayOf(b, day));
      if (!candidates.length) break;
      const victim = candidates[0];
      kept = kept.filter(m => m !== victim);
      gone.push(victim);
    }
    return { keep: kept, removed: gone };
  }

  /* In place, because the save is mutated everywhere else the same way. */
  function apply(s, opts) {
    if (!s || !Array.isArray(s.mail)) return 0;
    const { keep, removed } = plan(s.mail, { ...opts, day: s.day });
    if (removed.length) s.mail = keep;
    return removed.length;
  }

  const api = { FLOOR, QUIET, CAP, retirable, plan, apply };
  g.TLMailRetention = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
