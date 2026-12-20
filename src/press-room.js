/* The press room.

   A conference is not a letter: the panel is seated, the questions come one at a time from the
   journalist who thought of them, and the manager answers out loud or leaves the room. This page
   is the room itself - the masthead, the row of reporters waiting their turn, the question on the
   floor, the answers already given, and one way out, back to the inbox.

   It owns no state of its own. The conference lives in the save (`s.pressConferences`, written by
   `football-press.js` and `media-conference.js`), the answers are recorded by `mediaAnswer`, and
   the room simply shows whatever the save says is happening. */
(function (g) {
  'use strict';

  const Press = () => g.TLPress || require('./football-press.js');
  const Media = () => g.TLMediaConference || require('./media-conference.js');
  const e = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = d => {
    try { return g.TLManagerLife?.date ? g.TLManagerLife.date(d) : 'Day ' + d; } catch { return 'Day ' + d; }
  };
  const initials = name => String(name || '').split(/\s+/).filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase();

  const TYPE_LABEL = {
    appointment: 'Managerial application', 'pre-match': 'Pre-match briefing', postmatch: 'Post-match conference',
    signing: 'New signing', injury: 'Medical update', contract: 'Contract talks', trophy: 'Trophy presentation',
    registration: 'Squad registration', deadline: 'Transfer deadline', draw: 'Competition draw', breaking: 'Breaking news'
  };

  function stateOf(s) {
    const m = s.media || {};
    return {
      reputation: m.reputation ?? 50, board: m.boardTrust ?? 50, supporters: m.supporterTrust ?? 50,
      dressing: m.dressingRoom ?? 50, journalists: m.journalists || {}
    };
  }

  /* Who is in the room: every journalist with a question, in the order they will ask, with the
     relationship the manager has actually built with them. A reporter may hold more than one
     question, so a seat is only finished when every question that reporter has is answered. */
  function panel(s, c) {
    const rows = [], byId = new Map();
    const answered = new Set((c.answers || []).map(a => a.questionId));
    for (const q of c.questions || []) {
      const who = Media().byId[q.journalistId];
      if (!who) continue;
      if (!byId.has(who.id)) {
        const row = { who, rel: stateOf(s).journalists[who.id] || { score: 0, interactions: 0 }, questions: [], order: rows.length + 1 };
        byId.set(who.id, row);
        rows.push(row);
      }
      byId.get(who.id).questions.push(q);
    }
    for (const row of rows) {
      row.open = row.questions.filter(q => !answered.has(q.id));
      row.done = row.open.length === 0;
    }
    return rows;
  }

  /* A journalist is a person with a face; the initials only stand in if the engine is missing. */
  function seatAvatar(who) {
    const CH = g.TLCharacters;
    if (!CH) return `<span class="pr-seat-avatar" aria-hidden="true">${e(initials(who.name))}</span>`;
    const face = CH.head(CH.keyFor('journalist', who.id || who.name), CH.hintsFor(who.name, { nation: who.nation, role: 'Journalist' }));
    return `<span class="pr-seat-avatar" aria-hidden="true">${face}</span>`;
  }
  function seatedPanel(s, c) {
    const rows = panel(s, c), asking = (c.questions || [])[c.cursor || 0];
    return `<aside class="pr-panel" aria-label="The seated panel">
      <header><small>SEATED PANEL</small><span>${rows.length} journalist${rows.length === 1 ? '' : 's'}</span></header>
      <ol class="pr-seats">${rows.map(({ who, rel, order, open, done }) => {
        const now = asking && asking.journalistId === who.id;
        const standing = rel.score ? (rel.score > 0 ? '+' : '') + rel.score : 'new';
        return `<li class="pr-seat${now ? ' is-asking' : ''}${done ? ' is-done' : ''}">
          ${seatAvatar(who)}
          <span class="pr-seat-copy"><b>${e(who.name)}</b><small>${e(who.publication)} · ${e(who.specialty)}</small></span>
          <span class="pr-seat-meta">${now ? 'asking now' : done ? 'answered' : open.length > 1 ? `${open.length} questions` : `question ${order}`}</span>
          <span class="pr-seat-rel" title="${rel.interactions} earlier exchange${rel.interactions === 1 ? '' : 's'} · relationship ${rel.score}">${standing}</span>
        </li>`;
      }).join('')}</ol>
    </aside>`;
  }

  function masthead(s, c, state) {
    const ctx = c.context || {};
    const club = c.club || s.club?.name || s.profile?.name;
    const line = [
      ctx.opponent ? `${club} v ${ctx.opponent}` : club,
      ctx.competition,
      date(c.day)
    ].filter(Boolean).join(' · ');
    const closed = c.status !== 'invited';
    const status = c.status === 'declined' ? 'Declined' : c.status === 'delegated' ? 'Assistant took it' :
      c.status === 'ended' ? 'Ended early' : c.status === 'answered' ? 'Session complete' : 'Panel seated';
    return `<header class="pr-hero" data-pr-state="${e(c.status)}">
      <div class="pr-hero-copy">
        <small>THE PRESS ROOM · ${e(c.outlet || 'Touchline Wire')}</small>
        <h2>${e(c.title || TYPE_LABEL[c.type] || 'Press conference')}</h2>
        <p>${e(line)}</p>
      </div>
      <div class="pr-hero-state"><span class="pr-chip${closed ? ' is-closed' : ''}">${e(status)}</span>
        <small>${(c.questions || []).length} question${(c.questions || []).length === 1 ? '' : 's'} · ${e(TYPE_LABEL[c.type] || 'Media conference')}</small></div>
    </header>`;
  }

  /* The way out. A session still open can be left - the answers so far are kept and the invitation
     stays in the inbox - and a closed one is simply exited, back to the letters. */
  function exit(s, c) {
    const open = c.status === 'invited', at = c.cursor || 0, total = (c.questions || []).length;
    if (open) {
      return `<footer class="pr-exit">
        <p>${at ? `${at} of ${total} answered. ` : ''}Leaving does not cancel the invitation: it stays in the inbox until you finish it or decline.</p>
        <div class="pr-exit-actions">
          <button type="button" class="pr-btn is-quiet" data-life="go" data-v="inbox">Leave the room</button>
          ${at ? `<button type="button" class="pr-btn is-quiet" data-life="mediaEnd" data-v="${e(c.id)}">End the session now</button>` : ''}
        </div>
      </footer>`;
    }
    return `<footer class="pr-exit is-closed">
      <p>The room is closed. Every question and answer stays in your media record.</p>
      <div class="pr-exit-actions">
        <button type="button" class="pr-btn" data-life="mediaLeave">Exit the room</button>
        ${c.coverage ? '<button type="button" class="pr-btn is-quiet" data-life="go" data-v="social">Read the coverage</button>' : ''}
      </div>
    </footer>`;
  }

  function lastSession(s) {
    const done = (s.pressConferences || []).filter(c => ['answered', 'delegated', 'ended', 'declined'].includes(c.status));
    return done[done.length - 1] || null;
  }

  /* Nobody is waiting: say so, show the last session and the room's own numbers, and offer the
     two places a manager would go next. */
  function empty(s) {
    const st = stateOf(s), last = lastSession(s);
    const personality = (() => { try { return Media().personality(s.media); } catch { return 'Still emerging'; } })();
    return `<section class="press-room" data-pr-state="empty">
      <header class="pr-hero is-empty">
        <div class="pr-hero-copy"><small>THE PRESS ROOM</small><h2>Nobody is waiting</h2>
          <p>Conferences are called for significant events: a result worth explaining, a signing, a trophy, a job. When one is called, the invitation arrives in your inbox with two answers: enter, or decline.</p></div>
        <div class="pr-hero-state"><span class="pr-chip is-closed">Room empty</span><small>Media personality · ${e(personality)}</small></div>
      </header>
      <div class="pr-empty-grid">
        <article><small>MEDIA REPUTATION</small><b>${st.reputation}/100</b><p>What the press think of you, built answer by answer.</p></article>
        <article><small>RELATIONSHIPS</small><b>${Object.keys(st.journalists).length} reporters</b><p>Every journalist in this room remembers how you answered them.</p></article>
        <article><small>LAST SESSION</small>${last ? `<b>${e(last.title)}</b><p>${e(last.headline || 'Closed without answers.')} · ${e(date(last.answeredDay || last.declinedDay || last.day))}</p>` : '<b>None yet</b><p>No conference has been held in this career.</p>'}</article>
      </div>
      <footer class="pr-exit"><p>The next invitation will be written to you.</p>
        <div class="pr-exit-actions"><button type="button" class="pr-btn" data-life="go" data-v="inbox">Return to the inbox</button>
        <button type="button" class="pr-btn is-quiet" data-life="go" data-v="social">News &amp; social</button></div>
      </footer>
    </section>`;
  }

  function render(s) {
    if (!s || !s.profile) return empty(s || {});
    const conference = Press().focus(s);
    if (!conference) return empty(s);
    const open = conference.status === 'invited';
    return `<section class="press-room" data-pr-state="${e(conference.status)}" data-pr-id="${e(conference.id)}">
      ${masthead(s, conference, stateOf(s))}
      <div class="pr-floor">
        ${seatedPanel(s, conference)}
        <div class="pr-questions">${Press().conferencePanel(s, conference, { hero: false })}</div>
      </div>
      ${exit(s, conference)}
      ${open ? '' : '<p class="pr-after">The room is closed. Your media record keeps every question and every answer.</p>'}
    </section>`;
  }

  /* The response buttons live in `conferencePanel` and are dispatched by the desk, so the room
     has nothing of its own to bind. */
  const api = { render, panel, empty, masthead, exit, TYPE_LABEL };
  g.TLPressRoom = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
