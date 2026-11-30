/* Former clubs keep their own balance sheet. Manager and household identity never move. */
(function(g){'use strict';const B=g.TLTechnical||require('./technical-area'),F=g.TLFASeason||require('./fa-season'),Y=g.TLTurnover||require('./season-turnover'),C=g.TLContracts||require('./player-contracts'),E=g.TLEstate||require('./club-estate'),M=g.TLMarket||require('./transfer-market');
const fields=['club','contracts','loans','roster','staff','wageDebts','trained'];const inherited=['stadiumWorks','stadiumLease','loanReturn','mandate','training','foundersMeeting'];
function leave(s,pool){if(!s.worldVersion||!s.club||s.practice||s.leagueSession||s.plans.some(e=>['director','marketDeal','contractTalk','reply','licenceDecision','licenceAppealDecision'].includes(e.kind))||s.licenceApplication?.status==='pending'||s.licenceApplication?.appeal?.status==='pending'||Object.values(s.bids||{}).some(b=>b.status==='open'))throw Error('Finish active matches, recruitment talks, board offers and pending association licensing decisions before handing over.');const name=s.club.name,n=Object.keys(F.profiles).find(n=>F.clubs(s,n,Y.season(s.day)).includes(name))||s.profile.nation;
const file={nation:n,plans:s.plans.filter(e=>inherited.includes(e.kind)),events:[],day:s.day};for(const k of fields)file[k]=s[k];(s.formerClubs||={})[name]=file;(s.marketFunds||={})[name]=s.fund;(s.careerSpells||=[]).push({club:name,nation:n,from:s.club.appointed??0,until:s.day,founder:!!s.club.owner,players:s.roster.map(id=>{const p=pool.find(x=>x.id===id);return [id,p?.name||id];})});for(const p of pool.filter(p=>s.roster.includes(p.id)&&!p.club))M.move(s,p,null,name);s.plans=s.plans.filter(e=>!inherited.includes(e.kind));B.record(s,name,null,'Manager resigned');s.club=null;s.contracts={};s.loans={};s.staff=[];s.roster=[];s.trained=null;s.wageDebts=[];s.fund=0;s.bids={};s.preferredStarter=null;s.mail.unshift({day:s.day,from:'Managers’ desk',text:`You stepped down at ${name}. Its contracts, ground and treasury stay there. You can apply for vacancies.`});}
function restore(s,name){const f=s.formerClubs?.[name];if(!f||s.club)return false;for(const k of fields)s[k]=f[k];s.plans.push(...f.plans);s.fund=s.marketFunds[name];delete s.formerClubs[name];s.club.appointed=s.day;return true;}
function countries(s,nations){if(!Object.values(s.formerClubs||{}).some(f=>f.club.owner)&&!(s.legacy?.exit&&s.club?.owner))return nations;const out={...nations};for(const [n,c] of [...Object.values(s.formerClubs||{}).map(f=>[f.nation,f.club]),[s.profile.nation,s.legacy?.exit?s.club:null]])if(c?.owner&&!out[n].includes(c.name))out[n]=out[n].concat(c.name);return out;}
function step(s,pool,table){let changed=false;for(const [name,f] of Object.entries(s.formerClubs||{})){const x={...s,...f,day:s.day,fund:s.marketFunds[name],mail:[],profile:{...s.profile,nation:f.nation},approached:{}};x.roster=pool.filter(p=>p.club===name).map(p=>p.id);E.gate(x,s.day-1);for(const e of x.plans.filter(e=>e.due<=s.day)){if(e.kind.startsWith('stadium'))E.settle(x,e.kind);if(e.kind==='training')x.trained=x.day;if(e.kind==='loanReturn'){M.back(x,e.id,pool.find(p=>p.id===e.id));changed=true;}if(e.kind==='mandate'&&x.club.promise){const m=x.club.promise,rank=table(f.nation,s.day).find(r=>r.name===name)?.rank,met=m.answer==='budget'?x.fund>=m.reserve:m.answer==='academy'?x.trained>=m.day&&pool.some(p=>p.club===name&&p.age<=21):rank&&rank<=m.target;const report=(met?'On track':'Below target')+' · inherited '+m.answer+' mandate';(s.boardMemory||=[]).push({day:s.day,maker:m.maker||s.profile.name,club:name,report});x.mail.push({text:report});}}const coach=B.office(s,name,f.nation,F.clubs(s,f.nation,Y.season(s.day))).coach;if(coach){for(const [id,c] of Object.entries(x.contracts||{})){const p=pool.find(p=>p.id===id);if(c.end-s.day!==30||!p||p.club!==name||x.loans?.[id])continue;const peers=pool.filter(q=>q.club===name&&q.pos===p.pos),wage=(g.TLFootballMemory||require('./football-memory')).wage(x,p,C.quote(p));if(x.fund>=12*wage&&(peers.length<=2||p.value>=peers.reduce((v,q)=>v+q.value,0)/peers.length)){c.end+=365;c.wage=wage;x.mail.push({text:`${coach.name} retained ${p.name} for another season.`});}}}const due=Object.keys(x.contracts||{}).filter(id=>x.contracts[id].end<=s.day&&!f.plans.some(e=>e.kind==='loanReturn'&&e.id===id&&e.due===s.day));C.morning(x);for(const id of due){if(pool.find(p=>p.id===id)?.club===name){M.move(x,{id},name,null);changed=true;}}E.upkeep(x);for(const k of fields)f[k]=x[k];f.plans=x.plans.filter(e=>e.due>s.day);s.marketFunds[name]=x.fund;if(x.moves)s.moves=x.moves;if(x.transferWire)s.transferWire=x.transferWire;for(const m of x.mail)f.events.unshift({day:s.day,text:m.text});f.events.length=Math.min(30,f.events.length);if(x.club.owner&&F.dates(s,f.nation,Y.season(s.day))[0]-7===s.day){const team=pool.filter(p=>p.club===name);if(team.some(p=>p.pos==='GK')&&team.filter(p=>p.pos!=='GK').length>=10)(s.entries||={})[Y.season(s.day)]={nation:f.nation,name,ids:team.map(p=>p.id)};}}return changed;}
function render(s){
  const W=g.TLManagerLife,{art,esc:e}=g.TLClubUI,btn=(cmd,t,v='')=>`<button data-life="${cmd}" data-v="${v}">${t}</button>`;
  const written=d=>{const iso=typeof d==='number'?W.date(d):String(d),t=new Date(iso+'T12:00:00Z');return Number.isNaN(t.getTime())?iso:t.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};
  const spells=(s.careerSpells||[]).slice().reverse(),former=s.formerClubs||{},inCharge=s.club&&!s.legacy?.exit;
  const names=new Set([...spells.map(r=>r.club),...(inCharge?[s.club.name]:[])]);
  const honours=(s.seasonBook||[]).flatMap(x=>Object.values(x.nations||{}).flatMap(n=>n.honours||[])).filter(h=>names.has(h.club)&&['Champions','Runners-up'].includes(h.title));
  const seasons=(s.seasonBook||[]).length,clubs=names.size,total=spells.length+(inCharge?1:0);
  const openable=Object.keys(former);
  const facts=[['Clubs managed',clubs],['Managerial spells',total],['Seasons finished',seasons],['Honours with these clubs',honours.length]];
  const row=r=>{
    const f=former[r.club],b=B.office(s,r.club,r.nation,W.nations[r.nation]),line=W.table(r.nation,s.day).find(x=>x.name===r.club);
    const key=(r.club+':'+r.from).replace(/[^A-Za-z0-9:]/g,'-');
    return `<article class="history-spell">
      <header><h3>${e(r.club)}</h3><p class="history-meta">${written(W.date(r.from))} to ${written(W.date(r.until))}${r.retired?' · left the game':''} · ${e(r.nation)}${r.founder?' · Founder':''}${f?' · Club kept going':r.retired?'':' · Back under your management'}</p></header>
      <p class="history-record">${line?`${line.pts} league points · ${line.rank?`${line.rank}${line.rank===1?'st':line.rank===2?'nd':line.rank===3?'rd':'th'} in the table`:'in the table'}`:'Awaiting league entry'}${f?` · Treasury ${W.money(s.marketFunds?.[r.club]||0)} · ${Object.keys(f.contracts||{}).length} agreements · ${e(f.club?.governance?.estate?.name||'No owned ground')}`:''}</p>
      ${f?`<details open><summary>Where are they now? · ${r.players.length} ${r.players.length===1?'player':'players'}</summary><div class="history-squad" data-wire-stream="spell" data-wire-key="spell:${key}" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="players">${r.players.map(([id,name])=>{const p=W.pool.find(x=>x.id===id);return `<p><span>${e(name)}</span>${p?`<button data-league-player="${e(id)}">${e(p.club||'Unattached')}</button>`:'No longer in the active player pool'}</p>`}).join('')}</div></details>${f.events.slice(0,3).map(m=>`<p class="history-event">${written(m.day)} · ${e(m.text)}</p>`).join('')}`:''}
    </article>`;
  };
  return `<section class="history-desk">
  <header class="history-hero">${art('terrace')}<div><small>Career history</small><h2>Beyond the dugout</h2><p>${clubs} ${clubs===1?'club':'clubs'} · ${total} ${total===1?'spell':'spells'} · ${seasons} ${seasons===1?'season':'seasons'} finished · ${honours.length} ${honours.length===1?'honour':'honours'}</p></div></header>
  <div class="history-grid">
    <div class="history-main">
      ${inCharge?`<article class="history-card history-current">
        <header><div><small>In charge</small><h3>${e(s.club.name)}</h3><p class="history-meta">Appointed ${written(W.date(s.club.appointed??s.startDay??0))} · day ${s.day-(s.club.appointed??s.startDay??0)+1} in the job</p></div>${s.club.owner?'<span class="history-chip">Owner</span>':''}</header>
        <p>Step down as manager, not as a person. The handover is a clean split: the club keeps what belongs to it, and you keep what belongs to you.</p>
        <dl class="history-split">
          <div><dt>Stays at ${e(s.club.name)}</dt><dd>${(s.roster||[]).length} players · ${(s.staff||[]).length} staff · ${Object.keys(s.contracts||{}).length} agreements · ${W.money(s.fund||0)} treasury · ${e(s.club.governance?.estate?.name||'no owned ground')}${s.club.owner?' · your share of the club':''}</dd></div>
          <div><dt>Travels with you</dt><dd>Your family, your wallet ${W.money(s.cash||0)} and your coaching licence</dd></div>
        </dl>
        <footer>${btn('clubResign','Leave this manager job')}${btn('go','Health & legacy','legacy')}</footer>
      </article>`:''}
      ${openable.length&&!s.club?`<article class="history-card history-return">
        <small>The door is still open</small>
        <p>A club you left keeps your squad, ground and treasury while someone else runs the day to day. Take it back and you inherit all of it, as it stands today.</p>
        <footer>${openable.map(n=>btn('clubRestore',`Return to ${e(n)}`,e(n))).join('')}</footer>
      </article>`:''}
      <article class="history-card history-list">
        <small>Managerial spells</small>
        ${spells.length?spells.map(row).join(''):'<p class="history-empty">No previous managerial spells yet. Every club you leave is written here with its final dates, its record and its squad, with the contracts, ground and treasury it kept.</p>'}
      </article>
    </div>
    <aside class="history-rail">
      <article class="history-card">
        <small>Career at a glance</small>
        <dl class="history-facts">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </article>
      ${honours.length?`<article class="history-card"><small>Honours</small><ul class="history-honours">${honours.slice(0,6).map(h=>`<li><b>${e(h.title)}</b><span>${e(h.club)} · ${h.year??''}</span></li>`).join('')}</ul></article>`:''}
      <article class="history-card history-where">
        <small>Elsewhere</small>
        ${btn('go','Health & legacy','legacy')}${btn('go','Household','household')}${btn('go','Competitions','league')}${btn('go','People','people')}
      </article>
    </aside>
  </div>
</section>`;
}
function retire(s,pool){if(!s.club)return;(s.careerSpells||=[]).push({club:s.club.name,nation:Object.keys(F.profiles).find(n=>F.clubs(s,n,Y.season(s.day)).includes(s.club.name))||s.profile.nation,founder:!!s.club.owner,from:s.club.appointed??0,until:s.day,retired:true,players:s.roster.map(id=>[id,pool.find(p=>p.id===id)?.name||id])});}
const api={retire,leave,restore,step,countries,render};g.TLSuccession=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
