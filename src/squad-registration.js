/* The FA admits clubs. This office files individual player IDs and shirt numbers. */
(function(g){'use strict';const Y=g.TLTurnover||require('./season-turnover'),F=g.TLFASeason||require('./fa-season'),D=g.TLData||require('./data'),Room=g.TLDynamics||require('./team-dynamics'),Mind=g.TLPlayerMind||require('./player-intelligence');
const league='League',key=(club,y,title)=>JSON.stringify([club,y,title]);
function history(s,club,y,title){return s?.kitRegister?.[key(club,y,title)]||[];}
function at(s,club,y,title,day){return history(s,club,y,title).findLast(r=>r.day<=day);}
function nation(s){return s.club?.owner?s.profile.nation:Object.keys(F.profiles).find(n=>F.clubs(s,n,Y.season(s.day)).includes(s.club?.name))||s.profile.nation;}
function contests(s,pool){if(!s.club)return [];const y=Y.season(s.day),n=nation(s),dates=F.dates(s,n,y);const cups=(g.TLCups||require('./cup-circuit')).circuit(s,pool).filter(c=>!c.national&&c.entries.includes(s.club.name));return [{title:league,first:dates[0],reopen:dates[4]+2,close:dates[5]-1,cap:25},...cups.map(c=>({title:c.title,first:c.start,open:Math.min(c.start,dates[0])-63,cap:23}))];}
function wanted(p){return ({GK:1,DC:5,FB:2,WB:3,DM:6,CM:8,AM:10,W:7,ST:9})[p.pos]||p.num||11;}
function eligible(s,club,y,title,id){if(title===league)return true;return !Object.entries(s.kitRegister||{}).some(([k,rs])=>{const [other,season,cup]=JSON.parse(k);return other!==club&&season===y&&title===cup&&rs.some(r=>Object.hasOwn(r.numbers,id));});}
function draft(s,pool,c){const club=s.club.name,y=Y.season(s.day),prev=history(s,club,y,c.title).at(-1),last=prev||history(s,club,y-1,c.title).at(-1),ps=pool.filter(p=>s.roster.includes(p.id)&&eligible(s,club,y,c.title,p.id));const numbers={},used=new Set();if(last)for(const p of ps){const n=last.numbers[p.id];if(n&&!used.has(n)&&used.size<c.cap){numbers[p.id]=n;used.add(n);}}if(prev)return numbers;
 const order=[...ps].sort((a,b)=>Number(b.pos==='GK')-Number(a.pos==='GK')||(b.value||0)-(a.value||0));for(const p of order){if(used.size>=c.cap)break;if(numbers[p.id])continue;let n=Number(p.num);if(!n||n>99||used.has(n)){n=1;while(used.has(n))n++;}numbers[p.id]=n;used.add(n);}return numbers;}
// Editor-only snapshots: incomplete lists must never affect eligibility or automatic filing.
function editList(s,pool,c){const saved=s.kitDrafts?.[key(s.club.name,Y.season(s.day),c.title)];if(!saved||!windowOpen(s,c))return draft(s,pool,c);return Object.fromEntries(Object.entries(saved).filter(([id])=>s.roster.includes(id)&&eligible(s,s.club.name,Y.season(s.day),c.title,id)));}
function remember(s,pool,{title,numbers}){const c=contests(s,pool).find(c=>c.title===title);if(!c||!windowOpen(s,c))throw Error('Registration is closed.');(s.kitDrafts||={})[key(s.club.name,Y.season(s.day),title)]={...numbers};}
function playerHistory(s,id){const rows=Object.values(s.kitRegister||{}).flat().filter(r=>r.numbers[id]).sort((a,b)=>b.day-a.day);if(!rows.length)return '';const e=g.TLClubUI.esc;return `<details open class="org-agenda"><summary>Competition &amp; shirt history</summary>${rows.map(r=>`<p>${g.TLManagerLife.date(r.day)} · ${e(r.club)} · ${e(r.title)} · #${r.numbers[id]}</p>`).join('')}</details>`;}
function current(s){return Object.values(s.kitRegister||{}).map(rs=>rs.at(-1)).filter(r=>r.year===Y.season(s.day)&&r.club===s.club?.name);}
function poolAt(s,pool,rec,day){if(!rec)return pool;return pool.filter(p=>{if(!rec.numbers[p.id])return false;const move=s.moves?.findLast(m=>m.id===p.id&&m.day>=rec.day&&m.day<=day);return (!move||move.to===rec.club)&&(day!==s.day||rec.club!==s.club?.name||s.roster.includes(p.id));});}
function matchNumbers(s,pool,y,title,day){if(!s.club)return null;const rec=at(s,s.club.name,y,title,day);return rec?Object.fromEntries(poolAt(s,pool,rec,day).map(p=>[p.id,rec.numbers[p.id]])):draft(s,pool,{title,cap:title===league?25:23});}
function windowOpen(s,c){const open=c.open??c.first-63;return s.day>=open&&s.day<c.first||c.title===league&&s.day>=c.reopen&&s.day<=c.close;}
function enough(ps,nums){return ps.some(p=>nums[p.id]&&p.pos==='GK')&&ps.filter(p=>nums[p.id]&&p.pos!=='GK').length>=10;}
// Public coverage is earned by the filed decision, never by draft edits or mood scores.
function coverFiling(s,players,record,previous,room){
 const {club,title,numbers,year}=record, captain=s.armband?.[0], old=previous?.numbers||{};
 const workload=s.dressing?.workload||{}, archive=s.seasonBook?.findLast(x=>x.year===year-1)?.development||{};
 const regular=p=>[workload[p.id],old[p.id]&&archive[p.id]].some(w=>w&&w.appearances>=8&&w.minutes>=540);
 const earlier=Object.values(s.kitRegister||{}).flat().filter(r=>r!==record&&r.club===club);
 const iconic=new Set([7,9,10]);
 const byNumber=new Map(players.filter(p=>numbers[p.id]).map(p=>[numbers[p.id],p]));
 const items=[];
 for(const p of players){
   const before=old[p.id], now=numbers[p.id], isCaptain=p.id===captain, isRegular=regular(p);
   const injury=Room.state(s,p,room).knock;
   if(!now&&!injury&&(isCaptain&&(!previous||before)||before&&isRegular)){
     items.push({p,kind:'omission',score:isCaptain?100:82,press:true,title:`${p.name} left off ${club}’s ${title} list`,text:`${club} filed their ${title} squad without ${isCaptain?'club captain ':''}${p.name}, who remains at the club. The omission is from the competition list, not just a match-day line-up.`});
   }else if(now&&before&&now!==before&&iconic.has(before)&&(isCaptain||isRegular)&&byNumber.has(before)){
     const replacement=byNumber.get(before);
     items.push({p,kind:'shirt',score:64,title:`${replacement.name} takes ${club}’s No. ${before}`,text:`The filed ${title} list gives ${replacement.name} the No. ${before} previously worn by ${p.name}, who stays on the list in No. ${now}.`});
   }else if(now&&p.age<=21&&!earlier.some(r=>r.numbers[p.id])){
     items.push({p,kind:'first-list',score:44,title:`${p.name} makes a first filed squad for ${club}`,text:`${club} included the ${p.age}-year-old in their ${title} list. It is their first senior squad filing on record at the club, not a guarantee of a debut.`});
   }
 }
 const item=items.filter(x=>!(s.kitWire||[]).some(w=>w.club===club&&w.playerId===x.p.id&&w.kind===x.kind&&s.day-w.day<7)).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name))[0];
 if(!item)return;
 const n=nation(s), id=key(club,year,title)+':'+history(s,club,year,title).length;
 (s.kitWire||=[]).unshift({id,day:s.day,club,competition:title,nation:n,playerId:item.p.id,kind:item.kind,headline:item.title,text:item.text});
 s.kitWire.length=Math.min(40,s.kitWire.length);
 if(item.press)(g.TLPress||require('./football-press')).open(s,'registration',{club,nation:n,competition:title,player:{id:item.p.id,name:item.p.name}},'registration:'+id);
}
function save(s,pool,c,nums,automatic=false){const y=Y.season(s.day),club=s.club.name,ps=pool.filter(p=>s.roster.includes(p.id)),prior=history(s,club,y,c.title).at(-1),old=prior||history(s,club,y-1,c.title).at(-1);const rs=(s.kitRegister||={})[key(club,y,c.title)]||=[];const names=Object.fromEntries(ps.filter(p=>nums[p.id]).map(p=>[p.id,p.name]));const record={day:s.day,club,year:y,title:c.title,numbers:{...nums},names,automatic};rs.push(record);if(s.kitDrafts)delete s.kitDrafts[key(club,y,c.title)];
 const r=s.dressing=Room.room(s),changes=[];for(const p of ps){const n=nums[p.id],was=old?.numbers[p.id],person=Room.state(s,p,r),h=Mind.personality(p);let text,impact=0;if(!n&&(!prior||was)){text='Left off the '+c.title+' list.';impact=h.ambition>=12?-12:-6;}else if(was&&n!==was){text=`Changed from shirt ${was} to ${n} for ${c.title}.`;impact=n===wanted(p)?5:-7;}else if(n&&!was&&n===wanted(p)){text=`Given the requested number ${n} in ${c.title}.`;impact=5;}else if(!was&&n&&n!==wanted(p)&&h.ambition>=17&&Object.values(nums).includes(wanted(p))){text=`Wanted #${wanted(p)} but received #${n} in ${c.title}.`;impact=-4;}else if(prior&&n&&!was){text='Added to the '+c.title+' list.';impact=5;}if(!text)continue;person.reason=text;person.mood=Math.max(0,Math.min(100,person.mood+impact));r.people[p.id]=person;const to=was&&ps.find(q=>q.id!==p.id&&nums[q.id]===was);if(to&&impact<0){const k=[p.id,to.id].sort().join('|');r.ties[k]=Math.max(-8,(r.ties[k]||0)-2);}changes.push({id:p.id,name:p.name,text,impact});}
 record.changes=changes;const followup=changes.find(v=>v.impact<0)||changes[0];s.mail.unshift({day:s.day,from:'Registration office',text:`${c.title}: ${Object.keys(nums).length} players filed${automatic?' automatically':''}. ${followup?followup.name+': '+followup.text:''}`});if(!automatic)coverFiling(s,ps,record,old,r);return record;}
function file(s,pool,v){if(!s.club||s.practice||s.leagueSession||s.legacy?.exit)throw Error('Finish the match or take charge of a club first.');const c=contests(s,pool).find(c=>c.title===v.title);if(!c||!windowOpen(s,c))throw Error('This competition’s filing window is closed.');const nums=v.numbers,ids=Object.keys(nums||{}),ns=Object.values(nums||{}),y=Y.season(s.day);if(ids.length>c.cap||ids.some(id=>!s.roster.includes(id)||!eligible(s,s.club.name,y,c.title,id))||ns.some(n=>!Number.isInteger(n)||n<1||n>99)||new Set(ns).size!==ns.length||!enough(pool,nums))throw Error('File a keeper and ten outfield players, within the list limit, with unique numbers from 1 to 99.');if(history(s,s.club.name,y,c.title).at(-1)?.day===s.day)throw Error('A list was already filed today.');save(s,pool,c,nums);}
function remind(s,pool){if(!s.club||!s.worldVersion||s.legacy?.exit)return;const club=s.club.name,year=Y.season(s.day);if(s.club.owner){const w=F.windowInfo(s,s.profile.nation);if([w.lock-3,w.lock].includes(s.day)&&s.entryFiled?.year!==w.year&&!s.entries?.[w.year]&&!s.mail.some(m=>m.entry===w.year&&m.day===s.day&&m.club===club))s.mail.unshift({from:'National FA',day:s.day,entry:w.year,club,end:w.lock,text:`Your club’s league entry application is due ${s.day===w.lock?'today':'in three days'}. Submit it at the registration desk; filing shirt numbers alone does not enter the league.`});}for(const c of contests(s,pool)){for(const [start,end] of [[c.first-63,c.first-1],...(c.reopen?[[c.reopen,c.close]]:[])]){if(![end-3,end].includes(s.day)||s.day<start||history(s,club,year,c.title).some(r=>r.day>=start))continue;if(s.mail.some(m=>m.kit===c.title&&m.day===s.day&&m.club===club))continue;s.mail.unshift({from:'Registration office',day:s.day,club,year,kit:c.title,start,end,text:`${c.title}: ${start===c.reopen?'the amendment window':'squad registration'} closes ${end===s.day?'today':'in three days'}. Review your list and shirt numbers before advancing past the deadline.`});}}}
function seal(s,pool){if(!s.club||!s.worldVersion||s.legacy?.exit||s.roster.length<11)return;const y=Y.season(s.day);for(const c of contests(s,pool)){if(s.day<c.first-1||history(s,s.club.name,y,c.title).length)continue;const nums=draft(s,pool,c);if(enough(pool,nums))save(s,pool,c,nums,true);}}
function defaultLoss(s,f,pool){if(!f?.numbers||f.own<0)return null;const ids=Object.keys(f.numbers).filter(id=>s.roster.includes(id));if(ids.length>=7&&(!pool||pool.some(p=>ids.includes(p.id)&&p.pos==='GK')))return null;const score=f.own?[3,0]:[0,3],record=f.cup?{score,pens:null,winner:f.own?f.team:f.host}:{score,stats:[],starters:[[],[]]};const ledger=f.cup?'cupScores':'leagueScores';return {...s,leagueSession:null,[ledger]:{...s[ledger],[f.key]:record},mail:[{day:s.day,from:'Match commissioner',text:'Unable to field seven registered players including a keeper. A 3-0 walkover has been awarded to the opponent.'},...s.mail]};}
function explain(s,pool,v){const [title,id,why]=v.split('|');if(!['rotation','selection'].includes(why))throw Error('Choose an explanation.');const rec=s.club&&history(s,s.club.name,Y.season(s.day),title).at(-1),change=rec?.changes?.find(x=>x.id===id&&x.impact<0&&!x.explained),p=pool.find(p=>p.id===id&&s.roster.includes(id));if(!p||!change)throw Error('No outstanding registration conversation.');change.explained=why;const r=s.dressing=Room.room(s),m=Room.state(s,p,r);const h=Mind.personality(p);m.mood=Math.min(100,m.mood+(why==='rotation'?(h.ambition>15?1:4):(h.professionalism>12?5:2)));m.reason=why==='rotation'?'Manager explained the different roles across competitions.':'Manager explained the selection on sporting grounds.';r.people[id]=m;s.mail.unshift({day:s.day,from:p.name,text:why==='rotation'&&h.ambition>15?'I hear you, but I want more than a rotation role.':'I appreciate hearing your reasons, even if the decision stands.'});}
function refreshNumbers(list){const fields=list&&list.querySelectorAll?[...list.querySelectorAll('[data-kit-id]')]:[...(list||[])],used=new Set(fields.map(f=>f.value).filter(Boolean));for(const f of fields)for(const o of f.options)o.disabled=!!o.value&&o.value!==f.value&&used.has(o.value);}
// A null draft number means included, but still needs a shirt. Official records only contain integers.
function review(s,pool,c,list){
  const people=new Map(pool.filter(p=>s.roster.includes(p.id)).map(p=>[p.id,p]));
  const ids=Object.keys(list||{}), nums=Object.values(list||{}), y=Y.season(s.day);
  const prev=history(s,s.club.name,y,c.title).at(-1);
  const problems=[];
  if(prev?.day===s.day)problems.push("A list was already filed today. You can file another revision on a later day while the window is open.");
  if(ids.length>c.cap)problems.push(`Remove ${ids.length-c.cap} ${ids.length-c.cap===1?'player':'players'} to meet the ${c.cap}-player limit.`);
  const invalid=ids.filter(id=>!people.has(id)||!eligible(s,s.club.name,y,c.title,id));
  if(invalid.length)problems.push('Remove players who are not eligible for this competition.');
  const selected=ids.map(id=>people.get(id)).filter(Boolean);
  if(!selected.some(p=>p.pos==='GK')||selected.filter(p=>p.pos!=='GK').length<10)problems.push('Include a goalkeeper and at least ten outfield players.');
  const unset=nums.filter(n=>n==null).length;
  if(unset)problems.push(`Assign ${unset} missing shirt ${unset===1?'number':'numbers'}.`);
  const used=nums.filter(n=>n!=null);
  if(used.some(n=>!Number.isInteger(n)||n<1||n>99)||new Set(used).size!==used.length)problems.push('Use unique shirt numbers from 1 to 99.');
  const old=prev?.numbers||{}, name=id=>people.get(id)?.name||prev?.names?.[id]||id;
  const added=ids.filter(id=>!Object.hasOwn(old,id)).map(name);
  const removed=Object.keys(old).filter(id=>!Object.hasOwn(list,id)).map(name);
  const changed=ids.filter(id=>old[id]&&list[id]!==old[id]).map(id=>`${name(id)} #${old[id]} to #${list[id]}`);
  const leftOut=[...people.values()].filter(p=>!Object.hasOwn(list,p.id)&&eligible(s,s.club.name,y,c.title,p.id)).map(p=>p.name);
  return {prev,problems,added,removed,changed,leftOut};
}
function render(s,pool,view={}){
  const W=g.TLManagerLife,e=g.TLClubUI.esc;
  const format=d=>new Date(W.iso(d)+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const button=(page,text)=>`<button type="button" data-life="go" data-v="${page}">${text}</button>`;
  const heading=`<header class="reg-head"><div><small>Squad administration</small><h1>Registration &amp; numbers</h1><p>${s.club?`${e(s.club.name)} · ${Y.season(s.day)}/${Y.season(s.day)+1}`:'Competition lists and shirts'}</p></div></header>`;
  if(!s.club)return `<section class="reg">${heading}<section class="reg-entry"><h2>No club to register</h2><p>Found a club or take a manager job before filing players.</p></section></section>`;
  const y=Y.season(s.day),cs=contests(s,pool),c=cs.find(x=>x.title===view.title)||cs[0],open=windowOpen(s,c);
  const prev=history(s,s.club.name,y,c.title).at(-1),official=prev?.numbers||{};
  const nums=open?editList(s,pool,c):official;
  const available=new Set(poolAt(s,pool,prev,s.day).map(p=>p.id));
  const people=pool.filter(p=>s.roster.includes(p.id));
  const count=Object.keys(nums).length, used=new Set(Object.values(nums));
  const offFiled=prev?people.filter(p=>!official[p.id]||!available.has(p.id)).length:0;
  const firstOpen=c.open??c.first-63, nextOpen=s.day<firstOpen?firstOpen:c.reopen&&s.day<c.reopen?c.reopen:null;
  const deadline=open?(s.day<c.first?c.first-1:c.close):null;
  const state=open?(s.day<c.first?'Filing open':'Amendments open'):s.day<firstOpen?'Not open yet':'Locked';
  const when=open?(deadline===s.day?'Closes today':`Closes ${format(deadline)}`):nextOpen!=null?`Next window ${format(nextOpen)}`:'No further window this season';
  const snap=review(s,pool,c,nums);
  const rows=people.map(p=>{
    const on=Object.hasOwn(nums,p.id), filed=!!official[p.id]&&available.has(p.id), allowed=eligible(s,s.club.name,y,c.title,p.id), number=nums[p.id];
    const status=!allowed?'Ineligible · filed by another club':filed?(open&&!on?'Draft removal':open&&number!==official[p.id]?`Filed #${official[p.id]} · draft change`:`On filed list`):on&&open?(prev?'Draft addition':'On draft list'): 'Not on filed list';
    const flagged=!allowed||(!prev&&!on)||(open&&on&&!number)||!!prev&&(!filed||!on||number!==official[p.id]);
    return `<li class="reg-row" data-reg-row data-reg-find="${e(`${p.name} ${p.pos}`)}" data-reg-flag="${flagged}"><div class="reg-person"><span class="reg-pos">${e(p.pos)}</span><div><b>${e(p.name)}</b><small>${status}${open&&on&&!number?` · Prefers #${wanted(p)}`:''}</small></div></div>${open&&allowed?`<label class="reg-include"><input type="checkbox" data-kit-include="${e(p.id)}" aria-label="Include ${e(p.name)} in the draft" ${on?'checked':''}><span>Include</span></label><select aria-label="Shirt number for ${e(p.name)}" data-kit-id="${e(p.id)}" ${on?'':'disabled'}><option value="">${on?'Set number':'Not included'}</option>${on?Array.from({length:99},(_,i)=>i+1).map(n=>`<option value="${n}"${number===n?' selected':used.has(n)?' disabled':''}>#${n}</option>`).join(''):''}</select>`:`<span class="reg-number">${filed?'#'+official[p.id]:'—'}</span>`}</li>`;
  }).join('');
  const register=Object.values(s.kitRegister||{}).flat().filter(r=>r.club===s.club.name).sort((a,b)=>b.day-a.day);
  const conversations=(prev?.changes||[]).filter(v=>v.impact<0&&!v.explained&&s.roster.includes(v.id));
  return `<section class="reg">${heading}<div class="reg-tabs" role="group" aria-label="Competition">${cs.map(x=>`<button type="button" data-reg-title="${e(x.title)}" aria-pressed="${x===c}">${e(x.title)}</button>`).join('')}</div>
    <section class="reg-window" data-kit-box="${e(c.title)}"><div><small class="reg-state" data-open="${open}">${state}</small><h2>${e(c.title)} list</h2><p>${when}</p></div><div class="reg-filed"><b>${prev?`${Object.keys(official).filter(id=>available.has(id)).length} on the filed list`:'No list filed'}</b><small>${prev?`${prev.automatic?'Auto-filed':'Filed'} ${format(prev.day)}`:'Draft changes are not official'}</small>${offFiled?`<small class="reg-off">${offFiled} not on file</small>`:''}</div></section>
    <div class="reg-work"><section class="reg-sheet"><header><div><h2>${open?'Draft squad':'Competition squad'}</h2><p>${open?'Include players first, then assign their shirts.':'Numbers shown are from the filed list.'}</p></div><label>Find player<input type="search" data-kit-search placeholder="Search by name"></label></header>
    ${people.length?`<div class="reg-tools"><label><input type="checkbox" data-reg-filter> Show players to review</label><small data-kit-search-count role="status">${people.length} players</small></div><ul data-reg-rows>${rows}</ul>`:'<p class="reg-empty">No players on your roster yet.</p>'}</section>
    <aside class="reg-side">${open?`<section class="reg-check"><small class="reg-kicker">Filing checks</small><h2>${count} / ${c.cap} selected</h2><p>${snap.problems.length?'Resolve before filing:':'Ready to review and file.'}</p>${snap.problems.length?`<ul>${snap.problems.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:''}<button type="button" data-file-kit="${e(c.title)}" ${snap.problems.length?'disabled':''}>Review &amp; file</button><small role="status" class="reg-save" data-kit-status>Draft changes save on this device.</small></section>`:`<section class="reg-check"><small class="reg-kicker">Filing checks</small><h2>Read-only list</h2><p>${prev?'The filed list remains official.':'There is no official list on file for this competition.'}</p></section>`}
    <details class="reg-rules"><summary>Windows &amp; rules</summary><p>Initial filing: ${format(firstOpen)} to ${format(c.first-1)}.</p>${c.reopen?`<p>Amendments: ${format(c.reopen)} to ${format(c.close)}.</p>`:'<p>Players already filed for a different club in this cup cannot be added.</p>'}<p>Unique shirts from 1 to 99. One keeper and at least ten outfield players.</p><p>If no initial list is filed, the game attempts to file a default list at the deadline. It does not submit your unfiled draft.</p></details>
    ${s.club.owner?`<section class="reg-entry"><b>Club entry is separate</b><p>Filing this list does not enter your club in the league.</p>${button('create','Club entry')}</section>`:''}</aside></div>
    ${conversations.length?`<details class="reg-followup"><summary>Player follow-up · ${conversations.length}</summary>${conversations.map(v=>`<p>${e(v.name)}: ${e(v.text)}</p>${['rotation','selection'].map(why=>`<button type="button" data-life="kitExplain" data-v="${e([c.title,v.id,why].join('|'))}">${why==='rotation'?'Discuss rotation':'Explain sporting reasons'}</button>`).join('')}`).join('')}</details>`:''}
    <details class="reg-history"><summary>Filing history</summary><div data-wire-stream="kit" data-wire-key="kit:history" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="lists">${register.map(r=>`<p><b>${e(r.title)}</b> · ${format(r.day)} · ${Object.keys(r.numbers).length} players${r.automatic?' · Auto-filed':''}<small>${Object.entries(r.numbers).sort((a,b)=>a[1]-b[1]).map(([id,n])=>`#${n} ${e(r.names[id])}`).join(' · ')}</small></p>`).join('')||'<p>No lists filed yet.</p>'}</div></details>
    ${s.club.identity?`<details class="reg-strips"><summary>Registered strips</summary>${(g.TLFounderStudio||require('./founder-studio')).collection(s.club)}</details>`:''}</section>`;
}
const api={editList,remember,refreshNumbers,playerHistory,defaultLoss,current,poolAt,matchNumbers,league,at,contests,draft,windowOpen,file,remind,seal,explain,review,render};g.TLKit=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
