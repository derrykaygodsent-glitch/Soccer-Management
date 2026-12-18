/* TOUCHLINE 26 - original data layer. Fictional clubs & players. */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Names are not a table of footballers. They are the naming traditions of the invented world,
     flattened: every given name and surname here belongs to a tribe in `world-atlas.js`, and
     `world-people.js` keeps a person's name and nationality consistent. */
  const people = global.TLWorldPeople || require('./world-people');
  const FIRST = people.GIVEN;
  const LAST = people.FAMILY;
  /* Fifty given names and sixty surnames: the size of the draw that shaped every squad before,
     kept so attribute generation stays reproducible. */
  const PHANTOM_GIVEN = FIRST.slice(0, 50);
  const PHANTOM_FAMILY = LAST.slice(0, 60);

  /* The starter season is Ligue 1: eight of its real clubs, at their real grounds. The ids are
     the old invented ones because every fixture, table row and archive entry keys on them. */
  const CLUBS = [
    { id: 'nbu', name: 'Paris Saint-Germain', short: 'PSG', city: 'Paris', rep: 88, primary: '#004170', secondary: '#da291c', gk: '#7c8cff', stadium: 'Parc des Princes', style: 'attack' },
    { id: 'rvr', name: 'Rennes', short: 'SRFC', city: 'Rennes', rep: 85, primary: '#e23027', secondary: '#000000', gk: '#3ddc84', stadium: 'Roazhon Park', style: 'possession' },
    { id: 'kgd', name: 'Lyon', short: 'OL', city: 'Lyon', rep: 82, primary: '#ffffff', secondary: '#1b3d7c', gk: '#ff7ab6', stadium: 'Groupama Stadium', style: 'press' },
    { id: 'efc', name: 'Nantes', short: 'FCN', city: 'Nantes', rep: 78, primary: '#f7d417', secondary: '#0a7d3b', gk: '#8fe3d9', stadium: 'Stade de la Beaujoire', style: 'counter' },
    { id: 'hpt', name: 'Lens', short: 'RCL', city: 'Lens', rep: 74, primary: '#f5c518', secondary: '#c8102e', gk: '#7dd3fc', stadium: 'Stade Bollaert-Delelis', style: 'direct' },
    { id: 'swl', name: 'Strasbourg', short: 'RCSA', city: 'Strasbourg', rep: 71, primary: '#009fe3', secondary: '#ffffff', gk: '#fb7185', stadium: 'Stade de la Meinau', style: 'balanced' },
    { id: 'oak', name: 'Toulouse', short: 'TFC', city: 'Toulouse', rep: 68, primary: '#6d28d9', secondary: '#ffffff', gk: '#c084fc', stadium: 'Stadium de Toulouse', style: 'defend' },
    { id: 'crl', name: 'Monaco', short: 'ASM', city: 'Monaco', rep: 64, primary: '#e63329', secondary: '#ffffff', gk: '#a3e635', stadium: 'Stade Louis II', style: 'counter' }
  ];
  /* The starter league is one France division: its clubs are local institutions, so their
     squads are mostly France-born with a diaspora from the rest of the world. */
  for (const club of CLUBS) club.nation = club.nation || 'France';
  /* The club's colours are its own: read them from the crest book rather than the demo palette. */
  const BOOK = (typeof window === 'undefined' ? require('./world-crests.js') : global.TLWorldCrests);
  if (BOOK && BOOK.CRESTS) for (const club of CLUBS) {
    const row = BOOK.CRESTS[club.name];
    if (row) { club.primary = row[0]; club.secondary = row[1]; }
  }

  // role archetypes: key attributes weighted
  const ARCH = {
    GK: { keys: ['handling', 'reflexes', 'positioning'], num: [1, 13] },
    DC: { keys: ['tackling', 'positioning', 'composure'], num: [4, 5, 6, 15] },
    FB: { keys: ['pace', 'tackling', 'workRate'], num: [2, 3, 12] },
    DM: { keys: ['tackling', 'passing', 'positioning'], num: [6, 14, 16] },
    CM: { keys: ['passing', 'workRate', 'composure'], num: [8, 10, 16, 18] },
    AM: { keys: ['passing', 'dribbling', 'shooting'], num: [10, 20] },
    W:  { keys: ['pace', 'dribbling', 'passing'], num: [7, 11, 17] },
    ST: { keys: ['shooting', 'pace', 'composure'], num: [9, 19, 21] }
  };

  const SQUAD_PLAN = ['GK', 'GK', 'DC', 'DC', 'DC', 'DC', 'FB', 'FB', 'FB', 'DM', 'CM', 'CM', 'CM', 'AM', 'W', 'W', 'ST', 'ST'];

  function genSquad(club, seed) {
    const rnd = mulberry32(seed);
    const usedNames = new Set();
    const numCount = {};
    const players = [];
    SQUAD_PLAN.forEach((pos, i) => {
      /* A club's squad is a mix: mostly local, a share from the same continent, the rest from
         anywhere. The name belongs to the person's heritage, not to the club's country.

         The draw below is a placeholder: it consumes the same two random numbers per attempt the
         attribute stream has always expected, so a squad's ratings are exactly what they were
         before the world was renamed. The printed name comes from `people`. */
      let drawn;
      do { drawn = PHANTOM_GIVEN[(rnd() * PHANTOM_GIVEN.length) | 0] + ' ' + PHANTOM_FAMILY[(rnd() * PHANTOM_FAMILY.length) | 0]; } while (usedNames.has(drawn));
      usedNames.add(drawn);
      const who = people.person(club.id + ':person:' + i, { club: club.name || club.id, home: club.nation, gender: 'Male' });
      const name = who.name;
      const base = 6 + club.rep * 0.085; // ~11.4 .. 13.5
      const attrs = {};
      const keys = ['pace', 'passing', 'shooting', 'tackling', 'dribbling', 'positioning', 'composure', 'aggression', 'workRate', 'stamina', 'handling', 'reflexes'];
      keys.forEach(k => {
        let v = base + (rnd() * 6 - 3);
        if (ARCH[pos].keys.includes(k)) v += 2.2 + rnd() * 2.4;
        if (pos === 'GK' && ['shooting', 'pace', 'dribbling', 'tackling'].includes(k)) v -= 6;
        if (pos !== 'GK' && ['handling', 'reflexes'].includes(k)) v = 3 + rnd() * 3;
        if (pos === 'ST' && k === 'tackling') v -= 3;
        if (pos === 'DC' && k === 'shooting') v -= 3;
        if (pos === 'DC' && k === 'pace') v -= 1.2;
        if ((pos === 'W' || pos === 'FB') && k === 'pace') v += 1.6;
        attrs[k] = Math.max(3, Math.min(20, Math.round(v)));
      });
      // Specialty ratings have an independent identity stream; assigning one
      // doesn't change the player's ordinary attributes or anyone's lineup.
      const deadBall = mulberry32(seedFor(club.id + ':dead-ball:' + i));
      const rate = n => Math.max(3, Math.min(20, Math.round(n)));
      attrs.throwing = rate(5 + deadBall() * 10 + (pos === 'FB' ? 3 : 0) + (attrs.passing - 12) * .30);
      attrs.throwPower = rate(5 + deadBall() * 11 + (pos === 'FB' ? 2.7 : pos === 'DC' ? 1 : 0));
      attrs.freeKicks = rate(attrs.shooting * .51 + attrs.passing * .25 + 1 + deadBall() * 7);
      attrs.penalties = rate(attrs.shooting * .55 + attrs.composure * .28 + deadBall() * 6);
      const pool = ARCH[pos].num;
      let num = pool[(numCount[pos] || 0) % pool.length];
      numCount[pos] = (numCount[pos] || 0) + 1;
      if (numCount[pos] > pool.length) num = 22 + i;
      players.push({
        id: club.id + '_' + i, name, pos, num, attrs,
        nation: who.nation, home: who.clubNation || who.nation, tribe: who.tribe, foreignBorn: who.foreignBorn,
        age: 19 + ((rnd() * 14) | 0),
        fitness: 1, rating: 6.7, yellow: 0, red: false,
        stats: { goals: 0, assists: 0, shots: 0, onTarget: 0, passes: 0, passWon: 0, tackles: 0, interceptions: 0, saves: 0, fouls: 0, keyPasses: 0 }
      });
    });
    return players;
  }

  // formation slots: x = fraction from own goal toward opp goal, y = fraction left->right
  const FORMATIONS = {
    '4-4-2': [
      { role: 'FB', x: 0.16, y: 0.10 }, { role: 'DC', x: 0.10, y: 0.36 }, { role: 'DC', x: 0.10, y: 0.64 }, { role: 'FB', x: 0.16, y: 0.90 },
      { role: 'W', x: 0.46, y: 0.10 }, { role: 'CM', x: 0.42, y: 0.38 }, { role: 'CM', x: 0.42, y: 0.62 }, { role: 'W', x: 0.46, y: 0.90 },
      { role: 'ST', x: 0.70, y: 0.40 }, { role: 'ST', x: 0.70, y: 0.60 }
    ],
    '4-3-3': [
      { role: 'FB', x: 0.16, y: 0.10 }, { role: 'DC', x: 0.10, y: 0.36 }, { role: 'DC', x: 0.10, y: 0.64 }, { role: 'FB', x: 0.16, y: 0.90 },
      { role: 'DM', x: 0.32, y: 0.50 }, { role: 'CM', x: 0.47, y: 0.30 }, { role: 'CM', x: 0.47, y: 0.70 },
      { role: 'W', x: 0.68, y: 0.10 }, { role: 'ST', x: 0.74, y: 0.50 }, { role: 'W', x: 0.68, y: 0.90 }
    ],
    '4-2-3-1': [
      { role: 'FB', x: 0.16, y: 0.10 }, { role: 'DC', x: 0.10, y: 0.36 }, { role: 'DC', x: 0.10, y: 0.64 }, { role: 'FB', x: 0.16, y: 0.90 },
      { role: 'DM', x: 0.33, y: 0.38 }, { role: 'DM', x: 0.33, y: 0.62 },
      { role: 'W', x: 0.58, y: 0.12 }, { role: 'AM', x: 0.55, y: 0.50 }, { role: 'W', x: 0.58, y: 0.88 },
      { role: 'ST', x: 0.74, y: 0.50 }
    ],
    '4-2-1-3': [
      { role: 'FB', x: 0.16, y: 0.10 }, { role: 'DC', x: 0.10, y: 0.36 }, { role: 'DC', x: 0.10, y: 0.64 }, { role: 'FB', x: 0.16, y: 0.90 },
      { role: 'DM', x: 0.33, y: 0.38 }, { role: 'DM', x: 0.33, y: 0.62 }, { role: 'AM', x: 0.55, y: 0.50 },
      { role: 'W', x: 0.68, y: 0.10 }, { role: 'ST', x: 0.74, y: 0.50 }, { role: 'W', x: 0.68, y: 0.90 }
    ],
    '3-2-5': [
      { role: 'DC', x: 0.18, y: 0.167 }, { role: 'DC', x: 0.18, y: 0.50 }, { role: 'DC', x: 0.18, y: 0.833 },
      { role: 'DM', x: 0.43, y: 0.25 }, { role: 'CM', x: 0.43, y: 0.75 },
      { role: 'W', x: 0.76, y: 0.10 }, { role: 'W', x: 0.76, y: 0.30 }, { role: 'ST', x: 0.76, y: 0.50 }, { role: 'W', x: 0.76, y: 0.70 }, { role: 'W', x: 0.76, y: 0.90 }
    ],
    '3-5-2': [
      { role: 'DC', x: 0.10, y: 0.26 }, { role: 'DC', x: 0.09, y: 0.50 }, { role: 'DC', x: 0.10, y: 0.74 },
      { role: 'WB', x: 0.44, y: 0.07 }, { role: 'CM', x: 0.42, y: 0.34 }, { role: 'DM', x: 0.34, y: 0.50 }, { role: 'CM', x: 0.42, y: 0.66 }, { role: 'WB', x: 0.44, y: 0.93 },
      { role: 'ST', x: 0.71, y: 0.40 }, { role: 'ST', x: 0.71, y: 0.60 }
    ],
    '5-3-2': [
      { role: 'FB', x: 0.15, y: 0.08 }, { role: 'DC', x: 0.09, y: 0.28 }, { role: 'DC', x: 0.08, y: 0.50 }, { role: 'DC', x: 0.09, y: 0.72 }, { role: 'FB', x: 0.15, y: 0.92 },
      { role: 'CM', x: 0.42, y: 0.28 }, { role: 'CM', x: 0.40, y: 0.50 }, { role: 'CM', x: 0.42, y: 0.72 },
      { role: 'ST', x: 0.69, y: 0.40 }, { role: 'ST', x: 0.69, y: 0.60 }
    ],
    '4-4-2 Diamond': [
      { role: 'FB', x: 0.16, y: 0.10 }, { role: 'DC', x: 0.10, y: 0.36 }, { role: 'DC', x: 0.10, y: 0.64 }, { role: 'FB', x: 0.16, y: 0.90 },
      { role: 'DM', x: 0.30, y: 0.50 }, { role: 'CM', x: 0.44, y: 0.28 }, { role: 'CM', x: 0.44, y: 0.72 }, { role: 'AM', x: 0.56, y: 0.50 },
      { role: 'ST', x: 0.71, y: 0.40 }, { role: 'ST', x: 0.71, y: 0.60 }
    ]
  };

  // Templates seed the board; custom positions and possession shapes live in the career plan.
  for(const [name,lines] of Object.entries({'3-4-3':['DC DC DC','WB CM CM WB','W ST W'],'4-1-4-1':['FB DC DC FB','DM','W CM CM W','ST'],'4-3-2-1':['FB DC DC FB','CM DM CM','AM AM','ST'],'4-2-2-2':['FB DC DC FB','DM DM','AM AM','ST ST'],'3-4-2-1':['DC DC DC','WB CM CM WB','AM AM','ST'],'4-5-1':['FB DC DC FB','W CM DM CM W','ST'],'4-3-1-2':['FB DC DC FB','CM DM CM','AM','ST ST'],'4-2-4':['FB DC DC FB','CM CM','W ST ST W'],'5-4-1':['WB DC DC DC WB','W CM CM W','ST'],'5-2-3':['WB DC DC DC WB','CM CM','W ST W'],'3-6-1':['DC DC DC','DM DM','W CM CM W','ST'],'3-3-3-1':['DC DC DC','WB DM WB','AM AM AM','ST'],'4-6-0':['FB DC DC FB','DM DM','W AM AM W']})){
    FORMATIONS[name]=lines.flatMap((line,j)=>{const roles=line.split(' ');return roles.map((role,i)=>({role,x:({DC:.12,FB:.16,WB:j?.34:.18,DM:.32,CM:.45,AM:.59,W:j===lines.length-1?.69:.47,ST:.75})[role],y:(i+.5)/roles.length}));});
  }
  const LEGACY_FORMATIONS = Object.keys(FORMATIONS);
  // Recognised 11-a-side shapes. Keep the catalogue data-driven so both phase
  // pickers and the board's formation matcher offer the same complete set.
  const RECOGNISED_FORMATIONS = [
    '4-4-2','4-4-2 Diamond','4-4-1-1','4-3-3','4-2-3-1','4-1-4-1','4-5-1','4-3-1-2','4-1-3-2','4-2-2-2','4-2-4','4-3-2-1','4-6-0','4-1-2-1-2','4-2-1-3','4-1-2-3','4-3-3 with False Nine','4-1-1-3-1',
    '3-5-2','3-4-3','3-4-2-1','3-4-1-2','3-5-1-1','3-3-3-1','3-3-1-3','3-2-4-1','3-1-4-2','3-1-3-3','3-6-1','3-1-4-1-1','3-2-3-2',
    '5-3-2','5-4-1','5-2-3','5-2-2-1','5-3-1-1','5-1-3-1','5-1-2-2','5-4-1 Diamond',
    '3-2-2-3','2-3-5','2-3-2-3','2-5-3','1-3-3-3','1-4-3-2','1-4-2-3','1-4-4-1','1-5-3-1','1-3-4-2','1-3-5-1'
  ];
  const lineRoles=(count,kind,place,total)=>{
    if(kind==='defense')return count===5?['WB','DC','DC','DC','WB']:count===4?['FB','DC','DC','FB']:count===3?['DC','DC','DC']:count===2?['DC','DC']:['DC'];
    if(kind==='forward')return count===1?['ST']:count===2?['ST','ST']:count===3?['W','ST','W']:count===4?['W','ST','ST','W']:['W','W','ST',...Array(Math.max(0,count-3)).fill('W')];
    if(total===1)return count===1?['DM']:count===2?['DM','DM']:count===3?['DM','CM','CM']:count===4?['W','CM','CM','W']:count===5?['W','CM','DM','CM','W']:['W','DM','CM','CM','DM','W'];
    if(count===1)return [place===total-1?'AM':'DM'];
    if(count===2)return place===1?['DM','DM']:place===total-1?['AM','AM']:['CM','CM'];
    if(count===3)return place===1?['DM','CM','CM']:place===total-1?['AM','AM','AM']:['W','CM','W'];
    if(count===4)return ['W','CM','CM','W'];
    return ['W','DM','CM','AM','W'];
  };
  const buildFormation=(name)=>{
    const counts=(name.match(/^\d+(?:-\d+)+/)||[])[0]?.split('-').map(Number);if(!counts)return null;
    const rows=counts.map((count,index)=>lineRoles(count,index===0?'defense':index===counts.length-1?'forward':'midfield',index,counts.length-2));
    const depths=counts.map((_,i)=>counts.length===1?.14:i===0?.14:i===counts.length-1?.9:[.32,.45,.59,.75][Math.max(0,Math.min(3,i-1))]);
    return rows.flatMap((roles,line)=>{
      let shaped=roles;
      if(name==='4-3-3 with False Nine'&&line===2)shaped=['W','AM','W'];
      if(name==='5-4-1 Diamond'&&line===1)shaped=['W','CM','CM','AM'];
      if(name==='4-1-2-1-2'&&line===1)shaped=['DM'];
      if(name==='4-1-2-1-2'&&line===2)shaped=['CM','CM'];
      if(name==='4-1-2-1-2'&&line===3)shaped=['AM'];
      return shaped.map((role,index)=>({role,x:depths[line],y:((index+0.5)/shaped.length)}));
    });
  };
  for(const name of RECOGNISED_FORMATIONS)if(!FORMATIONS[name])FORMATIONS[name]=buildFormation(name);
  FORMATIONS['4-1-2-1-2']=buildFormation('4-1-2-1-2');
  const ROLE_FIT = {
    GK: { GK: 1 }, DC: { DC: 1, FB: 0.72, DM: 0.6 }, FB: { FB: 1, WB: 0.92, DC: 0.75, W: 0.72 },
    WB: { FB: 0.9, W: 0.85, FB2: 0 }, DM: { DM: 1, CM: 0.9, DC: 0.62 }, CM: { CM: 1, DM: 0.9, AM: 0.88 },
    AM: { AM: 1, CM: 0.88, W: 0.85, ST: 0.8 }, W: { W: 1, AM: 0.85, WB: 0.82, ST: 0.78, FB: 0.6 },
    ST: { ST: 1, AM: 0.8, W: 0.78 }
  };
  ROLE_FIT.WB = { FB: 0.92, W: 0.88, CM: 0.6 };

  const ROLE_WEIGHTS = {
    GK: p => p.handling * 2 + p.reflexes * 2 + p.positioning,
    DC: p => p.tackling * 2 + p.positioning * 1.6 + p.composure + p.pace * 0.5,
    FB: p => p.pace * 1.5 + p.tackling * 1.5 + p.workRate + p.passing * 0.6,
    WB: p => p.pace * 1.6 + p.workRate * 1.4 + p.passing + p.tackling,
    DM: p => p.tackling * 1.6 + p.passing * 1.5 + p.positioning * 1.3,
    CM: p => p.passing * 2 + p.workRate * 1.2 + p.composure + p.tackling * 0.6,
    AM: p => p.passing * 1.7 + p.dribbling * 1.5 + p.shooting + p.composure * 0.6,
    W: p => p.pace * 2 + p.dribbling * 1.7 + p.passing * 0.8,
    ST: p => p.shooting * 2.2 + p.pace * 1.2 + p.composure * 1.1 + p.dribbling * 0.5
  };

  function roleFit(playerPos, slotRole) {
    if (playerPos === slotRole) return 1;
    const m = ROLE_FIT[slotRole] || {};
    return m[playerPos] || 0.35;
  }

  function bestXI(players, formationName) {
    const slots = FORMATIONS[formationName];
    const avail = players.filter(p => !p.red);
    const picked = [];
    const used = new Set();
    // Use an on-field outfielder if the only available keeper was sent off.
    const keepers = avail.filter(p => p.pos === 'GK');
    const gk = (keepers.length ? keepers : avail.slice()).sort((a, b) => ROLE_WEIGHTS.GK(b.attrs) - ROLE_WEIGHTS.GK(a.attrs))[0];
    if (gk) { picked.push({ player: gk, role: 'GK', x: 0.035, y: 0.5 }); used.add(gk.id); }
    const order = slots.map((s, i) => ({ s, i })).sort((a, b) => {
      const w = { DC: 0, FB: 1, WB: 2, DM: 3, CM: 4, AM: 5, W: 6, ST: 7 };
      return w[a.s.role] - w[b.s.role];
    });
    for (const { s } of order) {
      let best = null, bestScore = -1;
      for (const p of avail) {
        if (used.has(p.id) || p.pos === 'GK') continue;
        const score = ROLE_WEIGHTS[s.role](p.attrs) * roleFit(p.pos, s.role);
        if (score > bestScore) { bestScore = score; best = p; }
      }
      if (best) { picked.push({ player: best, role: s.role, x: s.x, y: s.y }); used.add(best.id); }
    }
    // restore formation order (GK first then slots order)
    const xi = gk ? [picked[0]] : [];
    slots.forEach(s => {
      const f = picked.find(p => p.role === s.role && p.x === s.x && p.y === s.y && !xi.includes(p));
      if (f) xi.push(f);
    });
    const bench = players.filter(p => !used.has(p.id));
    return { xi, bench };
  }

  const MENTALITIES = ['Cautious', 'Balanced', 'Positive', 'Attacking', 'All-Out Attack'];
  const PASSING = ['Short', 'Mixed', 'Direct'];
  const TEMPO = ['Slow', 'Normal', 'High'];
  const PRESS = ['Low', 'Medium', 'High'];
  const WIDTH = ['Narrow', 'Normal', 'Wide'];
  const LINE = ['Deep', 'Normal', 'High'];

  function defaultTactics(style) {
    const t = { formation: '4-3-3', mentality: 2, passing: 1, tempo: 1, press: 1, width: 1, line: 1 };
    if (style === 'attack') { t.formation = '4-2-3-1'; t.mentality = 3; t.press = 2; t.line = 2; }
    if (style === 'possession') { t.formation = '4-3-3'; t.mentality = 2; t.passing = 0; t.tempo = 1; }
    if (style === 'press') { t.formation = '4-3-3'; t.press = 2; t.tempo = 2; t.line = 2; t.mentality = 3; }
    if (style === 'counter') { t.formation = '5-3-2'; t.mentality = 1; t.passing = 2; t.line = 0; t.press = 0; }
    if (style === 'direct') { t.formation = '4-4-2'; t.passing = 2; t.tempo = 2; t.mentality = 2; }
    if (style === 'defend') { t.formation = '4-4-2'; t.mentality = 1; t.line = 0; t.width = 0; }
    return t;
  }

  function seedFor(clubId) {
    let h = 2166136261;
    for (let i = 0; i < clubId.length; i++) { h ^= clubId.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) % 1000000;
  }

  /* A player's overall is defined by his own attributes: the role's weights against a perfect
     20s score, on the 1-99 scale every room shows. Nothing external is copied in. */
  function overall(pos, attrs) {
    const w = ROLE_WEIGHTS[pos === 'CB' ? 'DC' : pos];
    if (!w) {
      const v = Object.values(attrs || {});
      return Math.max(1, Math.min(99, Math.round(v.reduce((a, b) => a + b, 0) / Math.max(1, v.length) * 5)));
    }
    const max = new Proxy({}, { get: () => 20 });
    return Math.max(1, Math.min(99, Math.round(100 * w(attrs || {}) / w(max))));
  }

  global.TLData = { mulberry32, CLUBS, genSquad, seedFor, FORMATIONS, LEGACY_FORMATIONS, bestXI, roleFit, ROLE_WEIGHTS, overall, MENTALITIES, PASSING, TEMPO, PRESS, WIDTH, LINE, defaultTactics };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.TLData;
})(typeof window !== 'undefined' ? window : globalThis);
