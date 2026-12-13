(function(g){'use strict';const W=g.TLManagerLife,{esc:e,art}=g.TLClubUI,ms=86400000,epoch=Date.UTC(2026,9,26),stamp=d=>new Date(epoch+d*ms),idx=t=>(t-epoch)/ms,fmt=(d,options)=>stamp(d).toLocaleDateString('en-GB',{...options,timeZone:'UTC'}),btn=(attr,v,txt)=>`<button ${attr}="${e(v)}">${txt}</button>`,go=(p,t)=>`<button data-life="go" data-v="${p}">${t} </button>`;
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
function classify(m){if(m.offerClub)return ['Manager job offer','briefing','Careers','jobs','Review offer'];if(m.pressConferenceId)return ['Press conference request','pressroom','Careers','inbox','Answer media request'];if(isTrial(m))return ['Trial request','supporters','Social','social','Review request on Terrace'];if(m.topic==='staff'||m.text.endsWith('My work record is in Staff.'))return ['Staff pay review','briefing','Staff','staff','Review staff'];if(m.from==='Club accountant'||m.from==='Club accounts')return ['Payroll update','briefing','Finance','finance','Club account'];if(m.from==='Competition office')return ['Competition award','silverware','Competitions','league','Competition centre'];if(m.from==='Family & home')return ['Family news','briefing','Private life','household','Open household'];if(m.from==='Club secretary'&&(m.text.includes('Renew in the player file')||/(is|are) off the payroll\.$/.test(m.text)))return ['Player contract','briefing','Squad','squad','Open squad'];if(m.from==='Supporters Network')return ['Profile verified','supporters','Social','social','Open news and social'];if(m.preview)return ['Match preview','floodlights','Matchday','tactics','Prepare team selection'];if(m.from==='Scouting notebook')return ['Field report','training','Recruitment','scouting','Open scouting'];if(m.from==='Player representative'||m.from==='Transfer desk'&&!m.topic)return ['Player business','briefing','Transfers','transfers','Review transfers'];if(m.from==='Club commercial desk')return ['Sponsor payment','briefing','Finance','finance','View club account'];if(m.from==='Personal account')return ['Account update','briefing','Finance','finance','View accounts'];if(m.from==='Registration office')return [m.kit?m.kit+' filing deadline':'Squad filing','dressing','Registration','kitOffice','Review registration'];if(m.topic==='neighbourhood')return ['District notebook','quayside','Community','neighbourhood','Beyond matchday'];if(m.topic==='footballMemory')return ['Club promise','briefing','Club record','clubPromises','Review evidence'];if(m.topic==='transferBid')return ['Transfer approach','briefing','Club business','bids','Open negotiation table'];if(m.topic==='legacy')return ['Career journal','terrace','Private record','legacy','Open journal'];if(m.topic==='household')return ['A note from home','briefing','Private life','household','Open household'];if(m.topic==='people')return ['A personal message','supporters','District contact','people','People & promises'];if(m.from==='Cup office')return ['Cup result','silverware','Cup office','league','Competition centre'];if(m.from==='League office')return ['League result','floodlights','Matchday','league','View standings'];if(m.from==='Board secretary')return ['Boardroom correspondence','briefing','Governance','vision','Open boardroom'];if(['Founding members','Club directors'].includes(m.from))return ['First-month review','briefing','Club office','vision','Board and ownership'];if(m.from==='Managers’ desk'&&m.text.startsWith('You stepped down'))return ['Career handover','briefing','Career history','succession','Open career history'];if(m.from==='Managers’ desk'&&/application|vacanc/i.test(m.text))return ['Manager market update','briefing','Careers','jobs','Open job market'];if(m.from==='Managers’ desk')return ['Dugout bulletin','briefing','Manager market','league','Competition centre'];if(m.from==='Season office')return ['Annual season review','silverware','Season office','league','Competitions'];if(m.from==='District office')return ['Welcome to the district','briefing','Career office','home','Open career desk'];if(m.from==='Meridian Wire')return ['District football briefing','terrace','News desk','league','View standings'];if(m.from==='National FA licensing manager'||m.from==='Independent National FA appeals panel'||m.from==='National FA disciplinary committee')return ['Licensing & disciplinary correspondence','pressroom','National FA','faOffice','Open FA licensing & discipline'];if(m.from==='National FA')return ['Club registration decision','pressroom','Association','create','Registration desk'];if(m.text.startsWith('Interview invitation'))return ['Board interview','briefing','Careers','interviewDesk','Open interview desk'];if(/appointed|application/i.test(m.text))return ['Board decision','briefing','Careers','interviewDesk','Open interview desk'];if(/invitation|join at this time/.test(m.text))return ['Your player approach','dressing','Recruitment','scouting','Open recruitment'];if(m.from==='Club secretary')return ['Staff appointment','briefing','Club office','staff','View staff'];if(m.from==='Training ground')return ['Training report','training','Training','training','Training ground'];if(m.report?.score||['Match commissioner','Match correspondent','Preseason','Community ground'].includes(m.from))return ['Match report','floodlights','Matchday','fixtures','Match diary'];return ['Correspondence','briefing','Manager’s office',null,null];}
function pending(s,m){if(m.offerClub)return !m.offerHandled;if(m.pressConferenceId)return (s.pressConferences||[]).some(c=>c.id===m.pressConferenceId&&c.status==='invited');if(isTrial(m)){const t=trialTarget(s,m);return !!t&&t.app.invited==null&&s.day<=t.post.call.until+2;}if(m.entry)return s.club?.name===m.club&&s.day<=m.end&&s.entryFiled?.year!==m.entry&&!s.entries?.[m.entry];if(m.kit)return s.club?.name===m.club&&s.day<=m.end&&!g.TLKit.current(s).some(r=>r.title===m.kit&&r.day>=m.start);if(m.text.startsWith('Interview invitation'))return s.interview===m.from;if(m.topic==='transferBid')return Object.values(s.bids||{}).some(b=>b.status==='open'&&b.opened===m.day&&m.text.includes(b.name));if(m.topic==='neighbourhood')return !!s.neighbourhood?.invite&&!s.neighbourhood.invite.choice&&m.day===s.neighbourhood.invite.due-5;return false;}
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
function inbox(s,u){
  ensureMailIds(s);
  const all=s.mail.map((m,i)=>({m,id:m.mailId,seq:i,c:classify(m)})),
    options=(arr,v)=>arr.map(x=>`<option ${x===v?'selected':''}>${e(x)}</option>`).join(''),
    filter=u.filter||'All mail',order=u.order||'Newest first',
    messages=all.filter(({m,c})=>(filter==='All mail'||filter==='Unread'&&!m.opened||filter==='Needs response'&&pending(s,m)||filter==='Read'&&m.opened||filter===c[2])&&(!u.query||[m.from,m.text,m.report?.title,c[0]].join(' ').toLowerCase().includes(u.query.toLowerCase())));
  if(order==='Oldest first')messages.reverse();
  if(order==='Sender A, Z')messages.sort((a,b)=>a.m.from.localeCompare(b.m.from)||a.seq-b.seq);
  let selected=u.mail;
  if(typeof selected==='number')selected=s.mail[s.mail.length-1-selected]?.mailId;
  const item=all.find(x=>x.id===selected),preview=item||messages[0];
  const mailSnippet=(m,c)=>{const parts=String(m.text||'').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+/);const head=headline(m,c).toLowerCase();const rest=parts.filter((p,i)=>!(i===0&&(p.toLowerCase().startsWith(head.slice(0,24))||head.startsWith(p.toLowerCase().slice(0,24))))).join(' ');return (rest||m.report?.body?.[0]||m.report?.title||'').slice(0,110);};
  /* The feed is a printed index: sender, category, headline, date. No cards. */
  const rowKind=x=>{try{return g.TLInboxNewsroom?.kind?g.TLInboxNewsroom.kind(x.m,x.c,{isTrial}):''}catch{return ''}};
  const rowHead=x=>{const t=headline(x.m,x.c);try{return g.TLInboxNewsroom?.head?g.TLInboxNewsroom.head(t):t}catch{return t}};
  const rowSec=(x,k)=>g.TLInboxNewsroom?.section?g.TLInboxNewsroom.section(x.m,k||x.c[2]&&rowKind(x),x.c):x.c[2];
  /* One row, one rhythm: coded desk line, headline, one line of copy, date.
     No portraits and no dots — the colour of the desk is the mark. */
  const mailRow=(x,inDueLane)=>{const k=rowKind(x),snip=mailSnippet(x.m,x.c),on=x.id===preview?.id,due=pending(s,x.m);
    /* A compound sender ("Terrace · Trial requests") is already a sender and a
       shelf, so it is not printed twice. */
    const parts=String(x.m.from||"").split("·").map(v=>v.trim()).filter(Boolean);
    const from=parts[0]||"The club",shelf=parts[1]||rowSec(x,k);
    /* Inside the "Needs a reply" lane the lane already says it. */
    const tag=due&&!inDueLane?"Needs a reply":shelf;
    return `<button class="nws-row${x.m.opened?"":" is-new"}${due?" is-due":""}${on?" is-on":""}" data-mail="${e(x.id)}" data-kind="${e(k)}" data-desk="${e(deskOf(k))}" aria-pressed="${on}"><span class="nws-kick"><b>${e(from)}</b>${tag?`<span>${e(tag)}</span>`:""}</span><time datetime="${W.iso(x.m.day)}" title="${W.date(x.m.day)}">${W.date(x.m.day).replace(/\s\d{4}$/,"")}</time><strong>${e(rowHead(x))}</strong><small>${e(snip)}${snip.length>=110?"…":""}</small></button>`};
  const lane=(title,list,state)=>list.length?`<h4 class="nws-lane" data-lane="${state}"><span>${title}</span><b>${list.length}</b></h4>${list.map(x=>mailRow(x,state==='due')).join('')}`:'';
  const laneNeed=messages.filter(x=>pending(s,x.m)),laneNew=messages.filter(x=>!pending(s,x.m)&&!x.m.opened),laneRest=messages.filter(x=>!pending(s,x.m)&&x.m.opened);
  /* Choosing a sort order is a request for one ordered list, so lanes step aside. */
  const useLanes=order==='Newest first';
  const listHtml=useLanes?`${lane('Needs a reply',laneNeed,'due')}${lane('New',laneNew,'next')}${lane('Earlier',laneRest,'done')}`:messages.map(mailRow).join('');
  const unreadCount=all.filter(x=>!x.m.opened).length,needCount=all.filter(x=>pending(s,x.m)).length;
  /* The queues are the filter: one tab per thing a manager actually asks of his post. */
  const filtering=filter!=='All mail'||!!u.query;
  const tab=(label,value,count)=>`<button type="button" class="nws-tab${filter===value?' is-on':''}" data-post="filter" value="${value}" aria-pressed="${filter===value}">${label}<b>${count}</b></button>`;
  const queue=`<nav class="nws-queue" aria-label="Which posts to show">${tab('Needs a reply','Needs response',needCount)}${tab('Unread','Unread',unreadCount)}${tab('All mail','All mail',all.length)}${tab('Read','Read',all.length-unreadCount)}${filtering?'<button type="button" class="nws-clear" data-post-reset>Clear</button>':''}</nav>`;
  /* The next unread letter is one click away, not a hunt down the list. */
  const unread=all.filter(x=>!x.m.opened);
  const nextUnread=unread.length?unread.find(x=>!preview||x.seq>preview.seq)||unread[0]:null;
  /* The gold eyebrow: the publication and the shelf the letter belongs to. */
  let eyebrow='';
  if(preview){try{const N=g.TLInboxNewsroom;if(N&&N.publication){const pub=N.publication(preview.m,s.club?.name||'',preview.c[2]);const sect=N.section?N.section(preview.m,rowKind(preview),preview.c):preview.c[2];eyebrow=[pub,sect].filter(Boolean).join(' · ');}}catch(err){eyebrow='';}}
  const bar=`<div class="nws-reader-bar"><button type="button" class="nws-back" data-mail="list">Back to the list</button>${eyebrow?`<span class="nws-eyebrow">${e(eyebrow)}</span>`:''}${preview?`<span class="nws-readbar-state${pending(s,preview.m)?' is-due':''}">${e(pending(s,preview.m)?'Needs a reply':preview.m.opened?'Read':'Unread')}</span><span class="nws-readbar-tools">${nextUnread?`<button type="button" class="nws-next" data-read-mail="${e(nextUnread.id)}">Next unread</button>`:''}${mailPager(messages,preview,order)}</span>`:'<span class="nws-readbar-state">Nothing open</span>'}</div>`;
  let reader='<div class="nws-empty tall"><b>Nothing to read</b><p>Pick a post from the feed.</p></div>';
  if(preview){
    const others=all.filter(x=>x.id!==preview.id).slice(0,24).map(x=>({id:x.id,m:x.m,c:x.c,from:x.m.from,day:x.m.day,headline:headline(x.m,x.c)}));
    const helpers={esc:e,art,hasArt:g.TLClubUI.hasArt||(()=>true),money:moneyText,cash:v=>g.TLManagerLife.money(Number(v)||0),date:W.date,shield,face,headline,report:dossier,player:id=>(W.pool||[]).find(x=>x.id===id)||null,bid:openBid,isTrial,trial:m=>isTrial(m)?trialTarget(s,m):null,briefing:m=>pressBriefing(s,m),standings:leagueRows};
    const payload={m:preview.m,c:preview.c,id:preview.id,awaits:pending(s,preview.m),actions:preview.m.pressConferenceId?'':mailActions(s,preview.m,preview.c,isTrial(preview.m)?trialTarget(s,preview.m):null),others};
    reader=g.TLInboxNewsroom?g.TLInboxNewsroom.render(s,payload,helpers):letter(s,preview);
  }
  const empty=all.length?`<div class="nws-empty"><b>Nothing in the bag</b><p>No posts match this queue.</p>${filtering?'<button type="button" data-post-reset>Clear the filter</button>':''}</div>`:'<div class="nws-empty"><b>No posts yet</b><p>The club writes to you as the week moves.</p></div>';
  return `<section class="org inbox nws-room${item?' reading':''}" data-skin="stitch"><header class="nws-bar"><div class="nws-bar-id"><h2>Inbox</h2><p>${all.length} dispatch${all.length===1?'':'es'}${filtering?` · ${messages.length} shown`:''}</p></div><span class="nws-bar-unread">${unreadCount} unread</span><div class="nws-bar-tools"><label class="nws-search"><input type="search" data-post="query" value="${e(u.query||'')}" placeholder="Search mail" aria-label="Search mail"></label><label class="nws-pick"><select data-post="order" aria-label="Sort mail">${options(['Newest first','Oldest first','Sender A, Z'],order)}</select></label></div></header>${queue}<div class="mail-layout"><aside class="inbox-message-column nws-feed"><div class="nws-feed-list inbox-message-list" data-tl-list data-tl-page-size="60">${listHtml||empty}</div></aside><article class="inbox-reader nws-reader">${bar}${preview&&!memoKind(rowKind(preview))?docket(s,preview.m,preview.c,rowKind(preview)):""}${reader}</article>${contextRail(s,all)}</div></section>`;}

const moneyText=v=>g.TLLuma?.inText(v)??v;
function trimHead(v){const t=String(v||'').trim();if(t.length<=96)return t;const cut=t.slice(0,96);const at=cut.lastIndexOf(' ');return (at>40?cut.slice(0,at):cut).replace(/[,;:.]$/,'')+'…';}
function headline(m,c){return moneyText(m.subject||(isTrial(m)?'Trial request · '+m.text.split(' replied to your ')[0]:null)||m.report?.title||trimHead(m.text.split(/(?<=[.!?])\s/)[0])||c[0]);}
function dossier(m){if(m.report)return m.report;if(m.kit||m.entry)return {facts:[['Club',m.club],['File by',W.date(m.end)]],body:[m.kit?'The list decides who can play in this competition. Compare your preferred side with the filed names, then check the players left out. A shirt change or an omission may need a personal conversation.':'League entry admits the club, not the individual players. Check the squad meets the entry requirements before submitting the application.']};return {facts:[],body:[]};}
function pressBriefing(s,m){const c=conferenceFor(s,m);if(!c)return '';const journalists=(c.questions||[]).map(q=>g.TLMediaConference?.byId?.[q.journalistId]).filter(Boolean),ctx=c.context||{};return `<section class="press-briefing"><header><div><span class="fm-kicker">PRESS ROOM · ${e(c.type||'PRE-MATCH')}</span><h3>Press conference briefing</h3><p>${e(c.title||'Media conference')} · ${journalists.length} journalists invited</p></div><span class="press-status">${pending(s,m)?'RESPONSE REQUIRED':'COMPLETED'}</span></header><div class="press-brief-grid"><div><span class="fm-kicker">LIKELY TALKING POINTS</span><ul>${(c.questions||[]).slice(0,3).map(q=>`<li>${e(q.prompt)}</li>`).join('')}</ul></div><div><span class="fm-kicker">JOURNALISTS IN ATTENDANCE</span><div class="press-journalists">${journalists.slice(0,4).map(j=>`<div><span class="journalist-avatar">${e(j.name.split(' ').map(x=>x[0]).join(''))}</span><span><b>${e(j.name)}</b><small>${e(j.publication)}</small></span></div>`).join('')}</div></div><div class="press-match-context"><span class="fm-kicker">MATCH PREVIEW</span><b>${e(ctx.opponent||ctx.upcoming||'Upcoming fixture')}</b><small>${ctx.score?`Last result ${e(ctx.score.join('·'))}`:'Preparation and selection remain under review.'}</small></div></div>${pending(s,m)?`<footer class="press-response-footer"><div><strong>Response Required</strong><small>Choose who represents the club at this press conference.</small></div><div class="press-response-actions"><button data-life="mediaMode">Attend Press Conference</button><button data-life="mediaDelegate" data-v="${e(c.id)}">Send Assistant</button><button data-life="mediaDelegate" data-v="${e(c.id)}">Delegate</button></div></footer>`:''}</section>`;}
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
  return `<div class="nws-docket" data-desk="${deskOf(k)}"><div><span>From</span><b>${e(m.from)}</b></div><div><span>To</span><b>${e(to)}</b></div><div><span>Received</span><b>${e(W.date(m.day))}</b><small>Week ${week}</small></div></div>`;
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
function contextRail(s,bag){
  const club=s.club?.name,panels=[];
  const money=v=>{try{return g.TLManagerLife&&g.TLManagerLife.money?g.TLManagerLife.money(Number(v)||0):moneyText(v);}catch(err){return moneyText(v);}};
  const count=v=>Array.isArray(v)?v.length:Object.keys(v||{}).length;
  const panel=(title,chip,body)=>`<section><h3><span>${e(title)}</span>${chip?`<i class="nws-chip">${e(chip)}</i>`:''}</h3>${body}</section>`;
  /* What the game says to do next, straight from the career guide. */
  let task=null;
  try{task=g.TLGuide&&g.TLGuide.decision?g.TLGuide.decision(s,g.TLCareerClock&&g.TLCareerClock.matchday):null;}catch(err){task=null;}
  const lg=club?leagueRows(s):null;
  if(club){
    const own=lg?lg.rows.find(r=>r.name===club):null;
    panels.push(panel('The club',own?`${esc0(own.rank)}${own.rank===1?'ST':own.rank===2?'ND':own.rank===3?'RD':'TH'}`:'',`<div class="nws-side-club">${shield(club)}<b>${e(club)}</b></div><dl><div><dt>Funds</dt><dd>${e(money(s.fund))}</dd></div><div><dt>Squad</dt><dd>${(s.roster||[]).length} players</dd></div><div><dt>Today</dt><dd>${e(W.date(s.day))}</dd></div></dl>`));
  }else{
    const home=String(s.profile?.circumstances?.home||'').trim();
    const district=String(s.profile?.district||s.profile?.place||'').trim();
    const rows=[['Cash',money(s.cash)],['Home',home?home.charAt(0).toUpperCase()+home.slice(1):''],['District',district],['Today',W.date(s.day)]].filter(r=>r[1]!==''&&r[1]!=null);
    if(rows.length)panels.push(panel('Your footing',money(s.cash),`<dl>${rows.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`));
  }
  if(task&&task[1]){
    panels.push(panel('Next step','READY',`<div class="nws-side-step"><b>${e(task[1])}</b><span>${e(task[2]||'')}</span></div>`));
  }
  const fx=club?nextFixture(s):null;
  if(fx){
    const home=fx.host===club,opp=home?fx.team:fx.host,gap=Number(fx.day)-s.day;
    panels.push(panel('Next fixture',gap<=0?'TODAY':`${gap}D`,`<div class="nws-side-fixture"><small>${home?'Home':'Away'}</small><b>${e(opp)}</b><span>${e(W.date(fx.day))}</span></div>`));
  }
  if(lg){
    const rowsShown=lg.rows.filter(r=>r.name===club||lg.rows.indexOf(r)<2).slice(0,3);
    panels.push(panel('League table',lg.nation,`<ol>${rowsShown.map(r=>`<li${r.name===club?' class="is-own"':''}><span>${esc0(r.rank)}</span><b>${e(r.name)}</b><em>${esc0(r.pts)}</em></li>`).join('')}</ol>`));
  }else if(!club){
    const sent=count(s.jobApplications)+count(s.applications),talks=(s.interviewQueue||[]).length,offers=count(s.approached);
    panels.push(sent||talks||offers
      ?panel('Job search',`${sent+talks+offers}`,`<dl><div><dt>Applied</dt><dd>${sent}</dd></div><div><dt>Interviews</dt><dd>${talks}</dd></div><div><dt>Offers</dt><dd>${offers}</dd></div></dl>`)
      :panel('Job search','','<p class="nws-side-note">Nothing sent yet. Vacancies appear on the Career desk.</p>'));
  }
  const ahead=comingUp(s);
  if(ahead.length){
    panels.push(panel('Coming up',`${ahead.length}`,`<ol class="nws-side-agenda">${ahead.map(x=>`<li><b>${e(x.title)}</b><span>${e(x.when)}</span></li>`).join('')}</ol>`));
  }
  /* The bag, by desk: what is actually in the post, counted from the mail. */
  if(bag&&bag.length){
    const by={};
    for(const x of bag){const k=deskOf((()=>{try{return g.TLInboxNewsroom?.kind?g.TLInboxNewsroom.kind(x.m,x.c,{isTrial}):'';}catch(err){return '';}})());by[k]=(by[k]||0)+1;}
    const name={office:'Club office',media:'Media',recruitment:'Recruitment',career:'Appointments',matchday:'Matchday'};
    const rows=Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div><dt>${e(name[k]||k)}</dt><dd>${n}</dd></div>`).join('');
    panels.push(panel('The bag',`${bag.length}`,`<dl>${rows}</dl>`));
  }
  if(!panels.length)return '';
  return `<aside class="nws-context" aria-label="Your club at a glance">${panels.join('')}</aside>`;
}
function mailActions(s,m,c,target){return `${m.offerClub&&pending(s,m)?`<button data-life="acceptJobOffer" data-v="${e(m.offerClub)}">Accept job offer</button><button data-life="declineJobOffer" data-v="${e(m.offerClub)}">Decline offer</button>`:''}${m.pressConferenceId&&pending(s,m)?['interested','measured','no-comment'].map((answer,i)=>`<button data-life="pressAnswer" data-v="${e(m.pressConferenceId)}|${answer}">${['Confirm interest','Give a measured reply','Decline to comment'][i]}</button>`).join(''):''}${m.playerId?`<button data-league-player="${e(m.playerId)}">Open player file</button>`:''}${m.kit&&s.club?.name===m.club?`<button data-kit-jump="${e(m.kit)}">Review ${e(m.kit)} list</button>`:c[0]==='Board interview'&&pending(s,m)?['budget','academy','promotion'].map(x=>`<button data-life="answer" data-v="${x}">Prioritise ${x}</button>`).join(''):c[3]==='social'?`<button data-mail-terrace="${e(target?.post.id||'')}" data-mail-applicant="${e(target?.app.id||'')}">${target?'Review '+e(target.app.name)+' on Terrace':'Open Terrace'}</button>`:c[3]&&!m.offerClub&&!m.pressConferenceId?go(c[3],c[4]):''}`;}
function letter(s,{m,c}){const report=dossier(m),target=isTrial(m)?trialTarget(s,m):null;return `<button class="mail-close" data-mail="list">All messages</button><header class="sender-bar">${senderImage(s,m,c)}<div><small>${e(c[2])}</small><strong>${e(m.from)}</strong></div><time>${W.date(m.day)}</time></header><div class="dispatch-paper"><small class="dispatch-slug">${e(c[2])}　/　 MANAGER’S COPY</small><h2>${e(headline(m,c))}</h2><div class="dispatch-columns"><div class="dispatch-story">${(m.report||m.preview)&&art(c[1])?`<figure class="dispatch-photo">${art(c[1])}</figure>`:''}<p>${e(moneyText(m.text))}</p>${(report.body||[]).map(text=>`<p>${e(moneyText(text))}</p>`).join('')}${m.pressConferenceId?pressBriefing(s,m):''}</div><aside class="dispatch-rail">${report.score?`<div class="report-score"><span>${shield(report.score.home)}${e(report.score.home)}</span><b>${e(report.score.line)}</b><span>${shield(report.score.away)}${e(report.score.away)}</span></div>`:''}<dl>${(report.facts?.length?report.facts:[['Desk',c[2]],['Received',W.date(m.day)],['Status',pending(s,m)?'Needs response':m.opened?'Read':'Unread']]).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(moneyText(v))}</dd></div>`).join('')}</dl>${report.star?`<small>PLAYER OF THE MATCH</small>${face(report.star.id||report.star.name)}<p><b>${e(report.star.name)}</b><br>${e(report.star.rating)} match rating</p>`:''}</aside></div></div><div class="dispatch-actions org-actions">${mailActions(s,m,c,target)}</div>`;}
g.TLOfficeOrganiser={calendar,inbox,classify,pending,trialTarget,ensureMailIds};})(window);
