/* One envelope for club-level mail.

   Transfer bids, board notes and press requests were written by three different desks, each with
   its own private fields (`topic:'transferBid'`, `pressConferenceId`, nothing at all) and each
   answered by a different branch of the inbox. This module is the single place that decides what a
   letter *is* and what can be pressed on it:

   - `write(s, letter)` is the one writer the club desks use. It keeps the legacy fields the rest of
     the game reads (`topic`, `offerClub`, `pressConferenceId`, `playerId`...) so no save breaks,
     and adds the envelope's own: `kind`, `reference`.
   - `normalise(s, m)` turns any letter - old or new - into the same eight fields, so a screen can
     read one shape instead of guessing.
   - `buttons(s, m, ctx)` returns the one action vocabulary as data: accept, decline, answer,
     pressAnswer, bidReply, neighbourChoice, or a page to open. The inbox renders it; the tests
     assert every command is a real command.

   Nothing here invents a consequence: each button is a command `manager-life` already handles. */
(function (g) {
  'use strict';
  const D = () => g.TLData || require('./data.js');

  const SHELVES = {
    offer: 'Careers', interview: 'Careers', bid: 'Club business', board: 'Governance',
    press: 'Media', contract: 'Squad', staff: 'Career office', notice: 'Club office',
  };
  const TITLES = {
    offer: 'Manager job offer', interview: 'Board interview', bid: 'Transfer approach',
    board: 'Boardroom note', press: 'Press request', contract: 'Player contract',
    staff: 'Staff career', notice: 'Correspondence',
  };

  /* What the letter is. Reads the legacy fields first, so letters written before this existed
     normalise exactly like new ones. */
  function kind(m) {
    if (m.offerClub) return 'offer';
    if (m.pressConferenceId) return 'press';
    if (/^Interview invitation/.test(String(m.text || ''))) return 'interview';
    if (m.topic === 'transferBid') return 'bid';
    if (m.from === 'Board secretary' || m.topic === 'board' || m.topic === 'boardMeeting') return 'board';
    if (m.topic === 'staff' || m.topic === 'path' || /held you on as|taken on as|adopted by the|filed and not used/.test(String(m.text || ''))) return 'staff';
    if (m.playerId || m.topic === 'expiry' || m.topic === 'departure') return 'contract';
    return 'notice';
  }

  function normalise(s, m) {
    const k = kind(m);
    const action = buttons(s, m, { page: m.page || null, label: m.actionLabel || null, reply: !!m.reply });
    return {
      id: m.mailId || null,
      day: m.day,
      from: m.from,
      shelf: SHELVES[k] || 'Club office',
      kind: k,
      subject: m.subject || TITLES[k] || 'Correspondence',
      text: m.text,
      reply: !!m.reply,
      action,
    };
  }

  /* A letter is only waiting if the conference behind it is still open. */
  function awaitsConference(s, m) {
    const c = (s.pressConferences || []).find(x => x.id === m.pressConferenceId);
    return !!c && c.status === 'invited';
  }

  /* The live bid a bid letter is about, by reference first and by the named club second. */
  function liveBid(s, m) {
    const bids = Object.values(s.bids || {}).filter(b => b && b.status === 'open');
    if (m.reference) {
      const byRef = bids.find(b => b.id === m.reference || b.name === m.reference);
      if (byRef) return byRef;
    }
    return bids.find(b => b.from === (s.club && s.club.name) && m.text && String(m.text).includes(b.name)) || null;
  }

  /* The one action vocabulary. `ctx` carries what only the inbox knows: the page `classify` chose
     for the sender, its label, and whether the letter is still waiting for a reply. */
  function buttons(s, m, ctx = {}) {
    const k = kind(m);
    const out = [];
    const add = (cmd, v, label) => out.push({ cmd, v: String(v == null ? '' : v), label });
    if (k === 'offer' && !m.offerHandled && m.offerClub) {
      add('acceptJobOffer', m.offerClub, 'Accept job offer');
      add('declineJobOffer', m.offerClub, 'Decline offer');
    }
    /* A conference is not answered in the letter: the manager walks into the room, or declines.
       Both are real commands, and both leave the letter. */
    if (k === 'press' && ctx.reply && m.pressConferenceId && awaitsConference(s, m)) {
      add('mediaDecline', m.pressConferenceId, 'Decline');
      add('mediaEnter', m.pressConferenceId, 'Enter press room');
    }
    if (k === 'interview' && ctx.reply) {
      [['budget', 'Prioritise budget'], ['academy', 'Prioritise academy'], ['promotion', 'Prioritise promotion']]
        .forEach(([priority, label]) => add('answer', priority, label));
    }
    if (k === 'bid' && ctx.reply) {
      const bid = liveBid(s, m);
      if (bid) {
        add('bidReply', 'accept|' + bid.id, 'Accept the bid');
        add('bidReply', 'reject|' + bid.id, 'Reject the bid');
      }
    }
    if (m.topic === 'neighbourhood' && ctx.reply && s.neighbourhood?.invite && s.neighbourhood.invite.choice == null) {
      add('neighbourChoice', 'share', "Co-host the founders' event");
      add('neighbourChoice', 'compete', 'Bid to host');
    }
    /* A letter that has already been answered still has somewhere to go: a handled offer opens the
       job market, a press request whose session is over opens the news desk. */
    if (k === 'offer' && m.offerHandled) add('go', 'jobs', 'Open the job market');
    if (k === 'press' && !ctx.reply) add('go', 'social', 'Open news and social');
    /* The board's demand is a room you walk into: Attend while it waits, the record after. */
    if (k === 'board' && m.topic === 'boardMeeting') add('go', 'boardMeeting', ctx.reply ? 'Attend meeting' : 'Read the meeting record');
    else if (ctx.page && k !== 'offer' && k !== 'press') add('go', ctx.page, ctx.label || 'Open');
    return out;
  }

  /* The one writer. Legacy fields travel through `ref`, so a converted desk keeps writing the
     fields every other module already reads. */
  function write(s, letter) {
    const m = { day: s.day, from: letter.from, text: letter.text };
    if (letter.topic) m.topic = letter.topic;
    if (letter.kind) m.kind = letter.kind;
    if (letter.subject) m.subject = letter.subject;
    if (letter.reference != null) m.reference = letter.reference;
    if (letter.ref) Object.assign(m, letter.ref);
    (s.mail || (s.mail = [])).unshift(m);
    return m;
  }

  const api = { SHELVES, TITLES, kind, normalise, buttons, write, liveBid };
  g.TLMailEnvelope = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
