/* Federation handbook. The common July archive is not a common league opening date. */
(function(g){'use strict';
const showMoney=n=>(g.TLLuma||require('./luma')).format(n);const A=g.TLMeridian||require('./meridian'),Y=g.TLTurnover||require('./season-turnover'),L=g.TLWorldLore||require('./world-lore');
// Opening month/day, weeks between district rounds, domestic cup offset, local income index, identity.
const profiles={England:[8,9,3,0,100,L.story('England')],Spain:[8,15,3,6,97,L.story('Spain')],Italy:[8,23,3,10,99,L.story('Italy')],Germany:[8,16,3,12,105,L.story('Germany')],France:[8,16,3,4,101,L.story('France')],Netherlands:[8,10,3,14,94,L.story('Netherlands')],Portugal:[8,10,3,8,90,L.story('Portugal')],Turkey:[8,9,3,5,88,L.story('Turkey')],Poland:[7,20,3,11,76,L.story('Poland')],Brazil:[4,12,3,2,84,L.story('Brazil')],Argentina:[1,26,3,9,80,L.story('Argentina')],Colombia:[1,20,3,7,78,L.story('Colombia')],"United States":[2,23,3,1,118,L.story('United States')],Mexico:[1,11,3,15,92,L.story('Mexico')],Japan:[2,15,3,3,96,L.story('Japan')],"Saudi Arabia":[8,15,3,13,112,L.story('Saudi Arabia')],Ghana:[8,16,3,3,72,L.story('Ghana')],Nigeria:[8,23,3,7,74,L.story('Nigeria')],Egypt:[8,9,3,11,76,L.story('Egypt')],Kenya:[8,24,3,15,68,L.story('Kenya')]};
// Settlement entries follow the canonical atlas order (capital then four district grounds).
const districts=L.districts;
function identity(n,town){return L.placeOf?L.placeOf(n,town):(districts[n]?.[0]||'');}
function modern(s,y){return !!s?.faCalendarFrom&&y>=s.faCalendarFrom;}
// Day zero is Monday. Keep old draws until the next July turnover.
/* 0 = Sunday, matching Date#getUTCDay: the world's day zero is Wednesday 1 July 2026. */
const weekday=d=>((d+3)%7+7)%7;
function weekly(s,y){return !!s&&y>=(s.weeklyLeagueFrom??(Y.season(s.day)+1));}
function kickoff(f){return f.kickoff?' · '+f.kickoff+' local time':'';}
function stamp(s,n,y,out){if(!weekly(s,y)&&!major(s,n,y))return out;const last=major(s,n,y)?dates(s,n,y).length-1:9;for(const f of out){const w=weekday(f.day);f.kickoff=f.i===last&&f.day===f.original?'15:00':w===0?['14:00','16:30'][(f.i+f.a)%2]:w===6?['15:00','15:00','17:30'][(f.i+f.b)%3]:'19:45';}return out;}
/* Every nation in the world atlas plays its real league; a save without a start year is already
   inside it (the fictional district canon is gone). */
const R=()=>g.TLFoundingRules||require('./founding-rules');
function expansion(s,n,y){
 const entry=s?.entries?.[y],club=s?.club;
 return (entry?.nation===n&&entry?.expansion===true)||(club?.owner===true&&club.foundingRoute===n&&y>=club.expansionFrom);
}
const regional=(s,n,y)=>!!s?.club?.owner&&s.club.foundingRoute===n&&y>=s.club.regionalFrom&&!expansion(s,n,y);
const major=(s,n,y)=>!!A.majorAssociations[n]&&(expansion(s,n,y)||y>=(s?.atlasLeagueFrom??0)&&!regional(s,n,y));
function leagueStart(n,y,extra){
 const p=profiles[n],start=Y.dayOf(y+(p[0]<7?1:0),p[0]-1,p[1]);
 // The expansion draw must finish before the July archive. Late-opening leagues start
 // earlier in the expansion career, with room for weekend and midweek rounds.
 return extra?Math.min(start,Y.dayOf(y+1,0,9)):start;
}
function expansionOpening(n,y){const day=leagueStart(n,y,true);return day+(6-weekday(day)+7)%7;}
function upgradeFounder(s){
 const c=s?.club,n=c?.foundingRoute||(s?.founded?s.profile?.nation:null);
 if(!c?.owner||!A.majorAssociations[n]||c.expansionFrom!=null)return;
 c.foundingRoute=n;
 const year=Y.season(s.day);
 const lastCommitted=Math.max(0,...Object.entries(s.entries||{}).filter(([,e])=>e.nation===n&&e.name===c.name&&!e.expansion).map(([y])=>+y),s.entryFiled?.name===c.name?s.entryFiled.year:0);
 c.expansionFrom=Math.max(c.regionalFrom||year,year+(s.day>expansionOpening(n,year)-7?1:0),lastCommitted+1);
}
const leagueName=(s,n,y)=>{if(regional(s,n,y))return R().get(n).league;if(!major(s,n,y))return n+' District League';const c=A.countries.find(k=>k.name===n);return (c&&c.league)||n+' Premier League';};
function dates(s,n,y){const p=profiles[n];if(!p||!modern(s,y)&&!major(s,n,y)){const base=(y===2026?0:Y.dayOf(y,7,1));
    /* The district calendar is played on weekends too, even before a nation joins the world league. */
    return Array.from({length:10},(_,i)=>{const start=base+(i-2)*7;return start+(6-weekday(start)+7)%7;});}const start=leagueStart(n,y,expansion(s,n,y));if(weekly(s,y)||major(s,n,y)){const first=start+(6-weekday(start)+7)%7;const size=major(s,n,y)?clubs(s,n,y).length:0;if(!size)return Array.from({length:10},(_,i)=>first+7*i);
 const rounds=2*(size+size%2-1);
 /* April-to-December leagues (Brazil, the USA, Japan) open after the June cut-off, so the
    season must be allowed to run its full length instead of being squeezed into two months. */
 const june=Y.dayOf(y+1,5,18),last=expansion(s,n,y)?june:Math.max(june,first+Math.ceil(rounds/1.5)*7),weekends=Math.min(rounds,1+Math.floor((last-first)/7)),midweeks=rounds-weekends;
 const days=[];for(let w=0;w<weekends;w++){days.push(first+w*7);if(w<weekends-1&&Math.floor((w+1)*midweeks/(weekends-1))>Math.floor(w*midweeks/(weekends-1)))days.push(first+w*7+4);}return days;}return Array.from({length:10},(_,i)=>start+i*p[2]*7);}
function clubs(s,n,y){
 const c=A.countries.find(c=>c.name===n),entry=s?.entries?.[y];
 const list=regional(s,n,y)?c.places.slice(0,5).map(t=>t.name+' Community XI'):major(s,n,y)?c.members.map(m=>m.name):c?.places.filter(t=>t.club).map(t=>t.club.name)||[];
 if(entry?.nation!==n||list.includes(entry.name))return list;
 if(entry.replaces&&list.includes(entry.replaces))list[list.indexOf(entry.replaces)]=entry.name;
 else if(list.length<20||expansion(s,n,y))list.push(entry.name); // Preserve published pre-rotation saves.
 return list;
}
function previousTable(s,n,y){return s.seasonBook?.find(book=>book.year===y-1)?.nations?.[n]?.table||[];}
function sittingOut(s,n,y){
 const prior=s.entries?.[y-1];
 return !!(s.club?.owner&&s.club.foundingRoute===n&&prior?.nation===n&&prior.name===s.club.name&&prior.expansion&&previousTable(s,n,y).at(-1)?.[0]===s.club.name);
}
function renews(s,n,y){
 const prior=s.entries?.[y-1];
 return !!(s.club?.owner&&prior?.nation===n&&prior.name===s.club.name&&prior.expansion&&!sittingOut(s,n,y));
}
function outsideLeague(s,n,y=Y.season(s.day)){
 return !!(s.club?.owner&&s.club.foundingRoute===n&&expansion(s,n,y)&&s.day>=dates(s,n,y)[0]-7&&s.entries?.[y]?.name!==s.club.name);
}
// Inaugural standings seed the ladder. Stable atlas indices keep match and player IDs portable.
function divisions(s,n,y){if(major(s,n,y)||regional(s,n,y))return null;const upper=s?.ladders?.[y]?.[n];if(!upper)return null;const list=clubs(s,n,y);return [list.filter(k=>upper.includes(k)),list.filter(k=>!upper.includes(k))];}
function seal(s,n,y,rows,archive,mail){if(major(s,n,y)||regional(s,n,y))return;const prior=divisions(s,n,y-1),ranked=rows.map(r=>r.name);let upper;if(prior){const top=ranked.filter(k=>prior[0].includes(k)),lower=ranked.filter(k=>prior[1].includes(k)),down=top.at(-1),up=lower[0];if(!up||!down)return;upper=top.slice(0,-1).concat(up);archive.divisions=[top,lower];archive.movement={up,down};if(n===s.profile.nation||[up,down].includes(s.club?.name))mail('League office',`${up} promoted to Division One. ${down} relegated to Division Two.`);for(const [club,amount] of [[up,salary(n,16000)],[down,salary(n,4000)]]){if(club===s.club?.name){s.fund+=amount;mail('League office',`${club} received ${showMoney(amount)}: ${club===up?'promotion grant':'one-off relegation relief'}.`);}else{const funds=s.marketFunds||={},D=g.TLData||require('./data');funds[club]=(funds[club]??65000+D.seedFor(club)%180000)+amount;}}}else{upper=ranked.slice(0,3);archive.qualification=upper;if(n===s.profile.nation)mail('League office',`Inaugural classification complete: ${upper.join(', ')} qualify for Division One. Other admitted clubs enter Division Two.`);}((s.ladders||={})[y]||={})[n]=upper;}
function tierGames(s,n,y,groups,list,ds){const out=[];for(const [tier,group] of groups.entries()){if(group.length<2)continue;const ring=group.map(c=>list.indexOf(c));if(ring.length%2)ring.push(-1);const cycle=ring.length-1,rounds=cycle===1?4:cycle*2;for(let i=0;i<rounds;i++){const slot=Math.round(i*9/(rounds-1));for(let j=0;j<ring.length/2;j++){let a=ring[j],b=ring[ring.length-1-j];if(a<0||b<0)continue;if(Math.floor(i/cycle)%2)[a,b]=[b,a];const key=[y,n,slot,a,b].join('|'),date=weekly(s,y)?ds[i]+(i===rounds-1?0:(j+tier+i)%2):ds[slot];out.push({key,i:slot,a,b,tier:tier+1,team:list[a],host:list[b],original:date,day:s.postponements?.[key]??date});}ring.splice(1,0,ring.pop());}}return out;}
function fixtures(s,n,y){const list=clubs(s,n,y),ds=dates(s,n,y),ring=[0,1,2,3,4,list.length===6?5:-1],out=[],groups=divisions(s,n,y);if(major(s,n,y)){
  const field=list.map((_,i)=>i);if(field.length%2)field.push(-1);const half=field.length-1;
  for(let i=0;i<half*2;i++){for(let j=0;j<field.length/2;j++){let a=field[j],b=field[half-j];if(a<0||b<0)continue;if((i%half%2===1)!==(i>=half))[a,b]=[b,a];const key=[y,n,i,a,b].join('|'),original=ds[i]+(i===2*half-1||weekday(ds[i])!==6?0:(i+j)%2);out.push({key,i,a,b,team:list[a],host:list[b],original,day:s?.postponements?.[key]??original});}field.splice(1,0,field.pop());}return stamp(s,n,y,out);
}if(groups)return stamp(s,n,y,tierGames(s,n,y,groups,list,ds));for(let i=0;i<10;i++){for(let j=0;j<3;j++){let a=ring[j],b=ring[5-j];if(a<0||b<0)continue;if(i>=5&&modern(s,y))[a,b]=[b,a];const key=[y,n,i,a,b,...(regional(s,n,y)?['regional']:[])].join('|'),date=ds[i]+(weekly(s,y)&&i!==9?(i+j)%2:0);out.push({key,i,a,b,team:list[a],host:list[b],original:date,day:s?.postponements?.[key]??date});}ring.splice(1,0,ring.pop());}return stamp(s,n,y,out);}
function salary(n,base){return Math.round(base*(profiles[n]?.[4]??100)/100);}
function entryOpening(s,n,y){
 return !s?.club&&s?.profile?.nation===n&&R().active(s)&&A.majorAssociations[n]?expansionOpening(n,y):dates(s,n,y)[0];
}
function windowInfo(s,n){
 let y=Y.season(s.day),opening=entryOpening(s,n,y);
 while(opening-7<s.day||sittingOut(s,n,y))opening=entryOpening(s,n,++y);
 return {year:y,open:opening-63,lock:opening-7,opening};
}
function canEnter(s,n,y){return !sittingOut(s,n,y)&&(expansion(s,n,y)||clubs(s,n,y).length<20);}
function admit(s,n,y,squad,referenceTable){
 if(sittingOut(s,n,y))throw Error('Your club sits out this season after finishing last.');
 const entry={nation:n,name:s.club.name,ids:squad.map(p=>p.id)};
 if(expansion(s,n,y)){
  const members=A.countries.find(c=>c.name===n).members.map(m=>m.name);
  const archive=previousTable(s,n,y).map(([name])=>name).filter(name=>members.includes(name));
  const ranks=archive.length?archive:referenceTable?.(n,y).filter(name=>members.includes(name))||[];
  Object.assign(entry,{expansion:true,replaces:ranks.at(-1)||members.at(-1),placement:archive.length?'last-place':'opening-table'});
 }
 (s.entries||={})[y]=entry;
 return entry;
}
function announce(entry,s,n,y,mail){
 const returned=s.entries?.[y-1]?.replaces;
 const movement=entry.replaces?` ${entry.replaces} sits out this league season.${returned&&returned!==entry.replaces?' '+returned+' returns.':''}`:'';
 mail('National FA',entry.name+' admitted to '+leagueName(s,n,y)+'.'+movement+' Fixtures are now in Calendar.');
}
function update(s,pool,mail,referenceTable){const n=s.profile.nation,y=Y.season(s.day);if(!modern(s,y))return;
 if(s.club?.owner&&(s.startDay!=null||major(s,n,y))){
  const entry=windowInfo(s,n);
  if(s.day===entry.open||s.day===entry.lock-7&&s.entryFiled?.year!==entry.year){
   const league=leagueName(s,n,entry.year),place=expansion(s,n,entry.year)?`${league}: one place through the last-place rotation. `:major(s,n,entry.year)?`${league}: ${Math.max(0,20-clubs(s,n,entry.year).length)} open places. `:'';
   const deadline=new Date(Date.UTC(2026,6,1+entry.lock)).toISOString().slice(0,10);
   mail('National FA',place+(renews(s,n,entry.year)?'Your place renews if your squad passes the check by ':'League entry is open. Open League entry in Club Hub and file by ')+deadline+'.');
  }
 }
 if(s.club?.owner&&dates(s,n,y)[0]-7===s.day&&s.entries?.[y]?.name!==s.club.name){
  const squad=pool.filter(p=>s.roster.includes(p.id)),eligible=R().ready(s,squad);
  if(eligible&&canEnter(s,n,y)&&(renews(s,n,y)||s.startDay==null&&!s.club.foundingRoute||s.entryFiled?.year===y&&s.entryFiled?.name===s.club.name)){
   announce(admit(s,n,y,squad,referenceTable),s,n,y,mail);
  }else if(sittingOut(s,n,y))mail('National FA',`${s.club.name} finished last and sits out this league season. You can arrange friendlies, keep your squad and reapply for next season.`);
  else mail('National FA','League entry was not confirmed. The existing club keeps its place. Use Scouting to strengthen your squad and arrange friendlies while you prepare for the next intake. '+R().requirement(s));
 }
// Confirm knockout participation before a league round; preserve both identity and original date.
const possible=A.countries.filter(c=>dates(s,c.name,y).some(d=>d===s.day||weekly(s,y)&&d+1===s.day)||Object.keys(s.postponements||{}).some(k=>k.startsWith(y+'|'+c.name+'|')&&s.postponements[k]===s.day));if(!possible.length)return;const cups=(g.TLCups||require('./cup-circuit')).circuit(s,pool).flatMap(c=>c.rounds.flat()).filter(f=>!f.national&&f.team&&f.host);for(const c of possible){const games=fixtures(s,c.name,y);for(const f of games.filter(x=>x.day===s.day)){const overlap=x=>[x.team,x.host].some(v=>v===f.team||v===f.host);if(!cups.some(x=>x.day===s.day&&overlap(x)))continue;const gap=weekly(s,y)?3:1;let day=s.day+gap;while((gap>1&&![0,2,3,6].includes(weekday(day)))||cups.some(x=>Math.abs(x.day-day)<gap&&overlap(x))||games.some(x=>x.key!==f.key&&Math.abs(x.day-day)<gap&&overlap(x)))day++;(s.postponements||={})[f.key]=day;f.day=day;if(c.name===n||[f.team,f.host].includes(s.club?.name))mail('League office',`${f.team} v ${f.host}: cup clash. Rearranged for ${new Date(Date.UTC(2026,6,1+day)).toISOString().slice(0,10)}.`);}}}
const rate=(s,n,base,sector)=>(g.TLEconomy||require('./world-economy')).adjust(s,n,salary(n,base),sector);
const api={rate,major,regional,expansion,upgradeFounder,canEnter,admit,announce,sittingOut,renews,outsideLeague,entryOpening,leagueName,weekly,kickoff,seal,divisions,identity,profiles,modern,dates,clubs,fixtures,salary,windowInfo,update};g.TLFASeason=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
