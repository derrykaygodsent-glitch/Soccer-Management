/* Metadata is marked, not guessed.
 *
 * The type floor (docs/ui-rebuild-plan.md §1.7) allows 9–10.5 px only for metadata,
 * "marked as such". The mark is `data-tl-meta` — the same attribute tokens.css styles
 * and scripts/ui-contract.cjs recognises. This module walks the desk after every render
 * and marks the curated label/code/chip classes; everything else under 11 px is content
 * and gets raised in the stylesheets instead.
 */
(function (g) {
  'use strict';

  /* Position codes, status chips, column labels, kickers, counts, week summaries,
     notes and keycaps: words that label a figure, not words the manager reads. */
  const CLASSES = [
    'sqd-pos', 'reg-pos', 'dvx-pos', 'position-tag', 'sqd-wdl', 'sqd-cap', 'sqd-value-note',
    'dv-tag', 'crh-chip', 'sth-chip', 'chb-ha', 'sc-verdict', 'match-chip', 'match-eyebrow',
    'match-count', 'tl-col-label', 'lhb-week-what', 'lhb-note', 'sth-note', 'crh-skill-name',
    'atlas-clubs', 'jm-when', 'fix-range', 'tl-range', 'reg-kicker', 'comp-note',
    'fm-role-target', 'fm-marker-role', 'st-kick', 'whb-table-cap',
    'tl-col-views-label', 'dvx-position', 'comp-code',
  ];

  function mark(root) {
    const scope = root && root.querySelectorAll ? root : document;
    for (const cls of CLASSES) {
      const sel = '.' + cls.split('.').join('.');
      let hits = null;
      try { hits = scope.querySelectorAll(sel + ':not([data-tl-meta])'); } catch { hits = []; }
      for (const el of hits) el.setAttribute('data-tl-meta', '');
    }
    for (const el of scope.querySelectorAll('kbd:not([data-tl-meta])')) el.setAttribute('data-tl-meta', '');
  }

  g.TLMetaMarks = { mark, CLASSES };
  if (typeof module !== 'undefined') module.exports = g.TLMetaMarks;
})(typeof window === 'undefined' ? globalThis : window);
