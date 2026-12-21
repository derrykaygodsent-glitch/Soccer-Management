/* A coach's identity follows them between jobs. Changes take effect after the review day's matches. */
(function(g){'use strict';
const dayText=iso=>{const d=new Date(String(iso)+'T12:00:00Z');return Number.isNaN(d.getTime())?String(iso):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};const D=g.TLData||require('./data'),Y=g.TLTurnover||require('./season-turnover');
const labels={press:'High press',counter:'Counterattack',possession:'Possession',direct:'Direct play',defend:'Low block',attack:'Attacking football'},styles=Object.keys(labels),first='Mara Ivo Tari Ama Niko Lea Ren Rafael Felix Ayo Jonas Sora Mina Arlo Tomás Alba Kofi Emil'.split(' '),last='Soro Varela Larne Calder Arden Vico Kael Okoro Silva Ito Novak Mendes Rivas Elsen Neri Bell Daro Mensa'.split(' ');
function person(id){const r=D.mulberry32(D.seedFor(id));return {id,name:first[Math.floor(r()*first.length)]+' '+last[Math.floor(r()*last.length)],style:styles[Math.floor(r()*styles.length)]};}
function office(s,club,nation,clubs,at=s.day){const idx=clubs.indexOf(club),ownership=s.clubOwnership?.[club],budget=s.marketFunds?.[club]??(65000+D.seedFor(club)%180000),target=ownership?.target??(1+D.seedFor(club+'board')%3),entry=(s.benches?.[club]||[]).filter(x=>x.day<=at).at(-1),coach=entry?entry.coach:idx===0||clubs.length>10&&idx===clubs.length-1?null:person(s.id+':opening:'+club);return {coach,day:entry?.day??0,budget,target,nation,club};}
function reserved(s,club){return (!s.legacy?.exit&&s.club?.name===club)||s.interview===club||s.plans.some(p=>p.kind==='application'&&p.id===club||p.kind==='decision'&&p.id.split('|')[0]===club);}
function record(s,club,coach,reason,former=null){((s.benches||={})[club]||=[]).push({day:s.day,coach,reason,former});}
function tick(s,nations,table,mail){for(const [n,clubs] of Object.entries(nations)){const F=g.TLFASeason||require('./fa-season');const review=F.modern(s,Y.season(s.day))?F.dates(s,n,Y.season(s.day)).includes(s.day):Y.round(s.day,clubs.length)>Y.round(s.day-1,clubs.length);let rows;for(const club of clubs){if(reserved(s,club))continue;const b=office(s,club,n,clubs);if(!b.coach){if(s.day-b.day<10+D.seedFor(club)%8)continue;const employed=new Set(Object.entries(nations).flatMap(([country,list])=>list.map(c=>office(s,c,country,list).coach?.id)));const candidates=Object.values(s.benches||{}).flat().filter(e=>e.former&&!employed.has(e.former.id)).map(e=>e.former);const coach=candidates.length?candidates[D.seedFor(club+s.day)%candidates.length]:person(s.id+':hire:'+club+':'+s.day);record(s,club,coach,'Appointed');if(n===s.profile.nation)mail('Managers’ desk',club+' appointed '+coach.name+'. '+labels[coach.style]+' is the new approach.');}else if(review&&s.day-b.day>=21){rows||=table(n,s.day);const r=rows.find(x=>x.name===club);if(r&&r.rank>=b.target+2&&r.p>=3&&r.form.slice(-3).filter(x=>x==='L').length>=2){record(s,club,null,'Board dismissal',b.coach);if(n===s.profile.nation)mail('Managers’ desk',club+' parted company with '+b.coach.name+'. The board is accepting applications.');}}}}}
function render(s, n) {
  const W = g.TLManagerLife, { esc: e, art } = g.TLClubUI, list = W.nations[n];
  const dayText = iso => { const d = new Date(String(iso) + 'T12:00:00Z'); return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  const rows = list.map(club => {
    const b = office(s, club, n, list), me = !s.legacy?.exit && s.club?.name === club;
    const who = me ? `<button class="world-entity-link" data-world-manager="user:${e(s.id)}">${e(s.profile.name)}</button>`
      : b.coach ? `<button class="world-entity-link" data-world-manager="${e(b.coach.id)}" data-world-manager-club="${e(club)}">${e(b.coach.name)}</button>`
        : '<em class="dugout-open">Caretaker in charge</em>';
    const style = me ? e(s.tactic) : b.coach ? `${D.defaultTactics(b.coach.style).formation} · ${labels[b.coach.style]}` : 'Board seeking a permanent manager';
    const bench = (s.benches?.[club] || []).slice().reverse();
    const own = s.clubOwnership?.[club];
    return `<article class="dugout-row${me ? ' dugout-mine' : ''}">
      <header><h3>${e(club)}</h3>${me ? '<span class="dugout-chip">You</span>' : ''}</header>
      <p class="dugout-manager">${who}</p>
      <p class="dugout-style">${style}</p>
      <dl class="dugout-facts"><div><dt>Board target</dt><dd>top ${b.target}</dd></div><div><dt>Budget</dt><dd>${W.money(b.budget)}</dd></div></dl>
      ${own ? `<p class="dugout-own"><b>Consortium control</b> · ${e(own.consortium)} holds ${own.shares}% since ${dayText(W.date(own.acquired))}. ${W.money(own.capital)} committed.</p>` : ''}
      ${!b.coach && !s.club && !s.draft && !reserved(s, club) ? `<button class="dugout-apply" data-life="apply" data-v="${e(club)}">Apply for job</button>` : ''}
      ${bench.length ? `<details open class="dugout-history"><summary>Appointment history · ${bench.length}</summary><div data-wire-stream="bench" data-wire-key="bench:${e(club)}" data-wire-size="4" data-wire-size-phone="3" data-wire-noun="appointments">${bench.map(x => `<p><span>${dayText(W.date(x.day))}</span><span>${e(x.reason)}${x.coach ? ` · <button class="world-entity-link" data-world-manager="${e(x.coach.id)}" data-world-manager-club="${e(x.club || club)}">${e(x.coach.name)}</button>` : x.former ? ` · <button class="world-entity-link" data-world-manager="${e(x.former.id)}" data-world-manager-club="${e(club)}">${e(x.former.name)}</button>` : ''}</span></p>`).join('')}</div></details>` : ''}
    </article>`;
  }).join('');
  return `<section class="dugouts">
    <header class="cup-hero">${art('briefing')}<div><small>${e(n)}　 /　 MANAGER DIRECTORY</small><h2>Managers &amp; boards</h2><p>Compare each club’s manager, tactical approach, board target and available budget. Open a history to see previous appointments.</p><div class="cup-summary"><span><b>${list.length}</b> clubs</span><span><b>${list.filter(c => !office(s, c, n, list).coach).length}</b> vacancies</span></div></div></header>
    <div class="dugout-grid" data-wire-stream="dugouts" data-wire-key="dugouts:${e(n)}" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="clubs">${rows}</div>
  </section>`;
}
const api={office,record,tick,render,labels,person};g.TLTechnical=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
