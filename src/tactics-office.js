/* The Tactics room — the shape on the board, the eleven on it, and the orders behind it.
   Same engine as the match board: every drag, click and select is a matchBoard command. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const B = () => g.TLMatchBoard || {};
  const Z = () => g.TLZones || {};
  const A = () => g.TLTacticalAnalysis || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const PATHS = {
    shape: 'M3.4 6.2h17.2v11.6H3.4ZM12 6.2v11.6M3.4 12h17.2',
    sliders: 'M4.6 8.4h14.8M4.6 15.6h14.8M9.6 8.4v-2.6M14.4 18.2v-2.6',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    warn: 'M12 4.4 21 19.6H3ZM12 9.6v4.2M12 16.6h.02',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    swap: 'M4.6 8.6h12.2l-3-3M19.4 15.4H7.2l3 3',
    reset: 'M5.4 9.4A7 7 0 1 1 5 14.2M5.4 5.2v4.2h4.2',
    save: 'M5.2 5.2h10.4l3.2 3.2v10.4H5.2ZM8.4 5.2v5h7.2v-5M8.4 18.8v-5.4h7.2v5.4',
    book: 'M4.4 5.4h6.2a1.6 1.6 0 0 1 1.6 1.6v11.6a1.6 1.6 0 0 0-1.6-1.6H4.4ZM19.6 5.4h-6.2A1.6 1.6 0 0 0 11.8 7v11.6a1.6 1.6 0 0 1 1.6-1.6h6.2Z',
    tide: 'M3.6 12.4h3.2l2-5.2 3.2 10 2.2-5.4h4.2',
    back: 'M14.6 5.6 8.2 12l6.4 6.4',
    close: 'M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6'
  };
  function ico(name, cls) {
    return `<svg class="tac-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.ball}"/></svg>`;
  }

  const view = { tab: 'shape', sel: null, bench: '' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'shape'; view.sel = null; view.bench = ''; };

  /* ---------- reading the career ---------- */
  const PHASES = [['combined', 'Combined'], ['attack', 'In possession'], ['base', 'Out of possession'], ['both', 'Both']];
  const AXES = [
    ['passing', 'Passing directness', ['Much shorter', 'Shorter', 'Standard', 'More direct', 'Much more direct']],
    ['tempo', 'Tempo', ['Much lower', 'Lower', 'Standard', 'Higher', 'Much higher']],
    ['press', 'Trigger press', ['Much less often', 'Less often', 'Standard', 'More often', 'Much more often']],
    ['width', 'Attacking width', ['Narrow', 'Fairly narrow', 'Standard', 'Fairly wide', 'Wide']],
    ['line', 'Defensive line', ['Much lower', 'Lower', 'Standard', 'Higher', 'Much higher']]
  ];
  const ORDER_LABELS = {
    build: 'Build-up approach', deliveryCross: 'Crossing style', trigger: 'Press trigger', lost: 'When possession is lost',
    won: 'When possession is won', block: 'Line of engagement', step: 'Defensive line behaviour', duels: 'Tackling approach',
    gk: 'Goalkeeper tempo', target: 'Goalkeeper target', delivery: 'Goalkeeper distribution'
  };
  const IN_POSSESSION = ['build', 'deliveryCross'];
  const OUT_OF_POSSESSION = ['block', 'trigger', 'step', 'duels'];
  const TRANSITIONS = ['lost', 'won'];
  const KEEPING = ['gk', 'target', 'delivery'];
  const IND_LABELS = { position: 'Positioning', risk: 'Passing risk', shooting: 'Shooting', dribbling: 'Dribbling', pressing: 'Pressing' };

  function squadOf(s) {
    const pool = (g.TLManagerLife && g.TLManagerLife.pool) || [];
    return (s.roster || []).map((id) => pool.find((p) => p.id === id)).filter(Boolean);
  }
  function numbersFor(s) {
    const kit = g.TLKit;
    if (!kit || typeof kit.current !== 'function') return {};
    let lists = [];
    try { lists = kit.current(s).filter((r) => r.day <= s.day); } catch { lists = []; }
    const filed = lists.find((r) => r.title === s.kitScope) || lists.find((r) => r.title === kit.league);
    return (filed && filed.numbers) || {};
  }
  function defaultsFor(s) {
    const fn = g.TLBoardRoom && g.TLBoardRoom.positionalNumbers;
    return fn ? fn(s.tactic) : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }
  function read(s) {
    const players = squadOf(s);
    const plan = B().active(s);
    const sheet = B().sheet(s.tactic, plan, players);
    const readiness = g.TLDynamics.snapshot(s, players).players || {};
    const fam = (A().familiarity && A().familiarity(sheet.slots, s.boardReps)) || { position: 0, role: 0, coordination: 0 };
    const risks = (A().evaluate && A().evaluate(sheet.slots, plan, { reps: s.boardReps, readiness, familiarity: true })) || [];
    const inst = (Z().settings && Z().settings(plan)) || { fine: {}, club: {} };
    const raw = s.boardPhase || 'base';
    return {
      players, plan, slots: sheet.slots, bench: sheet.bench, readiness, fam, risks, inst,
      phase: raw === 'transition' ? 'base' : raw,
      numbers: numbersFor(s), defaults: defaultsFor(s),
      captain: (B().captain && B().captain({ tactics: { captains: s.armband || [] }, slots: sheet.slots.filter((v) => v.player) }))?.id || ''
    };
  }

  function pointOf(slot, mode) {
    const base = { x: slot.x, y: slot.y };
    if (mode === 'attack') return slot.attack || base;
    if (mode === 'combined') { const fwd = slot.attack || base; return { x: (base.x + fwd.x) / 2, y: (base.y + fwd.y) / 2 }; }
    return base;
  }
  const place = (pt) => `left:${(8 + 84 * pt.x).toFixed(2)}%;top:${(8 + 84 * pt.y).toFixed(2)}%`;
  function jobOf(slot, attack) {
    const job = attack ? (slot.attackJob || slot.job) : slot.job;
    return job || ['', '', ''];
  }
  const SINGLE = { Goalkeeper: 'GK', Striker: 'ST', Winger: 'W', Poacher: 'PO', Trequartista: 'TQ', Enganche: 'EG', Regista: 'RG', Anchor: 'AN', Mezzala: 'MZ', Carrilero: 'CR', Libero: 'LIB', Stopper: 'STP', Raumdeuter: 'RD', 'Sweeper Keeper': 'SK', Regista2: 'RG' };
  function abbr(job) {
    if (!job) return '';
    if (SINGLE[job]) return SINGLE[job];
    return job.split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join('').toUpperCase().slice(0, 4);
  }
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
  const surname = (p) => (p && p.name ? p.name.split(' ').filter(Boolean).pop() : 'Open');

  /* ---------- the board ---------- */
  const LINES = `<svg class="tac-lines" viewBox="0 0 140 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".5">
    <rect x="2" y="2" width="136" height="96"/><path d="M70 2v96"/>
    <circle cx="70" cy="50" r="12"/><circle cx="70" cy="50" r=".7" fill="currentColor"/>
    <path d="M2 24h26v52H2M2 38h10v24H2M138 24h-26v52h26M138 38h-10v24h10"/>
    <circle cx="14" cy="50" r=".7" fill="currentColor"/><circle cx="126" cy="50" r=".7" fill="currentColor"/>
    <path d="M6 2a4 4 0 0 0-4 4M6 98a4 4 0 0 1-4-4M134 2a4 4 0 0 1 4 4M134 98a4 4 0 0 0 4-4"/></g></svg>`;

  function marker(slot, i, mode, ctx) {
    const p = slot.player;
    const attack = mode === 'attack' || mode === 'combined';
    const job = jobOf(slot, attack);
    const role = attack ? (slot.attackPosition || slot.position) : slot.position;
    const n = ctx.numbers[p?.id] ?? p?.num ?? ctx.defaults[i] ?? '·';
    const duty = (job[2] || '').slice(0, 1);
    const label = p ? `${p.name} · ${job[0] || role}` : `Open position · ${role}`;
    return `<button type="button" class="tac-mk${i === 0 ? ' is-keeper' : ''}${view.sel === i ? ' is-sel' : ''}${p ? '' : ' is-open'}" data-tac-mk="${i}" style="${place(pointOf(slot, mode))}" aria-pressed="${view.sel === i}" title="${esc(label)} · drag to move or swap">
      <span class="tac-mk-shirt"><b>${esc(n)}</b></span>
      <span class="tac-mk-name">${esc(surname(p))}</span>
      <span class="tac-mk-role">${esc(abbr(job[0]) || role)}${duty ? ' · ' + esc(duty) : ''}</span>
    </button>`;
  }
  function ground(ctx, mode, cls) {
    const list = ctx.slots.map((slot, i) => marker(slot, i, mode, ctx)).join('');
    return `<div class="tac-slot"><div class="tac-ground${cls ? ' ' + cls : ''}" data-tac-ground="${mode}">${LINES}${list}</div></div>`;
  }
  function direction(mode) {
    return mode === 'attack' ? 'Attacking to the right' : mode === 'combined' ? 'Average of both phases' : 'Defending the left-hand goal';
  }

  function stage(s, ctx) {
    const phase = ctx.phase;
    const defenceLabel = Object.hasOwn((g.TLData || {}).FORMATIONS || {}, ctx.plan.defenseFormation) ? ctx.plan.defenseFormation : s.tactic;
    const attackName = ctx.plan.attackFormation || 'Same as defensive shape';
    const tabs = PHASES.map(([id, label]) => `<button type="button" data-tac-phase="${id}" aria-pressed="${phase === id}">${label}</button>`).join('');
    const body = phase === 'both'
      ? `<div class="tac-both"><section><header><b>Out of possession</b><small>${esc(defenceLabel)}</small></header>${ground(ctx, 'defense', 'is-mini')}</section>
         <section><header><b>In possession</b><small>${esc(attackName)}</small></header>${ground(ctx, 'attack', 'is-mini')}</section></div>`
      : ground(ctx, phase);
    return `<section class="tac-stage" aria-label="Team shape">
      <header class="tac-stage-head">
        <div class="tac-phase" role="group" aria-label="Which shape to show">${tabs}</div>
        <p class="tac-shape-line"><b>${esc(defenceLabel)}</b> out of possession<i></i><b>${esc(attackName)}</b> in possession</p>
      </header>
      ${body}
      <p class="tac-hint">${ico('swap')} Drag a shirt onto another to swap them, or onto the grass to move him. Click to open him.<span class="tac-dir">${esc(direction(phase === 'both' ? 'base' : phase))}</span></p>
    </section>`;
  }

  /* ---------- the side: team sheet or one player ---------- */
  function sheetRow(slot, i, ctx) {
    const p = slot.player;
    const ready = p ? ctx.readiness[p.id] || {} : {};
    const state = !p ? '' : ready.knock ? ['bad', 'Knock'] : (ready.fitness ?? 100) < 70 ? ['warn', 'Tired'] : 'ready';
    const attack = jobOf(slot, true)[0] || '—';
    const defence = jobOf(slot, false)[0] || '—';
    const n = ctx.numbers[p?.id] ?? p?.num ?? ctx.defaults[i] ?? '·';
    return `<button type="button" class="tac-row${view.sel === i ? ' is-sel' : ''}${p ? '' : ' is-open'}" data-tac-mk="${i}" aria-pressed="${view.sel === i}">
      <b class="tac-row-num">${esc(n)}</b>
      <span class="tac-row-who">${esc(p ? p.name : 'Open position')}${p && p.id === ctx.captain ? '<i class="tac-arm">C</i>' : ''}<small>${esc(defence === attack ? defence : defence + ' / ' + attack)}</small></span>
      <i class="tac-row-state" data-state="${Array.isArray(state) ? state[0] : state}">${Array.isArray(state) ? state[1] : p ? 'Ready' : ''}</i>
    </button>`;
  }
  function teamSheet(s, ctx) {
    const xi = ctx.slots.map((slot, i) => sheetRow(slot, i, ctx)).join('');
    const bench = ctx.bench.length
      ? ctx.bench.map((p) => `<button type="button" class="tac-row is-bench${view.bench === p.id ? ' is-held' : ''}" data-tac-bench="${esc(p.id)}" aria-pressed="${view.bench === p.id}">
          <b class="tac-row-num">${esc(ctx.numbers[p.id] ?? p.num ?? '·')}</b>
          <span class="tac-row-who">${esc(p.name)}<small>${esc(p.pos)} · ${esc(g.TLScoutCentre?.names?.[p.pos] || p.pos)}</small></span>
          <i class="tac-row-state" data-state="${(ctx.readiness[p.id]?.fitness ?? 100) < 70 ? 'warn' : 'ready'}">${ctx.readiness[p.id]?.fitness != null ? ctx.readiness[p.id].fitness + '%' : '—'}</i>
        </button>`).join('')
      : '<p class="tac-none">No substitutes are registered.</p>';
    const filled = ctx.slots.filter((v) => v.player).length;
    return `<header class="tac-side-head">
        <h2>Team Sheet</h2><p><b>${filled}</b> of 11 picked${ctx.plan.previousXI ? ' · an earlier XI can be restored' : ''}</p>
      </header>
      <div class="tac-side-body">
        <ol class="tac-sheet">${xi}</ol>
        <h3 class="tac-side-sub">Substitutes <small>${ctx.bench.length}</small></h3>
        <div class="tac-bench-list">${bench}</div>
        <p class="tac-side-note">${view.bench ? 'Choose a shirt on the board to bring him on.' : 'Pick a substitute, then a shirt, to make a change.'}</p>
      </div>
      <footer class="tac-side-foot">
        <button type="button" data-tac-act="bestXI">${ico('check')} Auto-pick best XI</button>
        <button type="button" data-tac-act="rotate">${ico('reset')} Rotate</button>
        ${ctx.plan.previousXI ? '<button type="button" data-tac-act="undoXI">Undo selection</button>' : ''}
      </footer>`;
  }

  function roleChips(slot, i, phase) {
    if (!slot || !slot.player) return '<p class="tac-none">No player is standing here yet.</p>';
    const attack = phase === 'attack';
    const pos = attack ? (slot.attackPosition || slot.position) : slot.position;
    const current = jobOf(slot, attack)[0];
    const options = (Z().choices ? Z().choices(pos) : []);
    return `<div class="tac-chips">${options.map((name) => {
      const fit = Z().fit(slot.player, pos, name, undefined);
      const info = (Z().roleInfo && Z().roleInfo(name)) || {};
      return `<button type="button" class="tac-chip${name === current ? ' is-on' : ''}" data-tac-role="${esc(name)}" data-tac-phase="${phase}" data-tac-slot="${i}" aria-pressed="${name === current}" title="${esc(info.description || '')}">
        <b>${esc(name)}</b><i>${Z().fitRating(fit)}</i></button>`;
    }).join('')}</div>`;
  }

  function candidates(slot, i, ctx) {
    const own = slot.player?.id;
    const list = ctx.players
      .filter((p) => p.id !== own && !p.red && (p.pos === 'GK') === (i === 0) && !ctx.slots.some((v) => v.player?.id === p.id))
      .map((p) => {
        const pos = slot.position;
        const fit = Z().fit(p, pos, jobOf(slot, false)[0], undefined);
        return { p, fit };
      })
      .sort((a, b) => b.fit - a.fit)
      .slice(0, 6);
    if (!list.length) return '<p class="tac-none">Nobody else can cover this position.</p>';
    return `<div class="tac-cands">${list.map(({ p, fit }) => `<button type="button" class="tac-cand" data-tac-pick="${esc(p.id)}" data-tac-slot="${i}">
        <span>${esc(p.name)}<small>${esc(p.pos)} · ${esc(g.TLScoutCentre?.names?.[p.pos] || p.pos)}</small></span>
        <i data-band="${fit >= 76 ? 'good' : fit >= 60 ? 'fair' : 'low'}">${Z().fitRating(fit)}</i>
      </button>`).join('')}</div>`;
  }

  function individualSelects(slot, phase, plan) {
    const p = slot.player;
    if (!p) return '';
    const chosen = ((plan.playerInstructions || {})[p.id] || {})[phase] || {};
    const groups = ['position', 'risk', 'shooting', 'dribbling', 'pressing'].filter((k) => (Z().individualInstructionChoices ? Z().individualInstructionChoices(phase, k).length : 0));
    if (!groups.length) return '';
    return `<div class="tac-ind-grid">${groups.map((k) => {
      const choices = Z().individualInstructionChoices(phase, k);
      const value = chosen[k] || 'Team default';
      return `<label>${IND_LABELS[k]}<select data-tac-ind="${phase}|${k}">${choices.map((c) => `<option${c === value ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
    }).join('')}</div>`;
  }

  function editor(s, ctx) {
    const i = view.sel;
    const slot = ctx.slots[i];
    if (!slot) return teamSheet(s, ctx);
    const p = slot.player;
    const ready = p ? ctx.readiness[p.id] || {} : {};
    return `<header class="tac-side-head">
        <button type="button" class="tac-back" data-tac-back>${ico('back')} Team sheet</button>
        <h2 data-tac-ed="${esc(p ? p.id : '')}">${esc(p ? p.name : 'Open position')}</h2>
        <p>${esc(slot.position)} · shirt ${esc(ctx.numbers[p?.id] ?? p?.num ?? ctx.defaults[i] ?? '·')}${p ? ' · age ' + esc(p.age) : ''}${p && p.id === ctx.captain ? ' · captain' : ''}</p>
      </header>
      <div class="tac-side-body">
        ${p ? `<div class="tac-facts">
          <div><span>Condition</span><b>${ready.fitness ?? '—'}%</b></div>
          <div><span>Sharpness</span><b>${ready.sharp ?? '—'}%</b></div>
          <div><span>Morale</span><b>${ready.mood ?? '—'}%</b></div>
          <div><span>Ability</span><b>${stars((g.TLDynamics.squadStars(ctx.players) || {})[p.id] || 0)}</b></div>
        </div>` : ''}
        <section class="tac-sec"><h3>Out of possession role</h3>${roleChips(slot, i, 'defense')}</section>
        <section class="tac-sec"><h3>In possession role</h3>${roleChips(slot, i, 'attack')}</section>
        <section class="tac-sec"><h3>Instructions</h3>
          <p class="tac-sec-sub">Out of possession</p>${individualSelects(slot, 'defense', ctx.plan) || '<p class="tac-none">No individual orders in this phase.</p>'}
          <p class="tac-sec-sub">In possession</p>${individualSelects(slot, 'attack', ctx.plan) || '<p class="tac-none">No individual orders in this phase.</p>'}
        </section>
        ${i === 0 ? '' : `<section class="tac-sec"><h3>Replace with</h3>${candidates(slot, i, ctx)}</section>
          ${slot.player ? `<button type="button" class="tac-danger" data-tac-clear="${i}">${ico('close')} Remove from the XI</button>` : ''}`}
      </div>`;
  }

  /* ---------- instructions ---------- */
  function axisSelect(key, label, ctx) {
    const [id, name, values] = AXES.find((a) => a[0] === key) || [key, label, []];
    const current = ctx.inst.fine?.[id] ?? ctx.inst[id] ?? 1;
    const edited = Object.hasOwn(ctx.plan.instructions || {}, id) || ctx.inst.fine?.[id] != null;
    return `<label class="tac-ctl" data-edited="${edited}"><span>${esc(name)}${edited ? '<i>Your call</i>' : ''}</span>
      <select data-tac-axis="${id}">${values.map((v, n) => `<option value="${n / 2}"${n / 2 === current ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
  }
  function orderSelect(key, ctx) {
    const values = (Z().choicesTeam && Z().choicesTeam[key]) || [];
    if (!values.length) return '';
    const current = ctx.inst.club?.[key] || '';
    const custom = Object.hasOwn(ctx.plan.orders || {}, key);
    return `<label class="tac-ctl" data-edited="${custom}"><span>${esc(ORDER_LABELS[key] || key)}${custom ? '<i>Your call</i>' : ''}</span>
      <select data-tac-order="${key}">${['System default', ...values].map((v) => {
        const value = v === 'System default' ? '' : v;
        return `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(v)}</option>`;
      }).join('')}</select></label>`;
  }
  function instructionCards(s, ctx) {
    const group = (title, keys, extra = '') => `<section class="tac-panel">
      <h3>${title}</h3>
      <div class="tac-ctl-list">${keys.map((k) => orderSelect(k, ctx)).filter(Boolean).join('')}${extra}</div>
    </section>`;
    return `<section class="tac-stage tac-stage-tall" aria-label="Team instructions">
      <header class="tac-stage-head"><h2 class="tac-h2">Team Instructions</h2>
        <p class="tac-shape-line"><b>${esc(ctx.plan.system || s.style || 'Balanced shape')}</b> is the system behind these orders</p>
      </header>
      <div class="tac-inst-grid">
        <div class="tac-panel">
          <h3>In possession</h3>
          <div class="tac-ctl-list">${axisSelect('passing', '', ctx)}${axisSelect('tempo', '', ctx)}${axisSelect('width', '', ctx)}${IN_POSSESSION.map((k) => orderSelect(k, ctx)).join('')}</div>
        </div>
        <div class="tac-panel">
          <h3>Out of possession</h3>
          <div class="tac-ctl-list">${axisSelect('press', '', ctx)}${axisSelect('line', '', ctx)}${OUT_OF_POSSESSION.map((k) => orderSelect(k, ctx)).join('')}</div>
        </div>
        <div class="tac-panel">
          <h3>Transitions</h3>
          <div class="tac-ctl-list">${TRANSITIONS.map((k) => orderSelect(k, ctx)).join('')}</div>
        </div>
        <div class="tac-panel">
          <h3>Goalkeeper distribution</h3>
          <div class="tac-ctl-list">${KEEPING.map((k) => orderSelect(k, ctx)).join('')}</div>
        </div>
      </div>
      ${planBar(s, ctx)}
    </section>`;
  }

  /* ---------- the squad table ---------- */
  function playerRow(slot, i, ctx) {
    const p = slot.player;
    const ready = p ? ctx.readiness[p.id] || {} : {};
    const attack = jobOf(slot, true);
    const defence = jobOf(slot, false);
    const fit = p ? Z().fit(p, slot.position, defence[0], undefined) : 0;
    const n = ctx.numbers[p?.id] ?? p?.num ?? ctx.defaults[i] ?? '·';
    return `<tr class="tac-tr${view.sel === i ? ' is-sel' : ''}" data-tac-mk="${i}" tabindex="0" aria-pressed="${view.sel === i}">
      <td><span class="tac-pos">${esc(slot.position)}</span></td>
      <th scope="row"><i>${esc(n)}</i>${esc(p ? p.name : 'Open position')}</th>
      <td>${esc(defence[0] || '—')}<small>${esc(defence[2] || '')}</small></td>
      <td>${esc(attack[0] || '—')}<small>${esc(attack[2] || '')}</small></td>
      <td class="tac-td-stars">${stars((g.TLDynamics.squadStars(ctx.players) || {})[p?.id] || 0)}</td>
      <td><span class="tac-fit" data-band="${fit >= 76 ? 'good' : fit >= 60 ? 'fair' : 'low'}">${p ? Z().fitRating(fit) : '—'}</span></td>
      <td>${ready.fitness != null ? ready.fitness + '%' : '—'}</td>
      <td class="tac-td-state" data-state="${ready.knock ? 'bad' : (ready.fitness ?? 100) < 70 ? 'warn' : 'ready'}">${ready.knock ? 'Knock' : (ready.fitness ?? 100) < 70 ? 'Tired' : p ? 'Ready' : '—'}</td>
    </tr>`;
  }
  function playersView(s, ctx) {
    const rows = ctx.slots.map((slot, i) => playerRow(slot, i, ctx)).join('');
    const bench = ctx.bench.map((p) => `<tr class="tac-tr is-bench" data-tac-bench="${esc(p.id)}" tabindex="0">
      <td><span class="tac-pos">${esc(p.pos)}</span></td><th scope="row"><i>${esc(ctx.numbers[p.id] ?? p.num ?? '·')}</i>${esc(p.name)}</th>
      <td>—</td><td>—</td><td class="tac-td-stars">${stars((g.TLDynamics.squadStars(ctx.players) || {})[p.id] || 0)}</td>
      <td>—</td><td>${ctx.readiness[p.id]?.fitness ?? '—'}%</td><td class="tac-td-state" data-state="ready">Substitute</td></tr>`).join('');
    return `<section class="tac-stage tac-stage-tall" aria-label="Player assignments">
      <header class="tac-stage-head"><h2 class="tac-h2">Player Instructions</h2>
        <p class="tac-shape-line">Open a player to set what he does in each phase</p></header>
      <div class="tac-table-wrap"><table class="tac-table">
        <caption class="sr-only">First team assignments</caption>
        <thead><tr><th scope="col">Pos</th><th scope="col">Player</th><th scope="col">Out of possession</th><th scope="col">In possession</th><th scope="col">Ability</th><th scope="col">Fit</th><th scope="col">Cond</th><th scope="col">State</th></tr></thead>
        <tbody>${rows}<tr class="tac-divider"><th colspan="8" scope="colgroup">Substitutes · ${ctx.bench.length}</th></tr>${bench}</tbody>
      </table></div>
    </section>`;
  }

  /* ---------- the strip ---------- */
  function libraryCard(s) {
    const library = (B().presetLibrary && B().presetLibrary(s)) || [];
    return `<section class="tac-panel">
        <h3>Tactics library</h3>
        <div class="tac-ctl-list">
          <label class="tac-ctl"><span>Name this shape</span><input type="text" maxlength="48" placeholder="Name this shape" data-tac-name></label>
          <div class="tac-lib-row">
            <button type="button" class="tac-btn" data-tac-save>${ico('save')} Save tactic</button>
            <select data-tac-preset aria-label="Saved tactics"><option value="">${library.length ? library.length + ' saved' : 'Nothing saved yet'}</option>${library.map((x) => `<option value="${esc(x.id)}"${s.activeTacticPreset === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
            <button type="button" class="tac-btn is-quiet" data-tac-load="1" ${library.length ? '' : 'disabled'}>Load</button>
          </div>
        </div>
      </section>`;
  }
  function planBar(s, ctx) {
    const defence = Object.hasOwn((g.TLData || {}).FORMATIONS || {}, ctx.plan.defenseFormation) ? ctx.plan.defenseFormation : s.tactic;
    const calls = Object.keys(ctx.plan.instructions || {}).length + Object.keys(ctx.plan.orders || {}).length;
    const fact = (label, value) => `<div><small>${esc(label)}</small><b>${esc(value)}</b></div>`;
    return `<div class="tac-plan-bar">
      ${fact('Out of possession', defence)}
      ${fact('In possession', ctx.plan.attackFormation || 'Same shape')}
      ${fact('Mentality', s.mentality || 'Balanced')}
      ${fact('Engagement', ctx.inst.club?.block || 'System default')}
      ${fact('Your calls', calls ? calls + (calls === 1 ? ' instruction' : ' instructions') : 'None yet')}
    </div>`;
  }
  function strip(s, ctx) {
    const formations = Object.keys((g.TLData || {}).FORMATIONS || {});
    const defence = Object.hasOwn((g.TLData || {}).FORMATIONS || {}, ctx.plan.defenseFormation) ? ctx.plan.defenseFormation : s.tactic;
    const attackChoices = (B().phaseFormationOptions && B().phaseFormationOptions()) || ['Same as defensive shape'];
    const attackChoice = ctx.plan.attackFormation || 'Same as defensive shape';
    const systems = Object.keys((Z().systems) || {});
    const mentality = s.mentality || 'Balanced';
    const library = (B().presetLibrary && B().presetLibrary(s)) || [];
    return `<div class="tac-strip">
      <section class="tac-panel">
        <h3>Shape</h3>
        <div class="tac-ctl-list">
          <label class="tac-ctl"><span>Out of possession</span><select data-tac-formation>${[...formations, 'Custom'].map((f) => `<option${f === defence ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
          <label class="tac-ctl"><span>In possession</span><select data-tac-attack>${attackChoices.map((f) => `<option${f === attackChoice ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
        </div>
      </section>
      <section class="tac-panel">
        <h3>Approach</h3>
        <div class="tac-ctl-list">
          <label class="tac-ctl"><span>Mentality</span><select data-tac-mentality>${['Very Defensive', 'Defensive', 'Cautious', 'Balanced', 'Positive', 'Attacking', 'Very Attacking'].map((m) => `<option${m === mentality ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
          <label class="tac-ctl"><span>Team system</span><select data-tac-system><option value="">${esc('Keep ' + (s.style || 'balanced shape'))}</option>${systems.map((k) => `<option value="${esc(k)}"${k === ctx.plan.system ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
        </div>
      </section>
      ${libraryCard(s)}
    </div>`;
  }

  function readPanel(s, ctx) {
    const short = [];
    for (const w of ctx.risks) {
      const text = String(w.text || '');
      const fit = /^(.+?) has a (\d+)% fit for (.+?) (out of possession|in possession);/.exec(text);
      const key = text.includes('little shared rehearsal') ? 'Little shared rehearsal across the shape'
        : text.includes('no holding midfielder') ? 'High press with no holding midfielder'
        : text.includes('conflicting recovery') ? 'Counter-pressing against a low block'
        : /sustain the selected press/.test(text) && text.split(' may ')[0] ? text.split(' may ')[0] + ' may not sustain the press'
        : fit ? `${fit[1]} · ${fit[3]} · ${fit[2]}% fit`
        : text.slice(0, 70);
      if (!short.includes(key)) short.push(key);
      if (short.length === 3) break;
    }
    const bar = (label, value) => `<div class="tac-meter"><span>${esc(label)}</span><b>${Math.round(value)}%</b><i><i style="width:${Math.max(0, Math.min(100, Math.round(value)))}%"></i></i></div>`;
    return `<section class="tac-panel tac-read">
      <h3>${ico('tide')} Tactical read</h3>
      ${bar('Familiarity', ctx.fam.position)}
      ${bar('Role rehearsal', ctx.fam.role)}
      ${short.length ? `<div class="tac-risks">${short.map((t) => `<p>${ico('warn')}${esc(t)}</p>`).join('')}</div>`
        : `<p class="tac-clear">${ico('check')} Nothing to flag. The shape is coherent.</p>`}
    </section>`;
  }

  /* ---------- the page ---------- */
  function render(s) {
    const ctx = read(s);
    if (view.sel != null && !ctx.slots[view.sel]) view.sel = null;
    if (view.bench && !ctx.bench.some((p) => p.id === view.bench)) view.bench = '';
    const tab = view.tab;
    const label = { shape: 'Shape', instructions: 'Instructions', players: 'Players' };
    const tabs = ['shape', 'instructions', 'players'].map((id) => `<button type="button" data-tac-tab="${id}" aria-pressed="${tab === id}">${label[id]}</button>`).join('');
    const main = tab === 'instructions'
      ? `<div class="tac-main tac-main-wide">${instructionCards(s, ctx)}<aside class="tac-side">${view.sel != null ? editor(s, ctx) : readPanel(s, ctx)}</aside></div>`
      : tab === 'players'
        ? `<div class="tac-main tac-main-wide">${playersView(s, ctx)}<aside class="tac-side">${view.sel != null ? editor(s, ctx) : readPanel(s, ctx)}</aside></div>`
        : `<div class="tac-main">${stage(s, ctx)}<aside class="tac-side">${view.sel != null ? editor(s, ctx) : teamSheet(s, ctx)}</aside></div>`;
    const art = U().art ? U().art('floodlights') : '';
    return `<section class="tac" aria-label="Tactics">
      <div class="tac-scene" aria-hidden="true">${art}</div>
      <div class="tac-in">
        <header class="tac-head">
          <div class="tac-title"><h1>Tactics</h1><p>${esc(s.club?.name || 'First team')} · <b>${esc(ctx.plan.system || s.style || 'Balanced shape')}</b></p></div>
          <nav class="tac-tabs" aria-label="Tactical workspace">${tabs}</nav>
          <div class="tac-vitals">
            <div><small>Familiarity</small><b>${Math.round(ctx.fam.position)}%</b></div>
            <div><small>Ready XI</small><b>${ctx.slots.filter((v) => v.player).length}/11</b></div>
            <button type="button" class="tac-state" data-tone="${ctx.risks.length ? 'warn' : 'good'}" data-tac-tab="instructions" title="Open the tactical read">${ctx.risks.length ? 'Needs review · ' + ctx.risks.length : 'Shape is ready'}</button>
          </div>
        </header>
        ${main}
        ${tab === 'shape' ? strip(s, ctx) : `<div class="tac-strip tac-strip-short">
          ${libraryCard(s)}
          <section class="tac-panel">
            <h3>Back to the board</h3>
            <p class="tac-panel-note">Shape lives on the pitch. Everything set here shows up there immediately.</p>
            <button type="button" class="tac-btn is-quiet" data-tac-tab="shape">Open the shape</button>
          </section>
        </div>`}
      </div>
    </section>`;
  }

  /* ---------- interaction ---------- */
  let suppress = 0, drag = null;
  function bind(root, change, draw) {
    const act = (value) => change('matchBoard', value);
    root.addEventListener('click', (ev) => {
      /* a table row is a player too */
      const row = ev.target.closest && ev.target.closest('tr[data-tac-mk], tr[data-tac-bench]');
      if (row && !(ev.target.closest && ev.target.closest('button'))) {
        if (performance.now() < suppress) return;
        const d = row.dataset;
        if (d.tacBench) {
          if (view.sel != null) { act(`pick|${view.sel}|${d.tacBench}`); view.bench = ''; return; }
          view.bench = view.bench === d.tacBench ? '' : d.tacBench; draw(); return;
        }
        const i = Number(d.tacMk);
        if (view.bench) { act(`pick|${i}|${view.bench}`); view.bench = ''; return; }
        view.sel = view.sel === i ? null : i; draw(); return;
      }
      const b = ev.target.closest && ev.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (performance.now() < suppress) return;
      if (d.tacTab) { view.tab = d.tacTab; view.sel = null; draw(); return; }
      if (d.tacPhase) { view.sel = null; act(`phase|0|${d.tacPhase}`); return; }
      if (d.tacAct) { view.sel = null; act(d.tacAct); return; }
      if (d.tacBack !== undefined) { view.sel = null; draw(); return; }
      if (d.tacClear != null) { const i = Number(d.tacClear); view.sel = null; act(`clear|${i}`); return; }
      if (d.tacRole) { act(`phaseJob|${d.tacPhase}|${d.tacSlot}|${d.tacRole}`); return; }
      if (d.tacPick) { act(`pick|${d.tacSlot}|${d.tacPick}`); view.bench = ''; return; }
      if (d.tacBench) {
        if (view.sel != null) { act(`pick|${view.sel}|${d.tacBench}`); view.bench = ''; return; }
        view.bench = view.bench === d.tacBench ? '' : d.tacBench; draw(); return;
      }
      if (d.tacSave !== undefined) {
        const name = root.querySelector('[data-tac-name]')?.value || '';
        act(`savePreset|0|${name}`);
        return;
      }
      if (d.tacLoad !== undefined) {
        const id = root.querySelector('[data-tac-preset]')?.value;
        if (id) act(`loadPreset|0|${id}`);
        return;
      }
      if (d.tacMk != null) {
        const i = Number(d.tacMk);
        if (view.bench) { act(`pick|${i}|${view.bench}`); view.bench = ''; return; }
        view.sel = view.sel === i ? null : i;
        draw();
        return;
      }
    });
    root.addEventListener('keydown', (ev) => {
      const row = ev.target.closest && ev.target.closest('tr[data-tac-mk]');
      if (!row || !['Enter', ' '].includes(ev.key)) return;
      ev.preventDefault();
      view.sel = Number(row.dataset.tacMk);
      draw();
    });
    root.addEventListener('change', (ev) => {
      const t = ev.target, d = t.dataset || {};
      if (d.tacAxis) { act(`axis|0|${d.tacAxis}|${t.value}`); return; }
      if (d.tacOrder) { if (t.value) act(`order|0|${d.tacOrder}|${t.value}`); return; }
      if (d.tacFormation) { act(`formation|0|${t.value}`); return; }
      if (d.tacAttack) { act(`attackFormation|0|${t.value}`); return; }
      if (d.tacMentality) { act(`mentality|0|${t.value}`); return; }
      if (d.tacSystem) { act(`system|0|${t.value}`); return; }
      if (d.tacInd) {
        const [phase, group] = d.tacInd.split('|');
        const id = root.querySelector('[data-tac-ed]')?.dataset.tacEd;
        if (id) act(`individual|${phase}|${id}|${group}|${t.value}`);
        return;
      }
    });
    /* drag a shirt: onto another shirt swaps them, onto the grass moves him */
    root.addEventListener('pointerdown', (ev) => {
      const mk = ev.target.closest && ev.target.closest('.tac-mk');
      if (!mk || ev.button !== 0) return;
      drag = { id: ev.pointerId, i: Number(mk.dataset.tacMk), x: ev.clientX, y: ev.clientY, el: mk, moved: false, over: null };
    });
    root.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 7) return;
      if (!drag.moved) { drag.moved = true; drag.el.classList.add('is-dragging'); }
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const over = under && under.closest ? under.closest('.tac-mk') : null;
      if (drag.over && drag.over !== over) drag.over.classList.remove('is-over');
      if (over && over !== drag.el) { over.classList.add('is-over'); drag.over = over; } else drag.over = null;
      const gEl = under && under.closest ? under.closest('[data-tac-ground]') : null;
      for (const node of root.querySelectorAll('.tac-ground.is-target')) if (node !== gEl) node.classList.remove('is-target');
      if (gEl && !over) gEl.classList.add('is-target');
    });
    root.addEventListener('pointerup', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag; drag = null;
      d.el.classList.remove('is-dragging');
      if (d.over) d.over.classList.remove('is-over');
      for (const node of root.querySelectorAll('.tac-ground.is-target')) node.classList.remove('is-target');
      if (!d.moved) return;
      suppress = performance.now() + 320;
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const over = under && under.closest ? under.closest('.tac-mk') : null;
      if (over) {
        const j = Number(over.dataset.tacMk);
        if (j !== d.i && (j === 0) === (d.i === 0)) act(`swap|${d.i}|${j}`);
        return;
      }
      const gEl = under && under.closest ? under.closest('[data-tac-ground]') : null;
      if (!gEl) return;
      const r = gEl.getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width * 100 - 8) / 84;
      const y = ((ev.clientY - r.top) / r.height * 100 - 8) / 84;
      if (!(x > .03 && x < .97 && y > .03 && y < .97)) return;
      const mode = gEl.dataset.tacGround;
      const phase = mode === 'combined' ? 'combined' : mode === 'attack' ? 'attack' : 'defense';
      act(`move|${d.i}|${x.toFixed(3)}|${y.toFixed(3)}|${phase}`);
    });
    root.addEventListener('pointercancel', () => {
      if (!drag) return;
      drag.el.classList.remove('is-dragging');
      if (drag.over) drag.over.classList.remove('is-over');
      drag = null;
    });
  }

  const api = { render, bind, set, reset, view };
  g.TLTacticsOffice = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
