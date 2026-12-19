(function(g){'use strict';const W=g.TLManagerLife,{esc:e,art}=g.TLClubUI,ms=86400000,epoch=Date.UTC(2026,6,1),stamp=d=>new Date(epoch+d*ms),idx=t=>(t-epoch)/ms,fmt=(d,options)=>stamp(d).toLocaleDateString('en-GB',{...options,timeZone:'UTC'}),btn=(attr,v,txt)=>`<button ${attr}="${e(v)}">${txt}</button>`,go=(p,t)=>`<button data-life="go" data-v="${p}">${t} </button>`;
function ensureMailIds(s){if(W.ensureMailIds)return W.ensureMailIds(s);const used=new Set();for(let i=(s.mail||[]).length-1;i>=0;i--){const m=s.mail[i];if(m.mailId&&!used.has(m.mailId)){used.add(m.mailId);continue;}const key=JSON.stringify([s.id,m.day,m.from,m.topic||'',m.subject||'',m.text||'',m.playerId||'',m.entry||'',m.kit||'',m.reference||'',m.report?.title||'']),base='mail-'+(g.TLData.seedFor(key)>>>0).toString(36);let id=base,n=2;while(used.has(id))id=base+'-'+n++;m.mailId=id;used.add(id);}return s;}
function calendar(s,u){const day=u.day??s.day,t=stamp(day),y=t.getUTCFullYear(),m=t.getUTCMonth(),first=idx(Date.UTC(y,m,1)),end=idx(Date.UTC(y,m+1,1)),season=m<6?y-1:y;
const events=[...(s.planHistory||[]),...s.plans].map(a=>({day:a.due,label:({diary:{shift:'Paid shift',family:'Family time',date:'Date night'}[a.id],footballReview:'Playing-time review',stadiumWorks:'Stadium handover',stadiumLease:'Ground lease ends',pressReview:'Reporter follow-up',loanBill:'Personal loan payment',marketDeal:'Transfer registration',loanReturn:'Loan return',contractTalk:'Contract decision',familyArrival:'Family arrival',homeRent:'Rent renewal',homeBuild:'House handover',houseBill:'Household essentials',promise:'Promise deadline',contactReview:'Contact follow-up',reply:'Scouting reply',application:'Application review',decision:'Board decision',director:'Director negotiation reply',mandate:'Board progress review',foundersMeeting:'Founders’ meeting',training:'Team practice',licence:'Founding review',founding:'Founding review'})[a.kind],detail:['contactReview','promise'].includes(a.kind)?s.people?.[a.id]?.name:a.kind==='reply'?W.pool.find(x=>x.id===a.id)?.name:['application','founding','licence','decision'].includes(a.kind)?a.id.split('|')[0]:'',type:a.kind==='diary'?'life':'work'})).concat((s.practices||[]).map(r=>({day:r.day,label:'District practice',detail:`${r.home} ${r.goals.join('·')} ${r.away}`,type:'match'})));if(s.worldVersion){const n=Object.keys(W.nations).find(n=>W.nations[n].includes(s.club?.name))||s.profile.nation;for(const f of g.TLFASeason.fixtures(s,n,season)){if(s.club&&![f.team,f.host].includes(s.club.name))continue;events.push({day:f.day,label:g.TLFASeason.leagueName(s,n,season),detail:f.team+' v '+f.host+g.TLFASeason.kickoff(f)+(f.original!==f.day?' · rearranged':''),type:'match'});}if(s.club?.owner){const entry=g.TLFASeason.windowInfo(s,n);events.push({day:entry.lock,label:'FA squad-list deadline',detail:'One goalkeeper and ten outfield players',type:'work'});}}for(const c of g.TLCups.circuit(s,W.pool))for(const f of c.rounds.flat()){if(!f.team||!f.host||![f.team,f.host].includes(f.national?s.profile.nation:s.club?.name))continue;events.push({day:f.day,label:c.title,detail:f.team+' '+(f.result?f.result.score.join('·'):'v')+' '+f.host,type:'match',cupKey:!f.result&&f.day===s.day&&(!s.leagueSession||s.leagueSession.key===f.key)?f.key:null});}for(const p of g.TLOfficePlanner.entries(s))events.push({day:p.day,label:g.TLOfficePlanner.option(p.id).label,detail:g.TLOfficePlanner.time(p.hour),type:'life'});const items=events.filter(x=>x.day===day);
/* The dots never said what they meant and the day had no summary. Both are here. */
const KIND={training:'Training',match:'Match',work:'Paid work',life:'Personal',football:'Football',club:'Club',study:'Study',medical:'Medical'};
const kindLabel=type=>KIND[type]||String(type||'Event');
const present=[...new Set(items.map(x=>x.type))];
const legend=present.length?`<ul class="tl-legend">${present.map(type=>`<li><i class="dot-${e(type)}" aria-hidden="true"></i>${e(kindLabel(type))}</li>`).join('')}</ul>`:'';
const nextItem=items[0];
const daybar=`<div class="tl-daybar"><span class="tl-status" data-tl-status="${items.length?'due':'done'}"><small>${items.length?`${items.length} booked`:'free'}</small>${items.length?'Today':'No bookings'}</span><p class="tl-daybar-next">${nextItem?`Next: ${e(nextItem.label)}${nextItem.detail?` · ${e(nextItem.detail)}`:''}`:'Nothing on the diary for this day'}</p>${legend}</div>`;
return `<section class="org cal"><header class="org-cover">${art('training')}<div><small>MANAGER’S DIARY　 /　 SEASON ${season}/${String(season+1).slice(-2)}</small><h2>${fmt(day,{month:'long',year:'numeric'})}</h2></div></header><div class="cal-tools">${btn('data-cal',idx(Date.UTC(y,m-1,1)),' Previous')}<button data-cal="today">Today</button>${btn('data-cal',end,'Next ')}</div>${daybar}<div class="cal-grid" data-tl-grid>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>`<b>${w}</b>`).join('')}${'<i></i>'.repeat((stamp(first).getUTCDay()+6)%7)}${Array.from({length:end-first},(_,i)=>{const d=first+i,ev=events.filter(x=>x.day===d);return `<button data-cal="${d}" aria-pressed="${d===day}" aria-label="${W.date(d)}, ${ev.length} events" ${d===s.day?'aria-current="date"':''}>${i+1}<span>${ev.slice(0,3).map(x=>`<i class="dot-${x.type}"></i>`).join('')}</span></button>`}).join('')}</div><p class="tl-range" data-tl-meta>Showing 1 to ${new Date(Date.UTC(y,m,0)).getUTCDate()} of ${new Date(Date.UTC(y,m,0)).getUTCDate()} days, whole month</p><section class="org-agenda"><small>DAY AGENDA</small><h3>${fmt(day,{weekday:'long',month:'long',day:'numeric'})}</h3>${items.map(x=>`<p><i class="dot-${x.type}"></i> <b>${e(x.label)}</b>　${e(x.detail||'')} ${x.cupKey?btn('data-cup-match',x.cupKey,'Enter Classic 2D '):''}</p>`).join('')||'<p>No bookings on this date.</p>'}${day>s.day&&!items.some(x=>x.type==='life')?`<div class="org-actions">${[['family','Family time'],['date','Date night · L20']].map(([v,l])=>btn('data-book',v,l)).join('')}</div>`:''}${day>=s.day?btn('data-cal',day+1,day===s.day?'Plan tomorrow':'Plan next day'):''}</section>${g.TLOfficePlanner.render(s,day)}</section>`;}
const isTrial=m=>m.topic==='terraceTrial'||m.from==='Terrace · Trial requests';
function trialTarget(s,m){const posts=s.network?.updates||[];for(const p of posts){if(m.postId&&m.postId!==p.id)continue;const a=p.call?.apps.find(a=>m.applicantId?a.id===m.applicantId:a.day===m.day&&m.text.startsWith(a.name+' replied to your '));if(a)return {post:p,app:a};}return null;}
/* Where a letter's sender lives. Every desk named here is a real page in the Manager's Office
   (asserted by test/inbox-buttons.test.cjs), so no letter is a dead end with nothing to press. */
const DESKS={
  'Career file':['career','Open the career desk'],'Career office':['career','Open the career desk'],
  'A coach you know':['jobs','Open the job market'],'Managers’ desk':['jobs','Open the job market'],
  'Press office':['social','Open news and social'],'Supporters club':['social','Open news and social'],
  'Club captain':['dynamics','Open the dressing room'],'Head physio':['medical','Open the medical room'],
  'An agent':['scouting','Open recruitment'],'A visiting scout':['squad','Open the squad'],
  'The depot':['district','Travel in the district'],'The council':['district','Travel in the district'],
  'District noticeboard':['district','Travel in the district'],'Your neighbour':['neighbourhood','Beyond matchday'],
  'The house':['household','Open household'],'Household account':['household','Open household'],
  'Commercial office':['finance','View club account'],'Club office':['club','Open the club hub'],
  'Club liaison':['clubPromises','Review evidence'],
};
/* The board's demand as a letter that must be opened. One open invitation per club: it is
   written when a non-owner first has a live demand, refreshed while it waits, and called
   again only when the demand itself changes after the last one was answered. */
function ensureBoardMeeting(s){
  try{
    if(!s?.club||s.club.owner||s.legacy?.exit||!Array.isArray(s.mail))return s;
    const P=g.TLCareerPath;
    const demand=P&&P.boardDemand?P.boardDemand(s):null;
    const isMeeting=m=>m.topic==='boardMeeting'&&m.club===s.club.name;
    const open=s.mail.find(m=>isMeeting(m)&&!m.meeting?.status);
    if(!demand){return s;}
    if(open){open.demand={want:demand.want,rank:demand.rank,of:demand.of,trust:demand.trust,state:demand.state,text:demand.text};return s;}
    const last=s.mail.filter(m=>isMeeting(m)&&m.meeting?.status).slice(-1)[0];
    if(last&&last.demand?.state===demand.state&&last.demand?.want===demand.want)return s;
    const ordinal=P.ordinal||(n=>n+'th');
    s.mail.push({day:s.day,from:'Board secretary',topic:'boardMeeting',club:s.club.name,
      subject:'Board meeting: the club\u2019s demand',
      text:`The board has called you in. ${demand.text}${demand.rank&&demand.of?` You are ${ordinal(demand.rank)} of ${demand.of}.`:''} The invitation waits for your answer: attend the meeting or skip it.`,
      demand:{want:demand.want,rank:demand.rank,of:demand.of,trust:demand.trust,state:demand.state,text:demand.text}});
    ensureMailIds(s);
  }catch(err){/* a desk that cannot read the board writes no letter */}
  return s;
}
function classify(m){if(m.topic==='work')return ['Work journal','case','Private life','jobs','Open My Work'];if(m.offerClub)return ['Manager job offer','briefing','Careers','jobs','Review offer'];if(m.pressConferenceId)return ['Press conference request','pressroom','Media','inbox','Read the invitation'];if(isTrial(m))return ['Trial request','supporters','Social','social','Review request on Terrace'];if(/Application received for the|taken on as|adopted by the|filed and not used|^Monthly review|ended your post|^Your post/.test(String(m.text||'')))return ['Staff career','case','Career office','career','Open the staff desk'];
if(m.topic==='path')return ['Career goal','terrace','Career office','career','Open the career desk'];
if(m.topic==='boardMeeting')return ['Board meeting','briefing','Governance','boardMeeting','Attend meeting'];
if(m.topic==='staff'||m.text.endsWith('My work record is in Staff.'))return ['Staff pay review','briefing','Staff','staff','Review staff'];if(m.from==='Club accountant'||m.from==='Club accounts')return ['Payroll update','briefing','Finance','finance','Club account'];if(m.from==='Competition office')return ['Competition award','silverware','Competitions','league','Competition centre'];if(m.from==='Family & home')return ['Family news','briefing','Private life','household','Open household'];if(m.from==='Club secretary'&&(m.text.includes('Renew in the player file')||/(is|are) off the payroll\.$/.test(m.text)))return ['Player contract','briefing','Squad','squad','Open squad'];if(m.from==='Supporters Network')return ['Profile verified','supporters','Social','social','Open news and social'];if(m.preview)return ['Match preview','floodlights','Matchday','tactics','Prepare team selection'];if(m.from==='Scouting notebook')return ['Field report','training','Recruitment','scouting','Open scouting'];if(m.topic==='scouting')return ['Scouting contact','training','Recruitment','scouting','Open scouting'];if(m.from==='Player representative'||m.from==='Transfer desk'&&!m.topic)return ['Player business','briefing','Transfers','transfers','Review transfers'];if(m.from==='Club commercial desk')return ['Sponsor payment','briefing','Finance','finance','View club account'];if(m.from==='Personal account')return ['Account update','briefing','Finance','finance','View accounts'];if(m.from==='Registration office')return [m.kit?m.kit+' filing deadline':'Squad filing','dressing','Registration','kitOffice','Review registration'];if(m.topic==='neighbourhood')return ['District notebook','quayside','Community','neighbourhood','Beyond matchday'];if(m.topic==='footballMemory')return ['Club promise','briefing','Club record','clubPromises','Review evidence'];if(m.topic==='transferBid')return ['Transfer approach','briefing','Club business','bids','Open negotiation table'];if(m.topic==='legacy')return ['Career journal','terrace','Private record','legacy','Open journal'];if(m.topic==='household')return ['A note from home','briefing','Private life','household','Open household'];if(m.topic==='people')return ['A personal message','supporters','District contact','people','People & promises'];if(m.topic==='localbusiness')return ['District paper','terrace','Community','district','Travel in the district'];if(m.topic==='pressrun')return ['Press narrative','pressroom','News desk','social','Open news and social'];if(m.from==='Cup office')return ['Cup result','silverware','Cup office','league','Competition centre'];if(m.from==='League office')return ['League result','floodlights','Matchday','league','View standings'];if(m.from==='Board secretary')return ['Boardroom correspondence','briefing','Governance','vision','Open boardroom'];if(['Founding members','Club directors'].includes(m.from))return ['First-month review','briefing','Club office','vision','Board and ownership'];if(m.from==='Managers’ desk'&&m.text.startsWith('You stepped down'))return ['Career handover','briefing','Career history','succession','Open career history'];if(m.from==='Managers’ desk'&&/application|vacanc/i.test(m.text))return ['Manager market update','briefing','Careers','jobs','Open job market'];if(m.from==='Managers’ desk')return ['Dugout bulletin','briefing','Manager market','league','Competition centre'];if(m.from==='Season office')return ['Annual season review','silverware','Season office','league','Competitions'];if(m.from==='District office')return ['Welcome to the district','briefing','Career office','home','Open career desk'];if(m.from==='Touchline Wire')return ['District football briefing','terrace','News desk','league','View standings'];if(m.from==='National FA licensing manager'||m.from==='Independent National FA appeals panel'||m.from==='National FA disciplinary committee')return ['Licensing & disciplinary correspondence','pressroom','National FA','faOffice','Open FA licensing & discipline'];if(m.from==='National FA')return ['Club registration decision','pressroom','Association','create','Registration desk'];if(m.text.startsWith('Interview invitation'))return ['Board interview','briefing','Careers','interviewDesk','Open interview desk'];if(/appointed|application/i.test(m.text))return ['Board decision','briefing','Careers','interviewDesk','Open interview desk'];if(/invitation|join at this time/.test(m.text))return ['Your player approach','dressing','Recruitment','scouting','Open recruitment'];if(m.from==='Club secretary')return ['Staff appointment','briefing','Club office','staff','View staff'];if(m.from==='Training ground')return ['Training report','training','Training','training','Training ground'];if(m.report?.score||['Match commissioner','Match correspondent','Preseason','Community ground'].includes(m.from))return ['Match report','floodlights','Matchday','fixtures','Match diary'];if(DESKS[m.from])return ['Correspondence','briefing','Manager’s office',DESKS[m.from][0],DESKS[m.from][1]];
return ['Correspondence','briefing','Manager’s office','home','Open the Manager’s Office'];
}
function pending(s,m){if(m.offerClub)return !m.offerHandled;if(m.pressConferenceId)return (s.pressConferences||[]).some(c=>c.id===m.pressConferenceId&&c.status==='invited');if(isTrial(m)){const t=trialTarget(s,m);return !!t&&t.app.invited==null&&s.day<=t.post.call.until+2;}if(m.entry)return s.club?.name===m.club&&s.day<=m.end&&s.entryFiled?.year!==m.entry&&!s.entries?.[m.entry];if(m.kit)return s.club?.name===m.club&&s.day<=m.end&&!g.TLKit.current(s).some(r=>r.title===m.kit&&r.day>=m.start);if(m.text.startsWith('Interview invitation'))return s.interview===m.from;if(m.topic==='boardMeeting')return !m.meeting?.status&&!!s.club&&!s.club.owner&&m.club===s.club.name;if(m.topic==='transferBid')return Object.values(s.bids||{}).some(b=>b.status==='open'&&b.opened===m.day&&m.text.includes(b.name));if(m.topic==='neighbourhood')return !!s.neighbourhood?.invite&&!s.neighbourhood.invite.choice&&m.day===s.neighbourhood.invite.due-5;return false;}
function shield(name){const seed=g.TLData.seedFor(name),h=seed%360;return `<svg class="mail-shield" viewBox="0 0 52 62" role="img" aria-label="${e(name)} crest"><path d="M3 5 Q26 10 49 5V31Q47 48 26 59Q5 49 3 31Z" fill="hsl(${h} 54% 34%)" stroke="#e6cf8e" stroke-width="3"/><path d="M12 12l28 27-5 7-25-25Z" fill="hsl(${(h+80)%360} 70% 70%)"/><circle cx="26" cy="28" r="9" fill="#f1ede2"/><path d="m26 22 6 4-2 6h-8l-2-6z" fill="#213143"/></svg>`;}
function face(id){const seed=g.TLData.seedFor(id);return `<span class="mail-face">${g.TLCareerEntry.portrait({skin:W.skins[seed%4],face:W.faces[(seed>>>3)%3],attire:'Training top'}).replace('Manager illustration','Portrait')}</span>`;}
function senderImage(s,m,c){if(isTrial(m)){const id=m.applicantId||trialTarget(s,m)?.app.id;if(id)return face(id);}const club=m.club||Object.values(W.nations||{}).find(ns=>ns.includes(m.from))&&m.from;if(club)return shield(club);if(m.playerId)return face(m.playerId);if(/office|desk|network|account|FA|Wire|ground/i.test(m.from))return `<span class="mail-photo" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><path fill="#bcd9cc" d="m3 12 13-8 13 8v2H3zm2 14h22v2H5zm2-10h4v8H7zm7 0h4v8h-4zm7 0h4v8h-4z"/></svg></span>`;const seed=g.TLData.seedFor(m.playerId||m.from);return `<span class="mail-face">${g.TLCareerEntry.portrait({skin:W.skins[seed%4],face:W.faces[(seed>>>3)%3],attire:'Blazer'}).replace('Manager illustration','Correspondent portrait')}</span>`;}
function mailPager(messages,current,order){
 if(!current)return '';const ordered=[...messages];if(!ordered.some(x=>x.id===current.id))ordered.push(current);
 ordered.sort((a,b)=>order==='Sender A, Z'?(a.m.from.localeCompare(b.m.from)||a.seq-b.seq):order==='Oldest first'?b.seq-a.seq:a.seq-b.seq);
 const i=ordered.findIndex(x=>x.id===current.id),button=(offset,label)=>{const n=ordered[i+offset];return `<button type="button" ${n?`data-read-mail="${e(n.id)}"`:'disabled'}>${label}</button>`;};
 return `<nav class="mail-pager" aria-label="Read messages in order"><span class="mail-pager-count">${i+1} of ${ordered.length}</span>${button(-1,'Previous')}${button(1,'Next')}</nav>`;
}
function conferenceFor(s,m){return m.pressConferenceId?(s.pressConferences||[]).find(c=>c.id===m.pressConferenceId):null;}
function leagueRows(s){
  try{
    const club=s.club?.name;
    if(!club||!W?.district)return null;
    const known=W.nations||{};
    let byClub=null;
    try{byClub=Object.keys(known).find(k=>(known[k]||[]).includes(club))||null;}catch(err){byClub=null;}
    const nation=[byClub,s.profile?.nation,s.nation].find(n=>n&&known[n]);
    if(!nation)return null;
    const rows=(W.district(nation,s.day)?.rows||[]);
    if(!rows.length)return null;
    const top=rows.slice(0,5),mine=rows.find(r=>r.name===club);
    return {nation,rows:top.some(r=>r.name===club)||!mine?top:[...top.slice(0,4),mine]};
  }catch(err){return null;}
}
function openBid(s,m){
  const bids=Object.values(s.bids||{});
  return bids.find(b=>b&&b.status==='open'&&b.name&&String(m.text||'').includes(b.name))||null;
}
const kindOf=(m,c)=>{try{return g.TLInboxNewsroom?.kind?g.TLInboxNewsroom.kind(m,c,{isTrial}):'';}catch(err){return '';}};
function inbox(s,u){
  ensureBoardMeeting(s);
  ensureMailIds(s);
  const all=s.mail.map((m,i)=>({m,id:m.mailId,seq:i,c:classify(m)})),
    options=(arr,v)=>arr.map(x=>`<option ${x===v?'selected':''}>${e(x)}</option>`).join(''),
    filter=u.filter||'All mail',order=u.order||'Newest first',
    messages=all.filter(({m,c})=>(filter==='All mail'||filter==='Unread'&&!m.opened||filter==='Needs response'&&pending(s,m)||filter==='Read'&&m.opened||filter===c[2]||filter.slice(0,5)==='Desk:'&&deskOf(kindOf(m,c))===filter.slice(5))&&(!u.query||[m.from,m.text,m.report?.title,c[0],m.subject,m.topic,c[2],c[3]].join(' ').toLowerCase().includes(u.query.toLowerCase())));
  if(order==='Oldest first')messages.reverse();
  if(order==='Sender A, Z')messages.sort((a,b)=>a.m.from.localeCompare(b.m.from)||a.seq-b.seq);
  let selected=u.mail;
  if(typeof selected==='number')selected=s.mail[s.mail.length-1-selected]?.mailId;
  const item=all.find(x=>x.id===selected),preview=item||messages[0];
  const mailSnippet=(m,c)=>{const parts=String(m.text||'').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+/);const head=headline(m,c).toLowerCase();const rest=parts.filter((p,i)=>!(i===0&&(p.toLowerCase().startsWith(head.slice(0,24))||head.startsWith(p.toLowerCase().slice(0,24))))).join(' ');return (rest||m.report?.body?.[0]||m.report?.title||'').slice(0,110);};
  /* The feed is a printed index: sender, category, headline, date. No cards. */
  const rowKind=x=>kindOf(x.m,x.c);
  const rowHead=x=>{const t=headline(x.m,x.c);try{return g.TLInboxNewsroom?.head?g.TLInboxNewsroom.head(t):t}catch{return t}};
  const rowSec=(x,k)=>g.TLInboxNewsroom?.section?g.TLInboxNewsroom.section(x.m,k||x.c[2]&&rowKind(x),x.c):x.c[2];
  /* One row, one rhythm: coded desk line, headline, one line of copy, date.
     No portraits and no dots — the colour of the desk is the mark. */
  const mailRow=x=>{const k=rowKind(x),snip=mailSnippet(x.m,x.c),on=x.id===preview?.id,due=pending(s,x.m),desk=deskOf(k);
    /* A compound sender ("Terrace · Trial requests") is already a sender and a
       shelf, so it is not printed twice. */
    const parts=String(x.m.from||"").split("·").map(v=>v.trim()).filter(Boolean);
    const from=parts[0]||"The club",shelf=parts[1]||rowSec(x,k);
    return `<button class="nws-row st-row${x.m.opened?"":" is-new"}${due?" is-due":""}${on?" is-on":""}" data-mail="${e(x.id)}" data-kind="${e(k)}" data-desk="${e(desk)}" aria-pressed="${on}"><span class="st-kick">${due?'<em class="st-badge">Needs a reply</em>':""}<i class="st-dot" aria-hidden="true"></i><b>${e(from)}</b>${shelf?`<span>${e(shelf)}</span>`:""}</span><time datetime="${W.iso(x.m.day)}" title="${W.date(x.m.day)}">${W.date(x.m.day).replace(/\s\d{4}$/,"")}</time><strong>${e(rowHead(x))}</strong><small>${e(snip)}${snip.length>=110?"…":""}</small></button>`};

  /* One list, newest first, the way a mailbox reads. The queues live in the
     filter control beside the search field instead of above the post. */
  const listHtml=messages.map(mailRow).join('');
  const unreadCount=all.filter(x=>!x.m.opened).length,needCount=all.filter(x=>pending(s,x.m)).length;
  const filtering=filter!=='All mail'||!!u.query;
  const queueOptions=(()=>{
    const queues=[['All mail','All mail'],['Needs response','Needs a reply'],['Unread','Unread'],['Read','Read']];
    const desks=[['office','Club office'],['media','Media'],['recruitment','Recruitment'],['career','Appointments'],['matchday','Matchday']];
    const pick=v=>filter===v?' selected':'';
    return queues.map(([v,l])=>`<option value="${v}"${pick(v)}>${l}</option>`).join('')+`<optgroup label="Desks">${desks.map(([k,l])=>`<option value="Desk:${k}"${pick('Desk:'+k)}>${l}</option>`).join('')}</optgroup>`;
  })();
  const unread=all.filter(x=>!x.m.opened);
  const nextUnread=unread.length?unread.find(x=>!preview||x.seq>preview.seq)||unread[0]:null;
  /* The gold eyebrow: the publication and the shelf the letter belongs to. */
  let eyebrow='';
  if(preview){try{const N=g.TLInboxNewsroom;if(N&&N.publication){const pub=N.publication(preview.m,s.club?.name||'',preview.c[2]);const sect=N.section?N.section(preview.m,rowKind(preview),preview.c):preview.c[2];eyebrow=[pub,sect].filter(Boolean).join(' · ');}}catch(err){eyebrow='';}}
  const bar=`<div class="st-bar"><button type="button" class="st-back" data-mail="list">Back to the list</button>${eyebrow?`<span class="st-eyebrow">${e(eyebrow)}</span>`:''}<span class="st-crumb">Welcome to the district</span>${preview?`<span class="st-pager">${mailPager(messages,preview,order)}</span>`:''}</div>`;
  let reader='<div class="nws-empty tall"><b>Nothing to read</b><p>Pick a post from the feed.</p></div>';
  if(preview){
    const others=all.filter(x=>x.id!==preview.id).slice(0,24).map(x=>({id:x.id,m:x.m,c:x.c,from:x.m.from,day:x.m.day,headline:headline(x.m,x.c)}));
    const helpers={esc:e,art,hasArt:g.TLClubUI.hasArt||(()=>true),money:moneyText,cash:v=>g.TLManagerLife.money(Number(v)||0),date:W.date,shield,face,headline,report:dossier,player:id=>(W.pool||[]).find(x=>x.id===id)||null,bid:openBid,isTrial,trial:m=>isTrial(m)?trialTarget(s,m):null,briefing:m=>pressBriefing(s,m),standings:leagueRows};
    const payload={m:preview.m,c:preview.c,id:preview.id,awaits:pending(s,preview.m),actions:preview.m.pressConferenceId?'':mailActions(s,preview.m,preview.c,isTrial(preview.m)?trialTarget(s,preview.m):null),others};
    reader=g.TLInboxNewsroom?g.TLInboxNewsroom.render(s,payload,helpers):letter(s,preview);
  }
  /* The routing slip sits under the headline, where a paper puts its dateline. */
  if(preview){const slip=docket(s,preview.m,preview.c,rowKind(preview));const head=reader.match(/<h1[\s\S]*?<\/h1>/);reader=head?reader.replace(head[0],`<header class="st-header">${head[0]}${slip}</header>`):slip+reader;}
  const empty=all.length?`<div class="nws-empty"><b>Nothing in the bag</b><p>No posts match this queue.</p>${filtering?'<button type="button" data-post-reset>Clear the filter</button>':''}</div>`:'<div class="nws-empty"><b>No posts yet</b><p>The club writes to you as the week moves.</p></div>';
  return `<section class="org inbox nws-room${item?' reading':''}" data-skin="stitch"><div class="mail-layout"><aside class="inbox-message-column nws-feed st-index"><header class="st-head"><div><h2>Inbox</h2><small>${all.length} dispatch${all.length===1?'':'es'}</small></div><span class="st-unread">${unreadCount} unread</span></header><div class="st-filter"><label class="st-search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.7"></circle><path d="M10.5 10.5 14 14"></path></svg><input type="search" data-post="query" value="${e(u.query||'')}" placeholder="Filter dispatches…" aria-label="Filter dispatches"></label><label class="st-pick"><select data-post="filter" aria-label="Which dispatches">${queueOptions}</select></label>${unreadCount?'<button type="button" class="st-markall" data-life="mailAllRead">Mark all read</button>':''}</div><div class="nws-feed-list inbox-message-list st-rows" data-tl-list data-tl-page-size="60">${listHtml||empty}</div></aside><section class="st-right">${bar}<div class="st-grid"><article class="inbox-reader nws-reader st-page"><div class="st-sheet">${reader}</div></article>${contextRail(s)}</div></section></div></section>`;}

const moneyText=v=>g.TLLuma?.inText(v)??v;
function trimHead(v){const t=String(v||'').trim();if(t.length<=96)return t;const cut=t.slice(0,96);const at=cut.lastIndexOf(' ');return (at>40?cut.slice(0,at):cut).replace(/[,;:.]$/,'')+'…';}
function headline(m,c){return moneyText(m.subject||(isTrial(m)?'Trial request · '+m.text.split(' replied to your ')[0]:null)||m.report?.title||trimHead(m.text.split(/(?<=[.!?])\s/)[0])||c[0]);}
function dossier(m){if(m.report)return m.report;if(m.kit||m.entry)return {facts:[['Club',m.club],['File by',W.date(m.end)]],body:[m.kit?'The list decides who can play in this competition. Compare your preferred side with the filed names, then check the players left out. A shirt change or an omission may need a personal conversation.':'League entry admits the club, not the individual players. Check the squad meets the entry requirements before submitting the application.']};return {facts:[],body:[]};}
/* The two answers an invitation has: decline it, or walk into the room. Both are commands the
   rest of the game already knows, so they are asked for from the one vocabulary in the envelope. */
function pressAnswers(s,m){const E=g.TLMailEnvelope||(typeof require==='function'?require('./mail-envelope'):null);if(!E)return '';return E.buttons(s,m,{page:'inbox',reply:true}).map(b=>`<button data-life="${e(b.cmd)}" data-v="${e(b.v)}">${e(b.label)}</button>`).join('');}
function pressBriefing(s,m){const c=conferenceFor(s,m);if(!c)return '';const journalists=(c.questions||[]).map(q=>g.TLMediaConference?.byId?.[q.journalistId]).filter(Boolean),seated=(c.questions||[]).map(q=>q.journalistId).filter((id,i,a)=>a.indexOf(id)===i).length,ctx=c.context||{};return `<section class="press-briefing"><header><div><span class="fm-kicker">PRESS ROOM · ${e(c.type||'PRE-MATCH')}</span><h3>Press conference briefing</h3><p>${e(c.title||'Media conference')} · ${journalists.length} journalists invited</p></div><span class="press-status">${pending(s,m)?'RESPONSE REQUIRED':c.status==='declined'?'DECLINED':c.status==='ended'?'ENDED':c.status==='delegated'?'ASSISTANT TOOK IT':'COMPLETED'}</span></header><div class="press-brief-grid"><div><span class="fm-kicker">LIKELY TALKING POINTS</span><ul>${(c.questions||[]).slice(0,3).map(q=>`<li>${e(q.prompt)}</li>`).join('')}</ul></div><div><span class="fm-kicker">JOURNALISTS IN ATTENDANCE</span><div class="press-journalists">${journalists.slice(0,4).map(j=>`<div><span class="journalist-avatar">${e(j.name.split(' ').map(x=>x[0]).join(''))}</span><span><b>${e(j.name)}</b><small>${e(j.publication)}</small></span></div>`).join('')}</div></div><div class="press-match-context"><span class="fm-kicker">MATCH PREVIEW</span><b>${e(ctx.opponent||ctx.upcoming||'Upcoming fixture')}</b><small>${ctx.score?`Last result ${e(ctx.score.join('·'))}`:'Preparation and selection remain under review.'}</small></div></div>${pending(s,m)?`<footer class="press-response-footer"><div><strong>The panel is seated</strong><small>${seated} journalist${seated===1?'':'s'} waiting with ${(c.questions||[]).length} question${(c.questions||[]).length===1?'':'s'}. Walk in, or decline the invitation.</small></div><div class="press-response-actions">${pressAnswers(s,m)}</div></footer>`:''}</section>`;}
/* ---- the routing slip and the side column -------------------------------
   Every post arrives as paperwork: who sent it, who it is for, when it landed,
   and which desk owns it. The desk code is the same one the feed uses, so a
   colour means one thing in the list and on the page. */
const DESK_OF={match:'matchday',news:'media',press:'media',scouting:'recruitment',transfer:'recruitment',trial:'recruitment',career:'career',contract:'office',board:'office',registration:'office',document:'office',staff:'office'};
const deskOf=k=>DESK_OF[k]||'office';
const esc0=v=>String(v??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
/* A memo or a staff letter prints its own routing inside the paper, so the
   slip above it would say the same thing twice. */
const memoKind=k=>k==="document"||k==="staff";
function docket(s,m,c,k){
  const to=String(s.profile?.name||'').trim()||'The manager';
  const week=Math.floor((Number(m.day??s.day)||0)/7)+1;
  return `<dl class="nws-docket st-meta" data-desk="${deskOf(k)}"><div><dt>From</dt><dd>${e(m.from)}</dd></div><div><dt>To</dt><dd>${e(to)}</dd></div><div><dt>Received</dt><dd>${e(W.date(m.day))} · Wk ${week}</dd></div></dl>`;
}

/* The next match is the one fact a manager wants while reading his post, so it
   travels with the reading room instead of living on another page. */
let fixtureMemo={key:'',value:null};
function nextFixture(s){
  try{
    const club=s.club?.name;if(!club)return null;
    const key=`${s.id||''}|${s.day}|${club}`;if(fixtureMemo.key===key)return fixtureMemo.value;
    const F=g.TLFASeason;if(!F||!F.fixtures)return null;
    const known=W.nations||{};
    const nation=Object.keys(known).find(k=>(known[k]||[]).includes(club));if(!nation)return null;
    const year=g.TLTurnover&&g.TLTurnover.season?g.TLTurnover.season(s.day):null;
    let found=null;
    for(const y of [year,year+1]){
      if(!y)continue;
      const list=(F.fixtures(s,nation,y)||[]).filter(f=>Number(f.day)>=s.day&&(f.team===club||f.host===club)).sort((a,b)=>a.day-b.day);
      if(list.length){found=list[0];break;}
    }
    fixtureMemo={key,value:found};
    return found;
  }catch(err){return null;}
}
/* The next few dated things in the save, read from the calendar desk so the
   rail cannot invent an appointment the game does not hold. */
let agendaMemo={key:'',value:null};
function comingUp(s){
  try{
    const key=`${s.id||''}|${s.day}|${(s.mail||[]).length}`;
    if(agendaMemo.key===key)return agendaMemo.value;
    const D=g.TLCalendarDesk;if(!D||!D.events)return [];
    const list=(D.events(s)||[]).filter(e=>Number(e.day)>Number(s.day)).sort((a,b)=>a.day-b.day).slice(0,2);
    const out=list.map(e=>{
      const gap=Number(e.day)-Number(s.day);
      const when=`${gap<=1?'tomorrow':`in ${gap} days`} · ${W.date(e.day)}`;
      return {title:String(e.title||e.cat||'Diary'),when,cat:e.cat};
    });
    agendaMemo={key,value:out};
    return out;
  }catch(err){return [];}
}
/* The season's own dates, read from the fixture list so the rail cannot
   invent an opener the calendar does not hold. */
let spanMemo={key:'',value:null};
function seasonSpan(s){
  try{
    const day=Number(s.day)||0;
    /* The game keeps a season to 364 days, so the window is known even when the
       fixture list is only partly generated. */
    const seasonNo=1+Math.floor(day/364),from=364*(seasonNo-1),to=364*seasonNo;
    const club=s.club?.name,known=W.nations||{};
    const nation=(club?Object.keys(known).find(k=>(known[k]||[]).includes(club)):null)||s.profile?.nation||Object.keys(known)[0];
    const F=g.TLFASeason;
    const key=`${s.id||''}|${day}|${nation}|${club||''}`;
    if(spanMemo.key===key)return spanMemo.value;
    let start=from,end=to,played=0,fixtures=0,league='';
    if(F&&F.fixtures&&nation){
      const year=g.TLTurnover&&g.TLTurnover.season?g.TLTurnover.season(day):null;
      const all=[year,year+1].flatMap(y=>y?(F.fixtures(s,nation,y)||[]):[]).filter(f=>Number(f.day)>=from&&Number(f.day)<to);
      const days=all.map(f=>Number(f.day)).filter(Number.isFinite);
      if(days.length){start=Math.min(...days);end=Math.max(...days);}
      const mine=club?all.filter(f=>f.team===club||f.host===club):[];
      played=mine.filter(f=>f.result).length;fixtures=mine.length;
      /* the football year, not the career's season count: a Premier League club must not be
         told it plays in a district league because it is the manager's first season */
      try{league=F.leagueName?F.leagueName(s,nation,year??seasonNo):'';}catch(e){league='';}
    }
    const out={start,end,season:seasonNo,nation,league,played,fixtures,next:nextFixture(s)};
    spanMemo={key,value:out};
    return out;
  }catch(err){return null;}
}
function contextRail(s){
  const club=s.club?.name;
  const money=v=>{try{return g.TLManagerLife&&g.TLManagerLife.money?g.TLManagerLife.money(Number(v)||0):moneyText(v);}catch(err){return moneyText(v);}};
  const panel=(title,chip,body)=>`<article class="st-panel"><header><h3>${e(title)}</h3>${chip?`<span>${e(chip)}</span>`:''}</header>${body}</article>`;
  const span=seasonSpan(s);
  const seasonNo=Number(s.season)||span?.season||(1+Math.floor((Number(s.day)||0)/364));
  const close=span?span.end:null;
  const weeksLeft=close!=null?Math.round((close-s.day)/7):0;
  const weekNo=Math.floor((Number(s.day)||0)/7)+1;
  const clubLine=club&&span&&span.fixtures?` · ${span.played} of ${span.fixtures} played`:'';
  const panels=[];

  /* 1. Where the season stands, with the date that closes it. */
  const cls=close!=null&&close>=s.day;
  panels.push(panel(`Season ${seasonNo} timeline`,cls?`${weeksLeft} wks`:`WK ${weekNo}`,
    `<b class="st-big">${e(W.date(close??s.day))}</b><p>${close!=null
      ? (cls?`Projected close of the ${e(span?.league||'district')} season${clubLine}.`:`Season ${seasonNo} reached this date.`)
      : `Week ${weekNo} of Season ${seasonNo}.`}</p>`));

  /* 2. The three things a club has to do before it is a club. */
  const roster=(s.roster||[]).length;
  const miles=[
    {title:club?'Take charge of the club':'Found the club',done:!!club,note:club?W.date(s.club?.appointed??s.day):W.date(s.day)},
    {title:'File a squad list',done:roster>=11,note:`${roster} of 11 names`},
    {title:'Play the first fixture',done:!!(span&&span.played),note:span?`${span.played} played`:'Not scheduled'}
  ];
  const doneCount=miles.filter(x=>x.done).length;
  let marked=false;
  const mileRows=miles.map(x=>{
    const state=x.done?'done':(!marked?(marked=true,'ready'):'open');
    const label=x.done?'Done':state==='ready'?'Ready':'Open';
    return `<li data-state="${state}"><span><b>${e(x.title)}</b><small>${e(x.note)}</small></span><i>${label}</i></li>`;
  }).join('');
  const ahead=comingUp(s);
  panels.push(panel('Milestones',`${doneCount} / ${miles.length}`,`<ul class="st-miles">${mileRows}</ul><p>${ahead.length?`Next: ${e(ahead[0].title)} · ${e(ahead[0].when)}`:'Nothing else booked in the diary.'}</p>`));

  /* 3. Who the manager is, and what he is worth on paper. */
  const standing=club
    ?`${e(club)}, ${e(span?.nation||'district league')}. ${span?`${span.played} of ${span.fixtures} fixtures played.`:''}`
    :'Unattached · scouting open for free agents without a club.';
  panels.push(panel('Manager standing',money(club?s.fund:s.cash),`<p class="st-stand">${standing}</p>`));

  return `<aside class="nws-context st-rail" aria-label="The club at a glance">${panels.join('')}</aside>`;
}

function mailActions(s,m,c,target){
  /* One vocabulary, from src/mail-envelope.js: the letter says what it is, and the envelope says
     what can be pressed. The three attribute-family buttons below keep their own handlers. */
  const E=g.TLMailEnvelope||(typeof require==='function'?require('./mail-envelope'):null);
  /* A conference letter prints its own two answers in the briefing block above this row, so the
     row itself stays quiet rather than offering the same pair twice. */
  const list=E?E.buttons(s,m,{page:c[3],label:c[4],reply:pending(s,m)&&!m.pressConferenceId}):(c[3]?[{cmd:'go',v:c[3],label:c[4]}]:[]);
  const life=list.map(b=>`<button data-life="${e(b.cmd)}" data-v="${e(b.v)}"${b.cmd==='go'&&b.v==='jobs'?` data-jm-route="${m.topic==='work'?'record':'football'}"`:``}>${e(b.label)}</button>`).join('');
  const player=m.playerId?`<button data-league-player="${e(m.playerId)}">Open player file</button>`:'';
  const kit=m.kit&&s.club?.name===m.club?`<button data-kit-jump="${e(m.kit)}">Review ${e(m.kit)} list</button>`:'';
  const social=c[3]==='social'?`<button data-mail-terrace="${e(target?.post.id||'')}" data-mail-applicant="${e(target?.app.id||'')}">${target?'Review '+e(target.app.name)+' on Terrace':'Open Terrace'}</button>`:'';
  const meeting=m.topic==='boardMeeting'&&pending(s,m)?`<button type="button" data-board-meeting="skip">Skip</button>`:'';
  return life+player+kit+social+meeting;
}
function letter(s,{m,c}){const report=dossier(m),target=isTrial(m)?trialTarget(s,m):null;return `<button class="mail-close" data-mail="list">All messages</button><header class="sender-bar">${senderImage(s,m,c)}<div><small>${e(c[2])}</small><strong>${e(m.from)}</strong></div><time>${W.date(m.day)}</time></header><div class="dispatch-paper"><small class="dispatch-slug">${e(c[2])}　/　 MANAGER’S COPY</small><h2>${e(headline(m,c))}</h2><div class="dispatch-columns"><div class="dispatch-story">${(m.report||m.preview)&&art(c[1])?`<figure class="dispatch-photo">${art(c[1])}</figure>`:''}<p>${e(moneyText(m.text))}</p>${(report.body||[]).map(text=>`<p>${e(moneyText(text))}</p>`).join('')}${m.pressConferenceId?pressBriefing(s,m):''}</div><aside class="dispatch-rail">${report.score?`<div class="report-score"><span>${shield(report.score.home)}${e(report.score.home)}</span><b>${e(report.score.line)}</b><span>${shield(report.score.away)}${e(report.score.away)}</span></div>`:''}<dl>${(report.facts?.length?report.facts:[['Desk',c[2]],['Received',W.date(m.day)],['Status',pending(s,m)?'Needs response':m.opened?'Read':'Unread']]).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(moneyText(v))}</dd></div>`).join('')}</dl>${report.star?`<small>PLAYER OF THE MATCH</small>${face(report.star.id||report.star.name)}<p><b>${e(report.star.name)}</b><br>${e(report.star.rating)} match rating</p>`:''}</aside></div></div><div class="dispatch-actions org-actions">${mailActions(s,m,c,target)}</div>`;}
g.TLOfficeOrganiser={calendar,inbox,classify,pending,trialTarget,ensureMailIds,ensureBoardMeeting,mailActions,pressBriefing,pressAnswers};})(window);
