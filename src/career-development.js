/* Career player development: projected growth, minutes and the path to the first team. */
(function (g) {
  'use strict';
  const U = g.TLClubUI || {};
  const esc = U.esc || String;
  const W = () => g.TLManagerLife;
  const day = d => W().date(Number(d) || 0);
  const D = () => g.TLData;
  const maximum = new Proxy({}, { get: () => 20 });
  function ability(p) {
    const w = D().ROLE_WEIGHTS?.[p.pos==='CB'?'DC':p.pos];
    if (!w) return 0;
    return Math.max(0,Math.min(100,Math.round(100*w(p.attrs||{})/w(maximum))));
  }
  // Reuse the player model’s individual estimated ceiling rather than assigning the same age band to every prospect.
  function ceiling(p) {
    const current = ability(p);
    try {
      const projected = g.TLZones?.ability?.(p.pos === 'CB' ? { ...p, pos: 'DC' } : p)?.pa;
      if (Number.isFinite(projected)) return Math.max(current, Math.min(100, Math.round(projected / 2)));
    } catch {}
    const room = p.age <= 17 ? 22 : p.age <= 19 ? 16 : p.age <= 21 ? 11 : p.age <= 23 ? 6 : 2;
    return Math.min(99, current + room);
  }
  function training(s, p) {
    try { return g.TLDynamics?.state?.(s, p) || null; } catch { return null; }
  }
  function minutes(s, p) {
    try { return s.dressing?.workload?.[p.id]?.minutes || 0; } catch { return 0; }
  }
  function sessions(s, p) {
    try { return s.dressing?.workload?.[p.id]?.sessions || 0; } catch { return 0; }
  }
  const number = n => (Number(n) || 0).toLocaleString('en-GB');
  const label = key => String(key).replace(/([A-Z])/g, ' $1').replace(/^./, x => x.toUpperCase());
  const signed = n => `${n > 0 ? '+' : ''}${Number(n)}`;
  function logs(s, p) {
    return (s.playerGrowth?.[p.id]?.log || [])
      .filter(x => x.attribute && x.day != null && Number.isFinite(Number(x.day)) && s.day >= x.day && Number.isFinite(Number(x.delta)) && Number(x.delta))
      .slice().sort((a,b) => b.day - a.day);
  }
  function next(s,p,v,mins) {
    if (v?.knock || v?.injuredUntil > s.day) return { rank:0, title:'Recover first', note:`Expected return ${day(v.injuredUntil)}. Review condition before increasing the load.`, page:'medical', link:'Medical Centre' };
    if (v?.fitness < 70) return { rank:1, title:'Reduce the load', note:`Condition is ${v.fitness}%. Give this player time to recover before adding work.`, page:'medical', link:'Medical Centre' };
    if (v?.sharp < 65) {
      const strain = g.TLHousehold?.strain?.(s);
      if (strain?.sharpness) return { rank:2, title:'Build sharpness', note:`Sharpness is ${v.sharp}%. Household strain is costing ${strain.sharpness} sharpness points per team session.`, page:'household', link:'Household' };
      return { rank:2, title:'Build sharpness', note:`Sharpness is ${v.sharp}%. Review upcoming training before increasing match exposure.`, page:'training', link:'Training' };
    }
    if (p.age <= 23 && mins < 300) return { rank:3, title:'Find match minutes', note:`${number(mins)} competitive minutes this season. Consider a bench place or a friendly if the schedule suits.`, page:'squad', link:'First team' };
    if (p.age <= 23 && !(s.staffGrowth?.[p.id]?.sessions > 0)) return { rank:4, title:'Review coaching', note:'No individual staff sessions recorded yet. Check your development assignments.', page:'staff', link:'Staff' };
    return { rank:5, title:'Monitor progress', note:'No immediate flag in this review. Check again after training or a match.', page:'training', link:'Training' };
  }
  function row(s, p) {
    const v = training(s,p), mins = minutes(s,p);
    return {p,v,mins,log:logs(s,p),next:next(s,p,v,mins)};
  }
  const go = (page, link) => `<button type="button" class="dvx-link" data-life="go" data-v="${page}">${link}</button>`;
  function focus(s, row) {
    const {p,v,mins,log,next} = row, a = ability(p), c = ceiling(p);
    const legacy = Object.entries(p.change || {}).filter(([,n]) => Number.isFinite(Number(n)) && Number(n));
    const changes = log.map(x => `<li><span><b>${esc(label(x.attribute))}</b><small>${esc(x.staff || x.source || 'Development staff')} · ${esc(day(x.day))}</small></span><strong data-loss="${Number(x.delta)<0}">${signed(Number(x.delta))}</strong></li>`).join('');
    return `<article class="dvx-focus" aria-labelledby="dvx-player"><header><div><span class="dvx-label">Player focus</span><h2 id="dvx-player">${esc(p.name)}</h2><span class="dvx-meta">${esc(p.pos)} · Age ${esc(p.age)}${p.nation ? ` · ${esc(p.nation)}` : ''}</span></div><span class="dvx-position" aria-hidden="true">${esc(p.pos)}</span></header>
      <section class="dvx-action" data-level="${next.rank}"><div><h3>${next.title}</h3><p>${esc(next.note)}</p></div>${go(next.page,next.link)}</section>
      <dl class="dvx-work"><div><dt title="Competitive minutes this season">Match minutes</dt><dd>${number(mins)}</dd></div><div><dt title="Team sessions this season">Team sessions</dt><dd>${number(sessions(s,p))}</dd></div><div><dt title="All recorded individual staff sessions">Individual staff sessions</dt><dd>${number(s.staffGrowth?.[p.id]?.sessions)}</dd></div>${v ? `<div><dt>Condition / sharpness</dt><dd>${v.fitness}% / ${v.sharp}%</dd></div>` : ''}</dl>
      <section class="dvx-record"><div class="dvx-caption"><h3>Recorded attribute changes</h3><small>Latest first</small></div>${changes ? `<ul>${changes}</ul>` : '<p>No individual attribute change logged yet.</p>'}${legacy.length ? `<details class="dvx-review"><summary>Last season’s attribute review</summary><ul>${legacy.map(([key,n]) => `<li><b>${esc(label(key))}</b><strong data-loss="${Number(n)<0}">${signed(Number(n))}</strong></li>`).join('')}</ul></details>` : ''}</section>
      <section class="dvx-projection"><div class="dvx-caption"><h3>Ability estimate</h3><small>Out of 100</small></div><div class="dvx-scale" aria-hidden="true" style="--now:${a}%;--target:${c}%"><i></i><b></b><span></span></div><p><b>${a} current</b><b>${c} estimated potential</b></p><small>Potential is a projection, not recorded improvement.</small></section>
    </article>`;
  }
  function render(s, selected) {
    const roster = new Set(s.roster || []), team = (W().pool || []).filter(p => roster.has(p.id)).map(p => row(s,p));
    const prospects = team.filter(x => x.p.age <= 23).sort((a,b) => a.next.rank - b.next.rank || (b.log[0]?.day ?? -1) - (a.log[0]?.day ?? -1) || a.p.name.localeCompare(b.p.name));
    const seniors = team.filter(x => x.p.age > 23).sort((a,b) => a.p.name.localeCompare(b.p.name));
    const active = team.find(x => x.p.id === selected) || prospects[0] || seniors[0];
    const recent = prospects.filter(x => x.log[0] && s.day - x.log[0].day <= 7).length;
    const flagged = prospects.filter(x=>x.next.rank<5).length;
    const option = x => `<option value="${esc(x.p.id)}"${x === active ? ' selected' : ''}>${esc(x.p.name)} · ${x.p.age <= 23 ? x.next.title : esc(x.p.pos)}</option>`;
    const reports = g.TLStaffOffice?.reportPanel?.(s,'development');
    return `<section class="dvx"><header class="dvx-heading"><div><span class="dvx-label">Squad / Development</span><h2>Player development</h2><p>${esc(day(s.day))} · ${esc(s.club?.name || 'Career')}</p></div></header>
      ${active ? `<div class="dvx-layout"><section class="dvx-queue"><header><div><h2>Today’s review</h2><p>${flagged ? `${flagged} ${flagged===1?'prospect has':'prospects have'} a suggested next step` : 'No prospect flags today'}${recent ? ` · ${recent} with a change in the last 7 days` : ''}</p></div></header>
      <label class="dvx-picker">View player<select data-development-picker>${prospects.length?`<optgroup label="Prospects · 23 and under">${prospects.map(option).join('')}</optgroup>`:''}${seniors.length?`<optgroup label="Senior players">${seniors.map(option).join('')}</optgroup>`:''}</select></label>
      ${prospects.length ? `<ul>${prospects.map(x=>`<li><button type="button" aria-pressed="${x===active}" data-development-player="${esc(x.p.id)}"><span class="dvx-pos">${esc(x.p.pos)}</span><span><b>${esc(x.p.name)}</b><small>Age ${esc(x.p.age)} · ${x.next.title}</small></span>${x.log[0] && s.day-x.log[0].day<=7 ? `<em>${esc(label(x.log[0].attribute))} ${signed(Number(x.log[0].delta))}</em>` : ''}</button></li>`).join('')}</ul>` : '<p class="dvx-no-prospects">No players aged 23 or under. Open a senior player from the selector.</p>'}</section>${focus(s,active)}</div>` : `<section class="dvx-empty"><h2>No players to develop yet</h2><p>Registered players’ minutes and progress will appear here.</p>${go('scouting','Open scouting')}</section>`}
      ${reports ? `<details class="dvx-reports"><summary>Development staff and reports</summary>${reports}</details>` : ''}
    </section>`;
  }
  g.TLCareerDevelopment = { render, ability, ceiling };
  if (typeof module !== 'undefined') module.exports = g.TLCareerDevelopment;
})(typeof window === 'undefined' ? globalThis : window);
