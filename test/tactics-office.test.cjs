/* The Tactics room: the shape on the board, the sheet beside it, the orders behind it. */
const test = require('node:test');
const assert = require('node:assert');

const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

global.TLClubUI = { esc, art: () => '' };
global.TLScoutCentre = { names: { GK: 'Goalkeeper', DC: 'Centre-back', FB: 'Full-back', DM: 'Holding midfielder', CM: 'Central midfielder', AM: 'Attacking midfielder', W: 'Winger', ST: 'Striker' } };
global.TLData = {
  FORMATIONS: {
    '4-4-2': [
      { role: 'GK', x: .04, y: .5 },
      { role: 'FB', x: .14, y: .18 }, { role: 'DC', x: .14, y: .42 }, { role: 'DC', x: .14, y: .58 }, { role: 'FB', x: .14, y: .82 },
      { role: 'W', x: .45, y: .12 }, { role: 'CM', x: .45, y: .38 }, { role: 'CM', x: .45, y: .62 }, { role: 'W', x: .45, y: .88 },
      { role: 'ST', x: .8, y: .4 }, { role: 'ST', x: .8, y: .6 }
    ],
    '4-3-3': [
      { role: 'GK', x: .04, y: .5 }, { role: 'FB', x: .14, y: .18 }, { role: 'DC', x: .14, y: .42 }, { role: 'DC', x: .14, y: .58 }, { role: 'FB', x: .14, y: .82 },
      { role: 'DM', x: .36, y: .5 }, { role: 'CM', x: .48, y: .3 }, { role: 'CM', x: .48, y: .7 },
      { role: 'W', x: .78, y: .16 }, { role: 'ST', x: .84, y: .5 }, { role: 'W', x: .78, y: .84 }
    ]
  }
};
global.TLKit = { league: 'League', current: () => [], at: () => ({}) };
global.TLDynamics = {
  snapshot: () => ({ players: {} }),
  squadStars: () => ({})
};
global.TLZones = {
  systems: { 'High Press': [1, 1, 2, 2, 2], 'Low Block': [1, 0, 0, 0, 0], 'Tiki-Taka': [0, 0, 1, 1, 1] },
  axes: ['passing', 'tempo', 'press', 'width', 'line'],
  settings: (plan) => ({ ...(plan.instructions ? {} : {}), fine: { ...(plan.instructions || {}) }, club: { ...(plan.orders || {}) } }),
  choices: (pos) => ({ CB: ['Centre-Back', 'Ball-Playing Defender', 'Stopper'], CM: ['Central Midfielder', 'Box-to-Box Midfielder'], ST: ['Striker', 'Advanced Forward'], GK: ['Goalkeeper', 'Sweeper Keeper'] }[pos] || ['Central Midfielder']),
  roleInfo: (name) => ({ description: `${name} does the job asked of him.` }),
  fit: () => 72,
  fitRating: (v) => (Math.max(0, Math.min(100, Number(v) || 0)) / 20).toFixed(1),
  fitBand: (v) => (Number(v) >= 76 ? 'Excellent fit' : Number(v) >= 60 ? 'Fair fit' : 'Limited fit'),
  choicesTeam: {
    build: ['Play out of defence', 'Direct from goalkeeper'], block: ['High press', 'Mid block', 'Low block'],
    trigger: ['Always available', 'Trap on touchline'], step: ['Hold line', 'Drop off more'], duels: ['Stay on feet', 'Get stuck in'],
    lost: ['Counter-press', 'Regroup'], won: ['Counter', 'Hold shape'], gk: ['Distribute quickly'], target: ['Over opposition'], delivery: ['Roll it out'],
    deliveryCross: ['Low crosses', 'Whipped crosses']
  },
  individualInstructions: { position: ['Team default', 'Hold position'], risk: ['Team default', 'Take more risks'], pressing: ['Team default', 'Press more'], shooting: ['Team default', 'Shoot more often'], dribbling: ['Team default', 'Dribble more'] },
  individualInstructionPhases: { attack: ['position', 'risk', 'shooting', 'dribbling'], defense: ['position', 'pressing'] },
  individualInstructionChoices: (phase, group) => (global.TLZones.individualInstructionPhases[phase] || []).includes(group) ? global.TLZones.individualInstructions[group] : []
};
global.TLTacticalAnalysis = {
  familiarity: () => ({ position: 88, role: 40, coordination: 12 }),
  evaluate: () => [{ level: 'warning', player: 'Luca Alves', text: 'Luca Alves has a 31% fit for Full-Back out of possession; the role demands attributes they lack.' }]
};
global.TLMatchBoard = {
  active: (s) => (s.boards && s.boards[0]) || {},
  sheet: (f, plan, players) => {
    const ids = (plan && plan.ids) || [];
    const squad = players.slice();
    const slots = global.TLData.FORMATIONS[f].map((slot, i) => ({
      ...slot, position: slot.role === 'GK' ? 'GK' : slot.role === 'FB' ? 'CB' : slot.role === 'DC' ? 'CB' : slot.role === 'ST' ? 'ST' : slot.role === 'W' ? 'WM' : 'CM',
      job: [slot.role === 'GK' ? 'Goalkeeper' : slot.role === 'ST' ? 'Striker' : slot.role === 'W' ? 'Winger' : slot.role === 'CM' ? 'Central Midfielder' : 'Centre-Back', '', 'Support'],
      attackJob: [slot.role === 'GK' ? 'Goalkeeper' : slot.role === 'ST' ? 'Striker' : slot.role === 'W' ? 'Winger' : slot.role === 'CM' ? 'Central Midfielder' : 'Centre-Back', '', 'Support'],
      player: ids[i] ? squad.find((p) => p.id === ids[i]) || null : squad[i] || null
    }));
    const used = new Set(slots.map((v) => v.player && v.player.id).filter(Boolean));
    return { slots, bench: squad.filter((p) => !used.has(p.id)) };
  },
  captain: () => null,
  positionalNumbers: () => [1, 2, 4, 5, 3, 11, 8, 6, 7, 10, 9],
  phaseFormationOptions: () => ['Same as defensive shape', '4-4-2', '4-3-3', 'Custom'],
  presetLibrary: (s) => (s.tacticLibrary ||= [])
};
global.TLManagerLife = { pool: [] };

const tactics = require('../src/tactics-office.js');

const player = (id, name, pos, num) => ({ id, name, pos, num, age: 26, attrs: { passing: 12, tackling: 12, technique: 12, positioning: 12, workRate: 12, vision: 12, pace: 12, stamina: 12, strength: 12 }, value: 40000 });
global.TLManagerLife.pool = [
  player('p1', 'Kofi Bell', 'GK', 1), player('p2', 'Haru Mensa', 'GK', 2), player('p3', 'Javi Costa', 'DC', 4),
  player('p4', 'Luca Costa', 'DC', 5), player('p5', 'Nico Kael', 'DC', 16), player('p6', 'Ari Ibarra', 'FB', 12),
  player('p7', 'Luca Alves', 'FB', 6), player('p8', 'Kofi Costa', 'W', 10), player('p9', 'Haru Kael', 'CM', 8),
  player('p10', 'Luca Vico', 'CM', 9), player('p11', 'Ren Kone', 'W', 14), player('p12', 'Rafael Miro', 'ST', 13),
  player('p13', 'Theo Soro', 'ST', 11), player('p14', 'Javi Roke', 'CM', 15), player('p15', 'Ivo Salvi', 'FB', 22)
];
const career = {
  id: 'career-tactics', day: 194, tactic: '4-4-2', mentality: 'Balanced', style: 'Balanced shape',
  club: { name: 'Asempa Athletic', emblem: '◇' },
  roster: global.TLManagerLife.pool.map((p) => p.id),
  boards: [{ ids: ['p1', 'p6', 'p3', 'p5', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p13'] }],
  boardPhase: 'base', boardReps: {}, tacticLibrary: []
};

const render = (patch) => { tactics.reset(); tactics.set(patch || {}); return tactics.render(career); };

test('the board shows the eleven in the chosen shape', () => {
  const html = render();
  assert.match(html, /<h1>Tactics<\/h1>/);
  for (const label of ['Shape', 'Instructions', 'Players', 'Combined', 'In possession', 'Out of possession', 'Both']) {
    assert.match(html, new RegExp(label), `the page is missing ${label}`);
  }
  assert.equal((html.match(/class="tac-mk[ "]/g) || []).length, 11, 'the board should carry eleven shirts');
  assert.match(html, /4-4-2/);
  assert.match(html, /Team Sheet/);
  assert.match(html, /11<\/b> of 11 picked/);
  for (const name of ['Kofi Bell', 'Haru Kael', 'Theo Soro']) assert.match(html, new RegExp(name));
  assert.match(html, /data-tac-act="bestXI"/);
  assert.match(html, /data-tac-formation/);
  assert.match(html, /data-tac-attack/);
  assert.match(html, /data-tac-mentality/);
});

test('opening a shirt hands over his roles, his orders and the men who could take the shirt', () => {
  const html = render({ sel: 2 });
  assert.match(html, /Back|Team sheet/);
  assert.match(html, /Out of possession role/);
  assert.match(html, /In possession role/);
  assert.match(html, /data-tac-role="Centre-Back"/);
  assert.match(html, /Replace with/);
  assert.match(html, /data-tac-clear="2"/);
  assert.match(html, /data-tac-ind="defense\|position"/);
  /* the keeper slot has no replace list, so nobody can be dragged out of goal */
  const keeper = render({ sel: 0 });
  assert.doesNotMatch(keeper, /data-tac-clear="0"/);
});

test('team instructions are the engine\'s own orders', () => {
  const html = render({ tab: 'instructions' });
  assert.match(html, /Team Instructions/);
  for (const axis of ['passing', 'tempo', 'press', 'width', 'line']) assert.match(html, new RegExp(`data-tac-axis="${axis}"`));
  for (const order of ['build', 'block', 'trigger', 'step', 'duels', 'lost', 'won', 'gk', 'target', 'delivery']) {
    assert.match(html, new RegExp(`data-tac-order="${order}"`), `the ${order} order is missing`);
  }
  assert.match(html, /System default/);
  assert.match(html, /Your calls/);
  assert.match(html, /Tactics library/);
});

test('the player table carries both phases and the substitutes', () => {
  const html = render({ tab: 'players' });
  assert.match(html, /Player Instructions/);
  assert.match(html, /Out of possession<\/th>/);
  assert.match(html, /In possession<\/th>/);
  assert.equal((html.match(/class="tac-tr/g) || []).length, 11 + 4, 'eleven starters and four substitutes');
  assert.match(html, /Substitutes · 4/);
});

test('both phases puts two boards on the table', () => {
  const html = render({ phase: 'both' });
  const both = { ...career, boardPhase: 'both' };
  tactics.reset();
  const out = tactics.render(both);
  assert.match(out, /Out of possession/);
  assert.match(out, /In possession/);
  assert.equal((out.match(/data-tac-ground=/g) || []).length, 2);
});

test('a saved shape is offered back and the run of the page is clean', () => {
  const saved = { ...career, tacticLibrary: [{ id: 'saved-194-1', name: 'Ring Road press', formation: '4-4-2', plan: {} }] };
  tactics.reset();
  const html = tactics.render(saved);
  assert.match(html, /Ring Road press/);
  assert.match(html, /data-tac-load/);
  assert.doesNotMatch(html, /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('an empty squad still shows the board rather than nothing', () => {
  const empty = { ...career, roster: [], boards: [{ ids: [] }] };
  tactics.reset();
  const html = tactics.render(empty);
  assert.match(html, /Tactics/);
  assert.match(html, /Open position/);
});
