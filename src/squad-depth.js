/* First-team recruitment gaps. The active shape supplies demand, not selection. */
(function(g){
  'use strict';
  const D=g.TLData||require('./data'), Z=g.TLZones||require('./tactical-zones');
  const Dynamics=g.TLDynamics||require('./team-dynamics');
  const ROLES={GK:'Goalkeepers',DC:'Centre-backs',FB:'Full-backs',WB:'Wing-backs',DM:'Defensive midfielders',CM:'Central midfielders',AM:'Attacking midfielders',W:'Wide players',ST:'Strikers'};
  const rank={gap:0,emergency:1,thin:2,covered:3};
  const pct=v=>Math.max(0,Math.min(1,v));

  function shape(s){
    const board=s.boards?.[s.boardIndex||0]||{};
    const preset=[board.defenseFormation,s.tactic,'4-4-2'].find(f=>Object.hasOwn(D.FORMATIONS,f));
    const points=board.phaseCoordinates?.defense, moves=board.moves;
    const slots=[{role:'GK',x:.035,y:.5},...D.FORMATIONS[preset]].map((v,i)=>{
      const point=points?.[i]||moves?.[i];
      if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return v;
      const x=pct(point.x),y=pct(point.y);
      return {x,y,role:Z.families[Z.zone(x,y,i===0)]||v.role};
    });
    return {name:board.defenseFormation==='Custom'&&(points?.length||moves?.length)?'Custom':preset,slots};
  }

  function analyse(s,roster){
    const formation=shape(s), people=Dynamics.snapshot(s,roster).players;
    const available=Object.values(Object.fromEntries(roster.map(p=>[p.id,p]))).filter(p=>!people[p.id]?.knock);
    const pools=new Map();
    for(const slot of formation.slots){
      if(!pools.has(slot.role))pools.set(slot.role,{role:slot.role,need:0,natural:[],emergency:[],out:[]});
      pools.get(slot.role).need++;
    }
    const groups=[...pools.values()];
    const ability=(p,r)=>D.ROLE_WEIGHTS[r](p.attrs||{})||0;
    const sortBy=(score)=>(a,b)=>score(b)-score(a)||a.name.localeCompare(b.name)||String(a.id).localeCompare(String(b.id));
    const assigned=new Set();
    for(const group of groups){
      group.natural=available.filter(p=>p.pos===group.role).sort(sortBy(p=>ability(p,group.role)));
      group.out=roster.filter(p=>p.pos===group.role&&people[p.id]?.knock);
      group.first=group.natural.slice(0,group.need);
      group.first.forEach(p=>assigned.add(p.id));
    }
    const compatible=(p,r)=>r!=='GK'&&p.pos!=='GK'&&p.pos!==r&&D.roleFit(p.pos,r)>=.72;
    const options=group=>available.filter(p=>!assigned.has(p.id)&&compatible(p,group.role))
      .sort(sortBy(p=>ability(p,group.role)*D.roleFit(p.pos,group.role)));
    // Fill as many open places as possible without suggesting one player for two jobs.
    const gaps=groups.flatMap(group=>Array.from({length:group.need-group.first.length},()=>({group,choices:options(group)})));
    const matched=new Map();
    function fill(gap,seen){
      for(const p of gap.choices){
        if(seen.has(p.id))continue;
        seen.add(p.id);
        const prior=matched.get(p.id);
        if(!prior||fill(prior,seen)){matched.set(p.id,gap);gap.player=p;return true;}
      }
      return false;
    }
    gaps.sort((a,b)=>a.choices.length-b.choices.length).forEach(gap=>fill(gap,new Set()));
    for(const gap of gaps)if(gap.player)gap.group.emergency.push(gap.player);
    for(const group of groups){
      group.backups=group.natural.slice(group.need).filter(p=>!matched.has(p.id));
      group.open=group.need-group.first.length-group.emergency.length;
      group.status=group.open?'gap':group.emergency.length?'emergency':group.backups.length?'covered':'thin';
    }
    groups.sort((a,b)=>rank[a.status]-rank[b.status]||b.open-a.open||Object.keys(ROLES).indexOf(a.role)-Object.keys(ROLES).indexOf(b.role));
    return {formation,groups,people};
  }

  function render(s,roster){
    if(!roster.length)return '';
    const groups=analyse(s,roster).groups.filter(r=>r.status!=='covered');
    if(!groups.length)return '';
    return `<section class="sqd-gaps" aria-labelledby="sqd-gaps-title"><header><h3 id="sqd-gaps-title">Squad gaps</h3><button type="button" class="sqd-btn" data-life="go" data-v="scouting">Find players</button></header><ul>${groups.map(r=>{
      const spots=r.open?`${r.need} needed, ${r.first.length+r.emergency.length} available`:r.status==='emergency'?`${r.emergency.length} ${r.emergency.length===1?'place relies':'places rely'} on emergency cover`:`No ${r.role==='GK'?'backup goalkeeper':'natural backup'}`;
      return `<li data-gap="${r.status}"><b>${ROLES[r.role]}</b><span>${spots}</span></li>`;
    }).join('')}</ul></section>`;
  }
  const api={analyse,render};
  g.TLSquadDepth=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
