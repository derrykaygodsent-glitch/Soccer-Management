/* The board's demand, asked in a room.

   The demand itself is career-path's (the table and the appointment promise set it); the
   inbox writes the invitation, and this module is the room the invitation opens: the call,
   the demand as the board stated it, the questions, and the answers on the record.

   Answers change nothing the game computes. They are what you said, kept where the meeting
   happened, so the record reads question, then your answer. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife;
  const e = v => (g.TLClubUI && g.TLClubUI.esc ? g.TLClubUI.esc(v) : String(v == null ? '' : v));

  /* The club's meeting: the open invitation if there is one, otherwise the last record. */
  function meeting(s) {
    const list = (s.mail || []).filter(m => m.topic === 'boardMeeting' && m.club === s.club?.name);
    return list.filter(m => !m.meeting?.status).slice(-1)[0] || list.slice(-1)[0] || null;
  }

  /* What the board asks. Two questions, always the same shape, worded from the demand
     that was on the table when the meeting was called. */
  function questions(s, m) {
    const d = (m && m.demand) || {};
    const P = g.TLCareerPath;
    const ordinal = (P && P.ordinal) || (n => `${n}th`);
    const want = d.want || 6;
    return [
      {
        id: 'target',
        q: `The board expects ${ordinal(want)}${d.of ? ` of ${d.of}` : ''}. How do you answer the demand?`,
        options: [
          ['commit', 'Commit: we finish where the board expects.'],
          ['path', 'Commit to the path: judge me when the season closes.'],
          ['support', 'Ask what support comes with the target.'],
        ],
      },
      {
        id: 'report',
        q: 'How should the board hear from you between meetings?',
        options: [
          ['weekly', 'A short note every week.'],
          ['monthly', 'A full report every month.'],
          ['gated', 'Only when a decision is needed.'],
        ],
      },
    ];
  }

  function render(s) {
    const m = meeting(s);
    if (!m) {
      return `<section class="org board-meeting"><header class="org-cover">${g.TLClubUI.art('briefing')}<div><small>BOARD MEETING</small><h2>No meeting is called</h2></div></header><p class="bm-note">The board has no invitation waiting. The demand lives in your career file.</p><button type="button" data-life="go" data-v="home">Back to the desk</button></section>`;
    }
    const d = m.demand || {};
    const status = m.meeting && m.meeting.status;
    const answers = (m.meeting && m.meeting.answers) || {};
    const qs = questions(s, m);
    const said = q => {
      const pick = (q.options || []).find(o => o[0] === answers[q.id]);
      return pick ? pick[1] : answers[q.id] || '';
    };
    const place = d.state === 'inside' ? 'Inside the target' : d.state === 'outside' ? 'Outside the target right now' : 'Not placed in the table yet';
    const demand = `<article class="org-agenda bm-demand"><small>THE DEMAND</small><p>${e(d.text || '')}</p><p>${e(place)}${d.rank && d.of ? ` · You are ${e((g.TLCareerPath && g.TLCareerPath.ordinal ? g.TLCareerPath.ordinal(d.rank) : d.rank + 'th'))} of ${e(d.of)}` : ''}${d.trust != null ? ` · Board trust ${e(d.trust)}` : ''}</p></article>`;
    const body = qs.map(q => {
      if (answers[q.id]) return `<article class="bm-question is-done"><small>QUESTION</small><p>${e(q.q)}</p><b>Your answer</b><p>${e(said(q))}</p></article>`;
      if (status) return '';
      return `<article class="bm-question"><small>QUESTION</small><p>${e(q.q)}</p><div class="bm-options">${q.options.map(o => `<button type="button" data-meeting-answer="${e(q.id)}|${e(o[0])}">${e(o[1])}</button>`).join('')}</div></article>`;
    }).join('');
    const foot = status === 'held'
      ? `<p class="bm-note">The meeting is over. Your answers are on the record.</p><button type="button" data-life="go" data-v="inbox">Back to the inbox</button>`
      : status === 'skipped'
        ? `<p class="bm-note">You skipped this meeting. The board has noted your absence.</p><button type="button" data-life="go" data-v="inbox">Back to the inbox</button>`
        : `<p class="bm-note">Answer every question. The calendar waits on this room.</p>`;
    const date = (() => { try { return W().date(m.day); } catch (err) { return ''; } })();
    return `<section class="org board-meeting"><header class="org-cover">${g.TLClubUI.art('briefing')}<div><small>BOARD MEETING　/　${e(date)}</small><h2>${e(m.subject || 'Board meeting')}</h2><p>${e(m.from)} · ${e(s.club ? s.club.name : '')}</p></div></header>${demand}${body}${foot}</section>`;
  }

  const api = { render, meeting, questions };
  g.TLBoardMeeting = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
