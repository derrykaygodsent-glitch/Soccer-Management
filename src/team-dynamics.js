/* Career-local dressing room. Read projections never advance a save. */
(function(g){'use strict';const D=g.TLData||require('./data'),M=g.TLPlayerMind||require('./player-intelligence');
const clip=(v,lo=0,hi=100)=>Math.min(hi,Math.max(lo,Math.round(v))),pair=(a,b)=>[a,b].sort().join('|');
function room(s){return s.dressing?.club===(s.club?.name||'Independent')?s.dressing:{club:s.club?.name||'Independent',people:{},ties:{},diary:[]};}
function note(r,day,text){r.diary.unshift({day,text});r.diary.length=Math.min(24,r.diary.length);}
function entry(s,p,newSigning=false){const adapt=M.personality(p).adaptability;return {day:s.day,fitness:100,sharp:72,mood:65,settled:newSigning?clip(33+adapt*2-(p.nation!==(g.TLMeridian?.countries.find(c=>c.places.some(t=>t.club?.name===s.club?.name))?.name||s.profile?.nation)?10:0)):85,injuredUntil:0,missed:0,reason:newSigning?'Finding a place in the group.':'Ready for selection.'};}
function state(s,p,r=room(s)){const v=r.people[p.id]||entry(s,p),days=Math.max(0,s.day-v.day),h=M.personality(p),knock=v.injuredUntil>s.day;return {...v,day:s.day,fitness:clip(v.fitness+days*(5+(p.attrs?.stamina||10)/4),30,knock?78:100),sharp:clip(v.sharp-days*.8,32,100),settled:clip(v.settled+days*(1+h.adaptability*.17)),mood:clip(v.mood+Math.sign(65-v.mood)*Math.min(days,Math.abs(65-v.mood))),knock};}
function sync(old,s,pool){if(!old.roster?.length&&!s.roster?.length)return;const r=s.dressing=room(s);if(!r.workload&&old.dressing?.workload&&old.dressing.club!==r.club)r.workload=JSON.parse(JSON.stringify(old.dressing.workload));const ids=new Set(s.roster),known=new Set(old.club?.name===s.club?.name?old.roster:[]);for(const id of Object.keys(r.people))if(!ids.has(id))delete r.people[id];for(const k of Object.keys(r.ties))if(k.split('|').some(id=>!ids.has(id)))delete r.ties[k];for(const id of ids)if(!r.people[id]){const p=pool.find(v=>v.id===id);if(!p)continue;const fresh=!known.has(id)&&old.club?.name===s.club?.name;r.people[id]=entry(s,p,fresh);if(fresh){const previous=s.moves?.filter(m=>m.id===id).at(-1)?.from,contact=pool.find(q=>q.id!==id&&ids.has(q.id)&&(q.nation===p.nation||previous&&s.moves?.some(m=>m.id===q.id&&m.from===previous)));if(contact){bond(r,id,contact.id,2);r.people[id].settled=clip(r.people[id].settled+9);r.people[id].reason=contact.name+' welcomed a familiar face.';}note(r,s.day,p.name+' has joined. '+r.people[id].reason);}}}
function bond(r,a,b,n){if(a&&b&&a!==b){const k=pair(a,b);r.ties[k]=clip((r.ties[k]||0)+n,-8,8);}}
// Season workload survives selection changes and spells away from the club.
function workload(r,p){return (r.workload||={})[p.id]||=( {minutes:0,appearances:0,sessions:0,coached:0,ground:0,injuryDays:0} );}
/* Strain at home is taken off what a session gives, not off a die: the same training adds less
   when the house is heavy, and the sharpness figure on the development screen is where it shows. */
function homeStrain(s){try{return (g.TLHousehold||require('./household')).strain(s);}catch(err){return {level:0,sharpness:0,composure:0};}}
function trainingEffect(s){const strain=homeStrain(s).sharpness||0,coaches=(s.staff||[]).filter(x=>['Assistant coach','Head coach','Tactical coach','Goalkeeping coach','Fitness coach','Youth development coach','Academy manager'].includes(x)),bonus=Math.min(4,Math.floor(coaches.length/2));return {coaches,sharpness:Math.max(2,6+bonus-strain),fitness:3};}
function train(s,players){const r=s.dressing=room(s),effect=trainingEffect(s),coaches=effect.coaches;for(const p of players){const v=state(s,p,r);if(v.knock)continue;const log=workload(r,p),site=s.club?.governance;log.sessions++;if(coaches.length)log.coached=(log.coached||0)+coaches.length;if(site?.estate?.capacity||site?.lease?.until>s.day||site?.ground?.until>s.day)log.ground++;v.sharp=clip(v.sharp+effect.sharpness);v.fitness=clip(v.fitness-effect.fitness);r.people[p.id]=v;}const ready=players.filter(p=>!state(s,p,r).knock);if(ready.length>1){const i=D.seedFor(s.id+':'+s.day)%ready.length;bond(r,ready[i].id,ready[(i+1)%ready.length].id,1);}}
function finish(s,t,practice=false,result=0){if(!t)return room(s);const r=JSON.parse(JSON.stringify(room(s))),roster=new Set(s.roster),members=t.players.filter(p=>roster.has(p.id)),played=members.filter(p=>p.appeared||p.onPitch),captain=t.tactics?.captains?.find(id=>played.some(p=>p.id===id));for(const p of members){const v=state(s,p,r),on=played.includes(p);if(on){const minutes=Math.min(100,Math.max(1,p.careerSeconds/60||0));const log=workload(r,p);if(!practice){if(Number.isFinite(p.rating))v.matchRatings=[...(v.matchRatings||[]),Math.round(p.rating*10)/10].slice(-6);log.minutes+=Math.round(minutes);log.appearances++;}if(p.injury>0)log.injuryDays+=Math.max(0,s.day+p.injury-Math.max(s.day,v.injuredUntil));v.fitness=clip(Math.min(v.fitness,100*p.cond)-minutes*.08,30,100);v.sharp=clip(v.sharp+Math.max(1,minutes*.16));v.mood=clip(v.mood+(practice?1:result>0?6:result<0?(captain?0:-2):3));v.settled=clip(v.settled+2);v.missed=0;v.reason=practice?'Involved at the practice ground.':'Trusted with match minutes.';if(p.injury){v.injuredUntil=Math.max(v.injuredUntil,s.day+p.injury);v.reason='Carrying a knock; rest is advised.';note(r,s.day,p.name+' needs recovery time.');}}else if(!practice&&!v.knock){v.missed++;if(v.missed>=2){v.mood=clip(v.mood-5);v.reason='Unhappy about repeated omissions.';const rival=played.find(q=>q.pos===p.pos);if(rival){bond(r,p.id,rival.id,-2);if(v.missed===2)note(r,s.day,p.name+' is frustrated that '+rival.name+' keeps getting the minutes.');}}}r.people[p.id]=v;}
 for(let i=1;i<played.length;i++)bond(r,played[i-1].id,played[i].id,1);if(captain&&played.length>1){const newcomer=played.filter(p=>p.id!==captain).sort((a,b)=>r.people[a.id].settled-r.people[b.id].settled)[0];bond(r,captain,newcomer.id,1);}return r;}
// Compare natural-position skill averages, not raw role sums (roles have different weights).
function squadStars(players){const unit=new Proxy({}, {get:()=>1}),scores=players.map(p=>{const weight=D.ROLE_WEIGHTS[p.pos];return weight?Math.round(100*weight(p.attrs)/weight(unit)):0;});return Object.fromEntries(players.map((p,i)=>{const below=scores.filter(x=>x<scores[i]).length,equal=scores.filter(x=>x===scores[i]).length;return [p.id,players.length<2?3:1+Math.round(4*(below+(equal-1)/2)/(players.length-1))];}));}
function formTrend(history=[]){const size=Math.min(3,Math.floor(history.length/2)),avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;if(!size)return 'pending';const delta=Math.round(100*(avg(history.slice(-size))-avg(history.slice(-2*size,-size))));return delta>=20?'up':delta<=-20?'down':'steady';}
function snapshot(s,players){const r=room(s);return {players:Object.fromEntries(players.map(p=>[p.id,state(s,p,r)])),ties:{...r.ties}};}
function intervene(s,players,value){if(s.practice||s.leagueSession)throw Error('Finish the match first.');const [kind,id,other]=value.split('|'),p=players.find(v=>v.id===id),q=players.find(v=>v.id===other);if(!p||!q||p===q||!['welcome','mediate'].includes(kind))throw Error('Choose two current squad members.');const r=s.dressing=room(s),v=state(s,p,r);if(s.day<(v.talkDay??-9)+7)throw Error('Give the conversation a week to take effect.');if(kind==='mediate'&&(r.ties[pair(id,other)]||0)>=0)throw Error('There is no dispute between those players.');v.talkDay=s.day;v.settled=clip(v.settled+(kind==='welcome'?13:3));v.mood=clip(v.mood+5);v.reason=kind==='welcome'?q.name+' is helping with the move.':'Spoke with '+q.name+' about the disagreement.';r.people[id]=v;bond(r,id,other,kind==='welcome'?2:3);note(r,s.day,p.name+': '+v.reason);}
function meter(value,label,tone){const pct=Math.max(0,Math.min(100,Math.round(value)));return `<span class="dyn-meter dyn-meter-${tone||'good'}" role="img" aria-label="${label}: ${pct}%"><i style="width:${pct}%"></i></span>`;}
function medicalStatus(v){if(v.knock)return ['Out injured','bad'];if(v.fitness<55)return ['Low condition','bad'];if(v.fitness<70)return ['Manage load','warn'];return ['Available','good'];}
function render(s,players,medical=false,view={}){
  const e=g.TLClubUI.esc,U=g.TLClubUI,snap=snapshot(s,players);
  const knocks=players.filter(p=>snap.players[p.id].knock);
  const kpi=(label,value,note)=>`<div><small>${e(label)}</small><b>${e(value)}</b><em>${e(note)}</em></div>`;
  if(!medical)return dressingDesk(s,players,snap,view);
  const coverArt=U.art('training');
  if(!players.length)return `<section class="dyn-room"><header class="org-cover">${coverArt}<div><small>FIRST TEAM</small><h2>Medical centre</h2><p>No players under your care yet.</p></div></header><article class="org-agenda"><h3>Nothing to report</h3><p>Recruit players and the dressing room, relationships and medical picture appear here.</p></article>${g.TLStaffOffice?.reportPanel?.(s,'medical')||''}</section>`;
  const header=`<header class="org-cover">${coverArt}<div><small>FIRST TEAM · ${e(players.length)} PLAYERS</small><h2>Medical centre</h2><p>${knocks.length} in recovery · ${players.length-knocks.length} available for selection</p></div></header>`;
    const treatment=knocks.map(p=>{const v=snap.players[p.id],days=Math.max(0,v.injuredUntil-s.day);return `<article class="dyn-player"><header><div><b>${e(p.name)}</b><small>${e(p.pos)} · ${e(p.nation||'')}</small></div><span class="dv-tag bad">Out injured</span></header><p>${e(v.reason||'Carrying a knock.')}</p><p class="dyn-meta"><span>Expected return from <b>${g.TLManagerLife.date(v.injuredUntil)}</b></span><span>Estimated days remaining <b>${days}</b></span><span>Condition <b>${v.fitness}%</b></span></p></article>`;}).join('');
    const ready=players.filter(p=>!snap.players[p.id].knock).sort((a,b)=>snap.players[a.id].fitness-snap.players[b.id].fitness);
    return `<section class="dyn-room">${header}
      <div class="cp-kpis">${[kpi('In recovery',treatmentsLabel(knocks.length),'Not available'),kpi('Not injured',`${ready.length}`,'No active injury; condition still matters'),kpi('Lowest condition',ready[0]?`${ready[0].name.split(' ').at(-1)} ${snap.players[ready[0].id].fitness}%`:'·','Monitor the load'),kpi('Medical staff',staffLine(s),'Off the pitch')].join('')}</div>
      <article class="org-agenda"><h3>Treatment room</h3>${treatment||'<p class="cp-muted">No player is currently in recovery.</p>'}</article>
      <article class="org-agenda"><h3>Availability and load</h3><p class="cp-muted">An injury-free player may still be low on condition. Low condition can reduce match performance; consider recovery or limiting minutes rather than treating “available” as fully fit. Showing ${players.length} of ${players.length} players.</p><div class="dyn-table">${players.slice().sort((a,b)=>Number(snap.players[b.id].knock)-Number(snap.players[a.id].knock)||snap.players[a.id].fitness-snap.players[b.id].fitness).map(p=>{const v=snap.players[p.id],[label,tone]=medicalStatus(v);return `<div class="dyn-fitrow"><b>${e(p.name)}</b><span>${e(p.pos)}</span>${meter(v.fitness,`${p.name} condition`,'good')}<em>${v.fitness}%</em><i class="dv-tag ${tone}">${label}</i></div>`;}).join('')}</div></article>
      <article class="org-agenda"><h3>Medical team</h3><p>${e(staffLine(s))}</p><p class="cp-muted">Physio and sports-science assignments are reviewed weekly. Their named player updates and performance rating appear below; injury status remains visible in the treatment list above.</p><div class="cp-actions"><button data-life="go" data-v="staff">Staff</button><button data-life="go" data-v="training">Training load</button></div></article>
      ${g.TLStaffOffice?.reportPanel?.(s,'medical')||''}
    </section>`;
}
function dressingDesk(s,players,snap,view){
  const U=g.TLClubUI,e=U.esc,date=d=>g.TLManagerLife.date(d);
  const r=room(s), by=new Map(players.map(p=>[p.id,p])), values=p=>snap.players[p.id];
  const ranked=[...players].sort((a,b)=>(values(b).mood+values(b).settled)-(values(a).mood+values(a).settled));
  const cohesion=players.length?Math.round(players.reduce((n,p)=>n+(values(p).mood+values(p).settled)/2,0)/players.length):null;
  const unhappy=players.filter(p=>values(p).mood<55).sort((a,b)=>values(a).mood-values(b).mood);
  const settling=players.filter(p=>values(p).settled<55).sort((a,b)=>values(a).settled-values(b).settled);
  const ties=Object.entries(r.ties).map(([key,bond])=>({pair:key.split('|').map(id=>by.get(id)),bond})).filter(t=>t.pair.length===2&&t.pair.every(Boolean));
  const disputes=ties.filter(t=>t.bond<0).sort((a,b)=>a.bond-b.bond);
  const positive=ties.filter(t=>t.bond>0).sort((a,b)=>b.bond-a.bond);
  const recorded=[...disputes,...positive];
  const connected=new Set(recorded.flatMap(t=>t.pair.map(p=>p.id)));
  const connectionCount=new Map();
  for(const {pair:teammates} of positive)for(const p of teammates)connectionCount.set(p.id,(connectionCount.get(p.id)||0)+1);
  const connectors=players.filter(p=>connectionCount.has(p.id)).sort((a,b)=>connectionCount.get(b.id)-connectionCount.get(a.id)||a.name.localeCompare(b.name)).slice(0,3);
  const captaincy=['Captain','Vice-captain','Third in line'].map((role,i)=>({role,player:by.get(s.armband?.[i])}));
  const captainRole=new Map(captaincy.filter(x=>x.player).map(x=>[x.player.id,x.role]));
  const tabs=[['overview','Overview'],['hierarchy','Hierarchy'],['relationships','Relationships'],['concerns','Player concerns']];
  const active=tabs.some(([id])=>id===view.tab)?view.tab:'overview';
  const selected=by.get(view.player);
  const moodAverage=players.length?Math.round(players.reduce((n,p)=>n+values(p).mood,0)/players.length):null;
  const header=`<header class="org-cover dyn-dressing-cover"><div><small>${players.length?`FIRST TEAM · ${players.length} PLAYERS`:'FIRST TEAM'}</small><h2>Dressing room</h2><p>${players.length?`Cohesion ${cohesion}% · Average mood ${moodAverage}%`:'No players under your care yet.'}</p></div>${U.art('squadDynamics')}</header>`;
  if(!players.length)return `<section class="squad-dynamics">${header}<div class="sd-work"><p class="sd-muted">Recruit players to see how the squad is getting along.</p></div></section>`;
  const match=!!(s.practice||s.leagueSession);
  const availableOn=p=>(values(p).talkDay??-9)+7;
  function talk(kind,p,q,label){
    const due=availableOn(p), wait=s.day<due;
    return `<div class="sd-action"><button type="button" data-life="roomTalk" data-v="${e([kind,p.id,q.id].join('|'))}" ${match||wait?'disabled':''}>${e(label)}</button>${match?'<small>Available after the match.</small>':wait?`<small>Conversation follow-up available ${e(date(due))}.</small>`:''}</div>`;
  }
  function mediation(a,b){
    // The existing cooldown is per player; don't route around it by swapping who starts the same conversation.
    const due=Math.max(availableOn(a),availableOn(b));
    if(match||due>s.day)return `<div class="sd-action"><button type="button" disabled>Mediate</button><small>${match?'Available after the match.':`Conversation follow-up available ${e(date(due))}.`}</small></div>`;
    return talk('mediate',a,b,'Mediate');
  }
  function helper(p){return ranked.filter(q=>q!==p&&(r.ties[pair(p.id,q.id)]||0)>=0).sort((a,b)=>values(b).settled-values(a).settled)[0];}
  function support(p){const q=helper(p);return q?talk('welcome',p,q,'Ask '+q.name.split(' ').at(-1)+' to help'):'<small class="sd-muted">No suitable teammate available.</small>';}
  const viewLinks=(p,label='View relationships')=>`<button type="button" class="sd-quiet" data-dynamics-player="${e(p.id)}">${e(label)}</button>`;
  const roleMark=p=>captainRole.has(p.id)?` <small class="sd-role-mark">${captainRole.get(p.id)}</small>`:'';
  const labelPlayer=p=>`<b>${e(p.name)}</b>${roleMark(p)}`;
  const row=(tag,title,copy,action='')=>`<li class="sd-issue"><span class="sd-topic">${tag}</span><div>${title}${copy?`<p>${copy}</p>`:''}</div>${action}</li>`;
  const noteFor=p=>{
    const reason=values(p).reason;
    return reason&&reason!=='Ready for selection.'?`Latest note: ${e(reason)}`:'No specific concern recorded.';
  };
  const issueRows=[
    ...disputes.map(({pair:[a,b]})=>row('Friction',`${labelPlayer(a)} <span class="sd-join">and</span> ${labelPlayer(b)}`,'',mediation(a,b))),
    ...unhappy.map(p=>row('Unhappy',labelPlayer(p),`Mood ${values(p).mood}% · ${noteFor(p)}`,viewLinks(p))),
    ...settling.map(p=>row('Still settling in',labelPlayer(p),`Settled ${values(p).settled}% · A teammate can help them settle.`,support(p))),
  ];
  const diary=r.diary||[];
  function overview(){return `<section class="sd-attention" aria-labelledby="sd-attention-title">
    <header><small>Across the benches</small><h3 id="sd-attention-title">Conversations</h3></header>
    ${issueRows.length?`<ul class="sd-queue">${issueRows.slice(0,6).join('')}</ul>${issueRows.length>6?'<p class="sd-more"><button type="button" data-dynamics-tab="concerns">Review player concerns</button> <button type="button" data-dynamics-tab="relationships">Review relationships</button></p>':''}`:'<p class="sd-calm">No morale or relationship concerns right now.</p>'}
    ${diary[0]?`<p class="sd-last-note"><small>Latest in the room · ${e(date(diary[0].day))}</small>${e(diary[0].text)}</p>`:''}
    <div class="sd-details"><details class="sd-room-notes"><summary>Room diary</summary>${diary.length?`<ul class="sd-diary">${diary.slice(0,6).map(v=>`<li><small>${e(date(v.day))}</small><p>${e(v.text)}</p></li>`).join('')}</ul>`:'<p class="sd-muted">No conversations recorded yet.</p>'}</details></div>
    </section>`;}
  function hierarchy(){
    const others=players.filter(p=>!captainRole.has(p.id));
    return `<section class="sd-attention"><header><small>Leadership</small><h3>Captaincy order</h3><p class="sd-muted">The armband goes to the first assigned player available in the line-up.</p></header>
    <div class="sd-formation" role="group" aria-label="Squad leadership hierarchy">
      <ol class="sd-captains" aria-label="Armband order">${captaincy.map(({role,player},i)=>`<li data-rank="${i+1}"${player?'':' data-vacant'}><span class="sd-captain-index" aria-hidden="true">${i===0?'C':i+1}</span><div><small>${role}</small><b>${player?e(player.name):'Not assigned'}</b>${player?`<p>${e(player.pos)} · Mood ${values(player).mood}%</p>`:''}</div>${player?viewLinks(player):''}</li>`).join('')}</ol>
      <details class="sd-squad-tier"><summary>Other squad members <span>${others.length}</span></summary>${others.length?`<ul>${others.map(p=>`<li><button type="button" data-dynamics-player="${e(p.id)}">${e(p.name)} <small>${e(p.pos)}</small></button></li>`).join('')}</ul>`:'<p class="sd-muted">All current players are in the captaincy order.</p>'}</details>
    </div>
    <button type="button" data-life="go" data-v="tactics">Manage captaincy in Tactics</button>
    <div class="sd-connectors"><h3>Well-connected teammates</h3><p class="sd-muted">Based on recorded positive relationships, separate from captaincy.</p>${connectors.length?`<ul class="sd-queue">${connectors.map(p=>{const count=connectionCount.get(p.id);return row('Positive links',labelPlayer(p),`${count} ${count===1?'teammate':'teammates'}`,viewLinks(p));}).join('')}</ul>`:'<p class="sd-muted">No positive relationships recorded yet.</p>'}</div>
    </section>`;}
  function relationships(){
    const visible=selected?recorded.filter(t=>t.pair.includes(selected)):recorded;
    const withoutLinks=players.filter(p=>!connected.has(p.id));
    return `<section class="sd-attention"><header><small>Connections</small><h3>Recorded relationships</h3><p class="sd-muted">Only relationships the game has recorded are shown here.</p></header>
      <label class="sd-filter">Show relationships for <select data-dynamics-filter><option value="">Whole squad</option>${[...players].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${e(p.id)}" ${p===selected?'selected':''}>${e(p.name)}</option>`).join('')}</select></label>
      ${visible.length?`<ul class="sd-queue">${visible.map(({pair:[a,b],bond})=>row(bond<0?'Friction':bond>=3?'Friends':'Building trust',`${labelPlayer(a)} <span class="sd-join">and</span> ${labelPlayer(b)}`,'',bond<0?mediation(a,b):'')).join('')}</ul>`:`<p class="sd-calm">${selected?`No current relationships recorded for ${e(selected.name)}.`:'No friendships, friction or developing relationships recorded yet.'}</p>`}
      ${!selected&&withoutLinks.length?`<div class="sd-details"><details class="sd-unlinked"><summary>No recorded links <small>${withoutLinks.length} players</small></summary><ul class="sd-link-list">${withoutLinks.map(p=>`<li>${labelPlayer(p)}</li>`).join('')}</ul><p class="sd-muted">This doesn’t necessarily mean those players are isolated.</p></details></div>`:''}
    </section>`;
  }
  function concerns(){
    const order=[...players].sort((a,b)=>Math.min(values(a).mood,values(a).settled)-Math.min(values(b).mood,values(b).settled));
    return `<section class="sd-attention"><header><small>First team</small><h3>Player mood and settling</h3><p class="sd-muted">${unhappy.length} unhappy · ${settling.length} still settling in. A player can be in both groups.</p></header>
      <ul class="sd-concerns">${order.map(p=>{
        const v=values(p), flagged=v.mood<55||v.settled<55;
        const flags=[v.mood<55?'Unhappy':'',v.settled<55?'Still settling in':''].filter(Boolean);
        return `<li><div>${labelPlayer(p)}<small>${e(p.pos)}${flags.length?' · '+flags.join(' · '):''}</small>${flagged?`<p>${noteFor(p)}</p>`:''}</div><span><small>Mood</small> ${v.mood}%</span><span><small>Settled</small> ${v.settled}%</span><div class="sd-concern-actions">${v.settled<80?support(p):''}${viewLinks(p)}</div></li>`;
      }).join('')}</ul></section>`;
  }
  return `<section class="squad-dynamics">
    <div class="sd-room-scene">${header}<nav class="sd-view-nav" aria-label="Squad Dynamics views">${tabs.map(([id,label])=>`<button type="button" data-dynamics-tab="${id}" aria-pressed="${active===id}">${label}</button>`).join('')}</nav></div>
    <div class="sd-work">${active==='hierarchy'?hierarchy():active==='relationships'?relationships():active==='concerns'?concerns():overview()}</div>
  </section>`;
}
function treatmentsLabel(n){return n?`${n}`:'0';}
function staffLine(s){const staff=(s.staff||[]).filter(x=>['Physio','Sports scientist'].includes(x));return staff.length?staff.join(', '):'No physio or sports scientist appointed.';}
const api={squadStars,formTrend,room,state,sync,train,trainingEffect,finish,snapshot,intervene,render};g.TLDynamics=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
