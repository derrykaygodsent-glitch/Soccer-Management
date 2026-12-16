/* Matches is the manager's match week: one fixture in focus, the six jobs that prepare it, and the season behind it. */
(function(g){
  'use strict';
  const W=g.TLManagerLife||require('./manager-life'), F=g.TLFASeason||require('./fa-season'), Y=g.TLTurnover||require('./season-turnover');
  const C=g.TLCups||require('./cup-circuit'), Dyn=g.TLDynamics||require('./team-dynamics');
  const Crest=g.TLClubCrest||require('./club-crest');
  const Kit=g.TLKit||require('./squad-registration'), FA=g.TLFAOffice||require('./fa-office');
  const SECTIONS=[['next','Matchday'],['season','Fixtures & Results']];
  const esc=v=>g.TLClubUI.esc(v);
  const stamp=day=>new Date(W.iso(day)+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  const long=day=>new Date(W.iso(day)+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const ago=(s,day)=>day===s.day?'Today':day===s.day+1?'Tomorrow':day===s.day-1?'Yesterday':day>s.day?`In ${day-s.day} days`:`${s.day-day} days ago`;
  const memo=new Map();

  function nation(s){
    const club=s.club?.name;
    if(!club)return null;
    if(s.club.owner)return s.profile.nation;
    return Object.keys(W.nations||{}).find(k=>(W.nations[k]||[]).includes(club))||null;
  }

  /* Every fixture the club has a result for, and every one still to play, from league, cups and friendlies. */
  function ledger(s){
    const club=s.club?.name, out={played:[],ahead:[]};
    if(!club)return out;
    const key=[s.id,club,s.day,Object.keys(s.leagueScores||{}).length,JSON.stringify(s.cupScores||{}).length,(s.friendlyHistory||[]).length,JSON.stringify(s.friendly||null)].join('|');
    if(memo.has(key))return memo.get(key);
    const seen=new Set();
    const add=row=>{
      if(!row.team||!row.host||![row.team,row.host].includes(club))return;
      const stamp=[row.kind,row.key||'',row.day,row.team,row.host].join('|');
      if(seen.has(stamp))return;
      seen.add(stamp);
      row.own=row.team===club?0:1;
      if(row.score)out.played.push(row); else out.ahead.push(row);
    };
    const n=nation(s);
    if(n){
      const year=Y.season(s.day);
      for(const y of [year-1,year,year+1]){
        let rows=[];
        try{rows=F.fixtures(s,n,y)||[];}catch{rows=[];}
        for(const f of rows)add({kind:'league',comp:F.leagueName(s,n,y)||'District league',day:f.day,key:f.key,team:f.team,host:f.host,kickoff:f.kickoff||'',score:s.leagueScores?.[f.key]?.score||null,pens:s.leagueScores?.[f.key]?.pens||null});
      }
    }
    let cups=[];
    try{cups=C.circuit(s,W.pool)||[];}catch{cups=[];}
    for(const cup of cups){
      if(cup.national)continue;
      for(const round of cup.rounds||[])for(const f of round||[])add({kind:'cup',comp:cup.title,day:f.day,key:f.key,team:f.team,host:f.host,kickoff:f.kickoff||'',score:f.result?.score||null,pens:f.result?.pens||null});
    }
    for(const f of s.friendlyHistory||[])add({kind:'friendly',comp:'Friendly',day:f.day,team:f.team,host:f.host,score:f.result||null,pens:null});
    if(s.friendly&&!s.friendly.result)add({kind:'friendly',comp:'Friendly',day:s.friendly.day,team:s.friendly.team,host:s.friendly.host,score:null,pens:null});
    out.played.sort((a,b)=>b.day-a.day);
    out.ahead=out.ahead.filter(r=>r.day>=s.day).sort((a,b)=>a.day-b.day);
    memo.set(key,out);
    if(memo.size>12)memo.delete(memo.keys().next().value);
    return out;
  }

  const goalsFor=f=>f.score?f.score[f.own]:null;
  const goalsAgainst=f=>f.score?f.score[1-f.own]:null;
  const result=f=>f.score?`${goalsFor(f)}-${goalsAgainst(f)}`:'';
  const verdict=f=>{
    if(!f.score)return '';
    const diff=goalsFor(f)-goalsAgainst(f)||(f.pens ? f.pens[f.own]-f.pens[1-f.own] : 0);
    return diff>0?'W':diff<0?'L':'D';
  };
  const nextFixture=(s,L)=>L.ahead.find(f=>s.leagueSession&&(
    f.key===s.leagueSession.key&&f.key || f.kind==='friendly'&&s.leagueSession.friendly&&f.day===s.leagueSession.day
  ))||L.ahead[0];
  function crest(s,name,scope){
    const club=name===s.club?.name?s.club:s.formerClubs?.[name]?.club;
    return `<span class="match-crest" aria-hidden="true">${Crest.svg(name,{...(club?Crest.clubOptions(club):{}),scope})}</span>`;
  }
  const side=f=>f.own===1?'Home':'Away';

  function form(s,L){
    return L.played.filter(f=>f.kind==='league').slice(0,5).map(verdict);
  }

  function jobs(s,L){
    let board={};
    try{board=(s.boards?.[s.boardIndex||0])||{};}catch{board={};}
    const named=(Array.isArray(board.ids)?board.ids:[]).filter(Boolean);
    const roster=W.pool.filter(p=>s.roster.includes(p.id));
    let inside={};
    try{inside=Dyn.snapshot(s,roster).players||{};}catch{inside={};}
    const out=roster.filter(p=>inside[p.id]&&inside[p.id].injuredUntil>s.day);
    const fit=roster.filter(p=>!out.includes(p));
    const heavy=fit.filter(p=>inside[p.id]&&inside[p.id].fitness<80);
    const next=nextFixture(s,L);
    let numbers={};
    try{numbers=Kit.matchNumbers(s,W.pool,Y.season(s.day),'League',next?.day??s.day)||{};}catch{numbers={};}
    const missing=named.filter(id=>!numbers[id]);
    let banned=[];
    try{banned=next&&next.kind==='league'?FA.suspendedPlayers(s,s.club?.name,next.key)||[]:[];}catch{banned=[];}
    const lastPractice=(s.practices||[]).slice(-1)[0];
    const practiceDays=s.practices?.length||0;
    const rows=[
      {id:'selection',label:'Team selection',state:named.length?`${named.length} of 11 named`:'No starting XI named yet',needs:named.length!==11,go:'tactics'},
      {id:'shape',label:'Shape and orders',state:`${board.defenseFormation||s.tactic||'No shape'}${board.system?` · ${board.system}`:''}`,needs:false,go:'tactics'},
      {id:'condition',label:'Condition',state:`${fit.length} available${heavy.length?` · ${heavy.length} under 80%`:''}${out.length?` · ${out.length} out`:''}`,needs:fit.length<11,go:'medical'},
      {id:'numbers',label:'Squad numbers',state:named.length?(missing.length?`${missing.length} named player${missing.length===1?' has':'s have'} no number`:'Every named player is numbered'):'Name a starting XI first',needs:!!named.length&&!!missing.length,go:'kitOffice'},
      {id:'discipline',label:'Discipline',state:banned.length?`${banned.length} suspension${banned.length===1?'':'s'} for this fixture`:'No suspension for this fixture',needs:!!banned.length,go:'faOffice'},
      {id:'training',label:'Training',state:lastPractice?`Last session ${stamp(lastPractice.day??s.day)} · ${practiceDays} this season`:'No session recorded yet',needs:false,go:'training'}
    ];
    const open=rows.filter(r=>r.needs).length;
    return {rows,open,ready:rows.length-open,banned,missing,out};
  }

  function hero(s,L){
    const f=nextFixture(s,L);
    const friendly=()=>{try{return g.TLFieldwork?.friendlyView?.(s)||'';}catch{return '';}};
    if(!f){
      return `<article class="match-hero match-hero-empty"><span class="match-eyebrow">NEXT MATCH</span><h2>No fixture scheduled</h2><p>${s.club?'Your club has no upcoming fixture in the diary.':'You have no club, so there is no fixture to prepare.'}</p><div class="match-actions"><button class="match-main-action" type="button" data-life="go" data-v="${s.club?'league':'jobs'}">${s.club?'Open competitions':'Find a club'}</button></div></article>${friendly()}`;
    }
    const today=f.day===s.day, resume=s.leagueSession?.ticks>0 && s.leagueSession.day===f.day && (s.leagueSession.key===f.key || s.leagueSession.friendly&&f.kind==='friendly');
    let primary='data-life="go" data-v="tactics"', label='Prepare for match';
    if(today||resume){
      if(f.kind==='cup')primary=`data-cup-match="${esc(f.key)}"`;
      else primary=`data-life="${f.kind==='friendly'?'friendlyMatch':'leagueMatch'}" data-career-fixture`;
      label=resume?'Resume match':'Enter matchday';
    }
    const meetings=L.played.filter(p=>[p.team,p.host].includes(f.team)&&[p.team,p.host].includes(f.host));
    const last=meetings[0];
    const venue=f.own===1?(g.TLEstate?.venue?.(s,f.day)?.name||s.club?.stadium):null;
    const facts=`<dl class="match-facts"><div><dt>Last meeting</dt><dd>${last?`${stamp(last.day)} · ${side(last)} · ${result(last)}`:'No previous meeting'}</dd></div><div><dt>Head to head</dt><dd>${meetings.length?['W','D','L'].map(v=>meetings.filter(m=>verdict(m)===v).length+v).join(' · '):'No record yet'}</dd></div></dl>`;
    const club=(name,where)=>`<span class="match-team">${crest(s,name,'matchday-'+where)}<strong>${esc(name)}</strong><small>${where}</small></span>`;
    return `<article class="match-hero${today?' match-hero-today':''}">
      <header class="match-hero-top"><span class="match-eyebrow">NEXT MATCH · ${esc(f.comp)}</span><b class="match-count">${ago(s,f.day)}</b></header>
      <h2 class="match-faceoff">${club(f.host,'Home')}<em class="match-versus">v<span class="match-centre-circle" aria-hidden="true"></span></em>${club(f.team,'Away')}</h2>
      <p class="match-when"><time datetime="${W.iso(f.day)}">${long(f.day)}</time> <span>·</span> ${f.kickoff?esc(f.kickoff):'Kick-off TBC'} <span>·</span> ${side(f)}${venue?' · '+esc(venue):''}</p>
      <div class="match-actions"><button type="button" class="match-main-action" ${primary}>${label}</button><button type="button" data-match-tab="season">Fixtures &amp; Results</button></div>
    </article><section class="match-context" aria-label="Form and head to head">${formStrip(s,L)}${facts}</section>${f.kind!=='friendly'&&g.TLFASeason?.outsideLeague?.(s,s.profile?.nation)?friendly():''}`;
  }

  function prep(s,L){
    const j=jobs(s,L);
    const list=rows=>`<ul>${rows.map(r=>`<li><button type="button" class="match-job${r.needs?' match-job-open':''}" data-life="go" data-v="${r.go}"><b>${esc(r.label)}</b><span>${esc(r.state)}</span>${r.needs?'<small>Needs you</small>':''}</button></li>`).join('')}</ul>`;
    return `<aside class="match-prep" aria-label="Match preparation"><header><span class="match-eyebrow">BEFORE KICK-OFF</span><h2>Match preparation</h2><p>${j.open?`${j.open} need${j.open===1?'s':''} attention`:'No issues flagged'}</p></header>
      ${j.open?list(j.rows.filter(r=>r.needs)):'<p class="match-ready">No selection, availability or registration issues flagged by the checklist.</p>'}
      <details class="match-prep-other"><summary>${j.open?'Other checks':'View preparation checklist'} <span>${j.ready}</span></summary>${list(j.rows.filter(r=>!r.needs))}</details>
    </aside>`;
  }

  function formStrip(s,L){
    const chips=form(s,L);
    if(!chips.length)return '';
    return `<div class="match-inline-form"><small>Last five league matches</small><div class="match-chips">${chips.map(v=>`<span class="match-chip match-chip-${v.toLowerCase()}">${v}</span>`).join('')}</div><span>${chips.filter(v=>v==='W').length}W ${chips.filter(v=>v==='D').length}D ${chips.filter(v=>v==='L').length}L</span></div>`;
  }

  function nextView(s,L){
    if(s.legacy?.exit)return `<article class="match-hero match-hero-empty"><span class="match-eyebrow">MATCHES</span><h2>Your management duties have ended</h2><p>No fixture will be prepared from this desk again. The career record stays open.</p><div class="match-actions"><button type="button" class="match-main-action" data-life="go" data-v="legacy">Open health and legacy</button></div></article>`;
    return `<div class="match-next"><div class="match-feature">${hero(s,L)}</div>${s.club&&L.ahead.length?prep(s,L):''}</div>`;
  }

  function record(rows){
    const tally=v=>rows.filter(f=>verdict(f)===v).length;
    return `<section class="match-record" aria-label="Results record"><div><small>Played</small><b>${rows.length}</b></div><div><small>Won</small><b>${tally('W')}</b></div><div><small>Drawn</small><b>${tally('D')}</b></div><div><small>Lost</small><b>${tally('L')}</b></div><div><small>Goals</small><b>${rows.reduce((n,f)=>n+goalsFor(f),0)}–${rows.reduce((n,f)=>n+goalsAgainst(f),0)}</b></div></section>`;
  }

  function row(s,f){
    const opponent=f.own===1?f.team:f.host, v=verdict(f);
    return `<li class="match-row" data-match-kind="${esc(f.kind)}"><time datetime="${W.iso(f.day)}">${stamp(f.day)}</time><span class="match-row-team"><span><b>${esc(opponent)}</b><small>${esc(f.comp)} · ${side(f)}</small></span></span>${v?`<span class="match-score match-score-${v.toLowerCase()}"><span class="match-outcome" aria-label="${{W:'Win',D:'Draw',L:'Loss'}[v]}">${v}</span>${result(f)}${f.pens?`<small>pens ${f.pens[f.own]}-${f.pens[1-f.own]}</small>`:''}</span>`:`<span class="match-kickoff">${esc(f.kickoff||'TBC')}<small>${ago(s,f.day)}</small></span>`}</li>`;
  }

  function seasonView(s,L,filter){
    const comps=[...new Set([...L.ahead,...L.played].map(f=>f.comp))].sort((a,b)=>a.localeCompare(b));
    const selected=comps.includes(filter)?filter:'';
    const filtered=rows=>selected?rows.filter(f=>f.comp===selected):rows;
    const list=(rows,key,empty)=>rows.length?`<ul class="match-list" data-wire-stream="season" data-wire-key="matches:${key}:${esc(selected)}" data-wire-size="14" data-wire-size-phone="5" data-wire-noun="matches">${rows.map(f=>row(s,f)).join('')}</ul>`:`<p class="match-none">${empty}</p>`;
    const ahead=filtered(L.ahead), played=filtered(L.played);
    return `<div class="match-season-tools"><label>Competition <select data-match-filter aria-label="Competition"><option value="">All competitions</option>${comps.map(c=>`<option value="${esc(c)}" ${c===selected?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div>
      ${record(played)}
      <div class="match-season-grid">
        <section class="match-upcoming"><header><h2>Upcoming fixtures</h2><span>${ahead.length} scheduled</span></header>${list(ahead,'fixtures','No upcoming fixtures for this selection.')}</section>
        <section class="match-results"><header><h2>Results</h2><span>${played.length} played</span></header>${list(played,'results','No results for this selection yet.')}</section>
      </div>`;
  }

  function render(s,view,filter=''){
    const here=SECTIONS.some(([id])=>id===view)?view:'next';
    const L=ledger(s);
    const nav=`<nav class="match-nav" aria-label="Matches sections">${SECTIONS.map(([id,label])=>`<button type="button" data-match-tab="${id}" aria-pressed="${here===id}">${esc(label)}</button>`).join('')}</nav>`;
    return `<section class="matches-desk"><header class="match-heading"><div><span class="match-eyebrow">CLUB FOOTBALL</span><h1>Match Centre</h1></div>${s.club?`<span class="match-heading-club">${crest(s,s.club.name,'match-heading')}${esc(s.club.name)}</span>`:''}</header>${nav}<div class="match-body">${here==='season'?seasonView(s,L,filter):nextView(s,L)}</div></section>`;
  }

  const api={render,SECTIONS,ledger,jobs};
  g.TLMatchesDesk=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
