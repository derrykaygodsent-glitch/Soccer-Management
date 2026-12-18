/* Civilian work is separate from football-board interviews and the original district contacts. */
(function(g){
  'use strict';
  const Data=g.TLEconomyData||require('./economy-data'), C=g.TLCurrency||require('./currency');
  const L=()=>g.TLDistrictLife||require('./district-life'), Work=()=>g.TLWorkLife||require('./work-life');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const globalSource='https://topsourceworldwide.com/insights/minimum-wage-by-country-2026/';
  const bls='https://www.bls.gov/news.release/archives/ocwage_04022025.htm';
  const ashe='https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours/datasets/occupation4digitsoc2010ashetable14';
  const monthly=(n,h=40,months=12)=>n*months/(h*52);
  // Local-currency hourly references; where there is no nationwide minimum, use the labeled regional/sector reference.
  const reference={
    England:[12.71,'UK 21+ National Living Wage, Apr 2026','https://www.gov.uk/national-minimum-wage-rates'],
    'United States':[7.25,'Federal base minimum; state/local rules can differ','https://www.dol.gov/agencies/whd/minimum-wage'],
    France:[12.31,'French SMIC, Jun 2026'], Germany:[13.90,'German federal minimum, Jan 2026'],
    Netherlands:[14.99,'Dutch 21+ minimum, Jul 2026'], Portugal:[monthly(920,40,14),'€920 × 14 ÷ 2,080 hours, 2026'],
    Spain:[monthly(1221,40,14),'€1,221 × 14 ÷ 2,080 hours, 2026'],
    Italy:[monthly(1568.09,40,14),'Confcommercio retail level 6 reference, not a national floor','https://www.sindacato.it/ccnl/commercio-terziario-confcommercio'],
    Poland:[monthly(4806),'PLN 4,806 monthly ÷ 173.33 hours, 2026'],
    Turkey:[monthly(33030,45),'TRY 33,030 gross monthly, 45h/week basis, 2026'],
    Brazil:[7.37,'Federal hourly minimum, Jan 2026','https://wagetable.com/minimum-wage/world/'],
    Argentina:[398800/200,'Nov 2026 monthly minimum ÷ 200 hours'],
    Colombia:[monthly(1750905,42),'2026 monthly base excluding transport allowance, 42h/week basis','https://www.bakermckenzie.com/en/insight/publications/2026/01/colombia-adjusts-minimum-wage-and-transport-allowance'],
    Mexico:[315.04/8,'MXN 315.04 per day ÷ 8; general zone, 2026'],
    Japan:[1177,'2026 weighted prefectural average; not a nationwide legal rate'],
    'Saudi Arabia':[monthly(4000,48),'SAR 4,000 Nitaqat full-credit threshold, not a universal minimum','https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-281.html'],
    Ghana:[21.77/8,'GH¢21.77 per day ÷ 8, Jan 2026','https://www.playroll.com/minimum-wage/ghana'],
    Nigeria:[monthly(70000),'NGN 70,000 monthly ÷ 173.33 hours','https://wagetable.com/minimum-wage/world/'],
    Egypt:[monthly(7000,48),'Private sector EGP 7,000 monthly ÷ 208 hours','https://wagetable.com/minimum-wage/world/'],
    Kenya:[monthly(18047.4,52),'Large-city general labourer, May 2026, before housing allowance'],
  };
  const sectors={food:['Food & hospitality','cafe',4,19],retail:['Retail & hotels','market',4,17],logistics:['Logistics & transport','market',5,25],admin:['Office & business','office',4,16],trades:['Building & repair','ground',6,30],industry:['Manufacturing','market',6,28],outdoors:['Agriculture & grounds','ground',5,25],services:['Personal & local services','cafe',4,20],technology:['Technology','office',4,16],creative:['Media, arts & design','office',5,21],community:['Education & care support','office',4,20]};
  const aliases={
    Ghana:[['mobile-money','Mobile money kiosk attendant','41-2011'],['cocoa-nursery','Cocoa nursery worker','45-2092'],['kente-weaving','Kente workshop assistant','51-6031']],
    England:[['match-steward','Matchday steward','39-3031'],['pub-staff','Pub bar staff','35-3011']],
    'United States':[['ballpark-concessions','Ballpark concessions attendant','35-3023'],['diner','Diner line cook','35-2014']],
    France:[['boulangerie','Boulangerie baker','51-3011'],['vineyard','Vineyard worker','45-2092']],
    Spain:[['tapas','Tapas bar server','35-3031'],['olive-grower','Olive grove worker','45-2092']],
    Germany:[['baeckerei','Bäckerei counter assistant','35-3023'],['autowerkstatt','Auto workshop technician','49-3023']],
    Netherlands:[['greenhouse','Greenhouse grower assistant','45-2092'],['fietsenmaker','Bicycle workshop mechanic','49-3091']],
    Italy:[['trattoria','Trattoria cook','35-2014'],['atelier','Leather atelier sewing operator','51-6031']],
    Portugal:[['pastelaria','Pastelaria counter assistant','35-3023'],['douro','Vineyard hand','45-2092']],
    Poland:[['pierogi','Pierogi kitchen assistant','35-2021'],['cnc','CNC workshop operator','51-9161']],
    Turkey:[['tea','Tea garden server','35-3031'],['textiles','Textile sewing operator','51-6031']],
    Brazil:[['padaria','Padaria baker','51-3011'],['coffee-harvest','Coffee farm worker','45-2092']],
    Argentina:[['parrilla','Parrilla grill cook','35-2014'],['malbec','Vineyard worker','45-2092']],
    Colombia:[['coffee-grader','Coffee bean grader','45-2041'],['flower-packer','Flower export packer','53-7064']],
    Mexico:[['taqueria','Taquería cook','35-2014'],['assembly','Assembly plant operative','51-2028']],
    Japan:[['konbini','Konbini retail assistant','41-2031'],['bento','Bento kitchen assistant','35-2021']],
    'Saudi Arabia':[['dates','Date palm farm worker','45-2092'],['hotel','Hotel guest-services clerk','43-4081']],
    Nigeria:[['market-stock','Market stock assistant','53-7065'],['tailor','Tailoring workshop operator','51-6031']],
    Egypt:[['bazaar','Bazaar sales assistant','41-2031'],['museum-guide','Museum visitor guide','39-7010']],
    Kenya:[['tea-grader','Tea leaf grader','45-2041'],['safari-office','Safari bookings clerk','41-3041']],
  };
  const ghRoot='https://wageindicator.org/en-gh/work-in-ghana/jobs-and-pay/ghana-';
  const gh={
    '41-2011':[1540,5272,'cashiers-and-ticket-clerks'], '41-2031':[1874,6674,'shop-sales-assistants'],
    '15-1252':[3054,9371,'software-developers'],
    '15-1253':[3076,9019,'software-and-applications-developers-and-analysts-all-other'],
  };
  const uk={'41-2031':25056,'41-2011':24622,'37-2011':24130,'15-1252':56914,'15-1212':54647,'35-1011':30010,'35-2021':22886,'51-6011':23331,'53-7061':26598};
  const rows=Object.entries(Data.roles).flatMap(([sector, list])=>list.map(([id,title,usd])=>({id,title,sector,usd})));
  const byId=new Map(rows.map(j=>[j.id,j]));
  const round=(n,d)=>Math.round(n*d)/d;
  function wage(nation, job) {
    const [base, anchor, source=globalSource]=reference[nation];
    const ghPay=nation==='Ghana'&&gh[job.id];
    if(ghPay&&!job.local){const [lo,hi,slug]=ghPay;return {hour:round(monthly((lo+hi)/2),100),label:'Net benchmark · entry-range midpoint',detail:`WageIndicator 2026: entry net ${C.local(lo,nation)}–${C.local(hi,nation)} / month, at 40h/week. The game uses the midpoint.`,source:ghRoot+slug+'/'};}
    if(nation==='England'&&uk[job.id]&&!job.local){const med=monthly(uk[job.id],40,1);return {hour:round(Math.max(base,med),100),label:'UK earnings benchmark · hourly equivalent',detail:'ONS ASHE 2025 full-time gross median ÷ 2,080 hours; game rate uses the 2026 adult floor if higher.',source:ashe};}
    if(nation==='United States'&&!job.local)return {hour:job.usd,label:'Published US hourly median',detail:'BLS OEWS May 2024, national gross straight-time median; not a particular employer’s offer.',source:bls};
    if(nation==='United States')return {hour:job.usd,label:'US occupation proxy',detail:`BLS OEWS May 2024 median for the comparable occupation ${job.id}; local role is a game variant.`,source:bls};
    const pivot=nation==='Ghana'?monthly(1540):base*1.08;
    const hour=round(Math.max(base, pivot*(job.usd/16)**.8),100);
    return {hour,label:'Modelled local rate',detail:`Game estimate using ${anchor} and relative BLS occupational pay; not an observed local salary.`,source};
  }
  const cache=new Map();
  function listings(nation) {
    if(!Object.hasOwn(reference,nation))return [];
    if(!cache.has(nation)) {
      const local=aliases[nation].map(([key,title,id])=>({...byId.get(id),id,title,local:key}));
      cache.set(nation,[...local,...rows].map(j=>{
        const [,place,hours,energy]=sectors[j.sector], know=j.usd>=34?48:j.usd>=24?16:0;
        return {...j,...wage(nation,j),offerId:j.local||j.id,nation,place,hours,energy,know};
      }));
    }
    return cache.get(nation);
  }
  const file=s=>s.civilianWork||{hours:{},earned:0,carry:0,history:[]};
  const exp=(s,j)=>(file(s).hours?.[j.sector]||0)+(j.sector==='community'&&['Community coach','Former footballer'].includes(s.profile.job)?16:0)+(j.sector==='technology'&&/tech|software/i.test(s.profile.job)?48:0);
  function quote(s,j) {
    const d=L().state(s), f=file(s);
    const trip=d.place===j.place?{hours:0,fare:0,energy:0}:L().route(s,j.place);
    const start=Math.max(8,d.hour+trip.hours), end=start+j.hours, energy=trip.energy+j.energy;
    const next=(s.appointments||[]).filter(p=>p.day===s.day).sort((a,b)=>a.hour-b.hour)[0];
    const dest=next&&(g.TLOfficePlanner||require('./office-planner')).option(next.id)?.place;
    const leave=dest&&dest!==j.place?L().route({...s,districtLife:{...d,place:j.place}},dest).hours:0;
    const why=s.legacy?.exit?'Civilian work is unavailable after retirement.':s.legacy?.until>s.day?'Rest until your recovery break ends.':
      s.trip||['booked','travelling'].includes(s.founderTravel?.status)?'You are away from the local job market.':s.leagueSession?'Finish the active match first.':
      f.lastDay===s.day?'You already worked a market shift today.':exp(s,j)<j.know?`Requires ${j.know} hours in this sector (${exp(s,j)} logged).`:
      next&&end+leave>next.hour?'This shift and travel would conflict with a diary booking.':end>20?'Too late to complete this shift today.':
      d.energy<energy?`Needs ${energy} energy including travel.`:s.cash<trip.fare?'Your wallet cannot cover the fare.':'';
    return {trip,start,end,energy,why};
  }
  function find(s,v){
    const [nation,id]=String(v).split('|');
    const row=nation===s.profile.nation&&listings(nation).find(r=>r.offerId===id);
    if(!row)throw Error('Choose a job in your current country.');
    return row;
  }
  function work(s,v) {
    const row=find(s,v), {nation}=row, post=file(s).post;
    const j=post?.nation===nation&&post.id===row.offerId?{...row,hour:post.hour,hours:post.hours}:row;
    const q=quote(s,j);
    if(q.why)throw Error(q.why);
    const d=s.districtLife||={...L().state(s)}, f=s.civilianWork||=file(s);
    if(q.trip.hours)L().act(s,'districtTravel',j.place);
    d.hour=q.end;d.energy-=j.energy;
    // The original ledger stores whole pounds. Carry sub-unit earnings forward instead of rounding up each shift.
    const credited=(f.carry||0)+Math.round(j.hour*j.hours/C.rate(nation)*10000), paid=Math.floor(credited/10000);
    s.cash+=paid;f.carry=credited%10000;f.earned=(f.earned||0)+paid;f.lastDay=s.day;
    (f.hours||={})[j.sector]=(f.hours[j.sector]||0)+j.hours;
    (f.history||=[]).unshift({id:j.offerId,nation,title:j.title,day:s.day,hours:j.hours,hour:j.hour,paid});f.history.length=Math.min(24,f.history.length);
    s.activity=`${j.title} · earned ${C.local(j.hour*j.hours,nation,2)} before travel${q.trip.fare?' · fare '+C.format(q.trip.fare,nation):''}.`;
    Work().shift(s,{title:j.title,place:j.place,trust:Work().shiftTrust(j),cash:paid,energy:q.energy,hours:j.hours,applyTrust:true});
  }
  function career(s,cmd,v){
    const f=s.civilianWork||=file(s), here=s.profile.nation;
    const countryPost=f.post?.nation===here?f.post:null, pending=f.application?.nation===here?f.application:null;
    if(cmd==='civilianLeave'){
      if(!f.post&&!f.application)throw Error('You have no active post or application.');
      delete f.post;delete f.application;s.activity='Your civilian post or application was closed.';return;
    }
    if(s.trip||['booked','travelling'].includes(s.founderTravel?.status))throw Error('Return to the local district first.');
    if(cmd==='civilianAccept'){
      if(!pending||s.day<pending.due||countryPost)throw Error('There is no ready job offer here.');
      f.post={...pending,since:s.day};delete f.application;s.activity=`Hired as ${f.post.title}. Work shifts to earn the agreed hourly pay.`;return;
    }
    const j=find(s,v);
    if(countryPost||pending)throw Error('Close your existing civilian post or application first.');
    if(exp(s,j)<j.know)throw Error('Build the listed sector experience before applying.');
    delete f.post;
    f.application={id:j.offerId,nation:here,title:j.title,hour:j.hour,hours:j.hours,due:s.day+2};
    s.activity=`Applied for a regular post: ${j.title}. Review the offer in two in-game days.`;
  }
  function morning(s){
    const f=s.civilianWork;
    if(!f)return;
    if(f.post&&f.post.nation!==s.profile.nation)delete f.post;
    if(f.application&&f.application.nation!==s.profile.nation)delete f.application;
    const a=f.application;
    if(a&&!a.notified&&s.day>=a.due){
      a.notified=true;s.mail.unshift({day:s.day,from:'Civilian job market',topic:'work',text:`${a.title}: your offer is ready. Open the Job Market to review and accept it.`});
    }
  }
  const size=7, init={nation:'',query:'',sector:'',sort:'featured',ready:false,page:0,selected:'',filtersOpen:false};
  let view={...init};
  const reset=()=>{view={...init};};
  const paths={case:'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 11v3h4v-3',search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',food:'M6 3v7 M3 3v4a3 3 0 0 0 6 0V3 M6 10v11 M17 3c-3 3-4 6-4 10h4V3z M17 13v8',retail:'M3 8h18l-2 13H5L3 8z M8 10V6a4 4 0 0 1 8 0v4',logistics:'M2 5h13v12H2z M15 9h4l3 4v4h-7 M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',trades:'M15 7l4-4a5 5 0 0 1-6 7L5 20a2 2 0 0 1-3-3l10-8a5 5 0 0 1 7-6',industry:'M3 21V9l6 4V9l6 4V6h5l1 15z M6 17h2 M11 17h2 M16 17h2',outdoors:'M12 21v-8 M12 15C2 15 3 6 3 6c7 0 9 4 9 9Z M12 13c0-7 3-10 9-10 0 7-3 10-9 10Z',services:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',technology:'M3 4h18v13H3z M8 21h8 M12 17v4 M10 8l-3 3 3 3 M14 8l3 3-3 3',creative:'M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M15 8h2',community:'M12 21 3 12a5 5 0 0 1 9-5 5 5 0 0 1 9 5z'};
  const icon=key=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]||paths.case}"/></svg>`;
  const time=n=>String(n).padStart(2,'0')+':00';
  const options=(values,selected)=>Object.entries(values).map(([k,name])=>`<option value="${esc(k)}"${k===selected?' selected':''}>${esc(name)}</option>`).join('');
  function jobs(s,nation){
    const local=nation===s.profile.nation, f=file(s), tokens=view.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const result=listings(nation).filter(j=>(!view.sector||j.sector===view.sector)&&tokens.every(token=>(j.title+' '+sectors[j.sector][0]+' '+j.id).toLowerCase().includes(token))).map(j=>{
      const post=f.post?.nation===nation&&f.post.id===j.offerId?f.post:null;
      const role=post?{...j,hour:post.hour,hours:post.hours}:j, q=local?quote(s,role):null;
      const need=exp(s,j)<j.know, ready=local&&!q.why;
      return {j:role,post,q,need,ready,local,apply:local&&!need&&!s.legacy?.exit&&!s.trip&&!['booked','travelling'].includes(s.founderTravel?.status)&&f.post?.nation!==nation&&f.application?.nation!==nation};
    }).filter(item=>!view.ready||!local||item.ready);
    if(view.sort==='high')result.sort((a,b)=>b.j.hour-a.j.hour||a.j.title.localeCompare(b.j.title));
    else if(view.sort==='low')result.sort((a,b)=>a.j.hour-b.j.hour||a.j.title.localeCompare(b.j.title));
    else if(view.sort==='entry')result.sort((a,b)=>a.j.know-b.j.know);
    else if(local)result.sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.need)-Number(b.need));
    return result;
  }
  const badge=({local,need,ready,post})=>ready?'Available today':!local?'Browse only':need?'Experience needed':post?'Your regular post':'Unavailable today';
  const rate=j=>`${C.local(j.hour,j.nation,2)} <span>/ hr</span>`;
  function listing(item){
    const {j,post,local,need,q,ready,apply}=item;
    const v=esc(j.nation+'|'+j.offerId);
    return `<aside class="jm-detail" id="jm-job-detail" aria-label="Listing: ${esc(j.title)}" tabindex="-1"><div class="jm-detail-top"><span class="jm-mark" data-sector="${j.sector}">${icon(j.sector)}</span><button class="jm-close" type="button" data-jm-close aria-label="Close listing">×</button></div><small>${esc(sectors[j.sector][0])} · ${esc(j.nation)}</small><h4>${esc(j.title)}</h4><strong class="jm-detail-rate">${rate(j)}</strong><div class="jm-terms"><span><small>Shift</small><b>${j.hours} hours</b></span><span><small>Experience</small><b>${j.know?`${j.know} sector hours`:'None required'}</b></span>${q?`<span><small>Location</small><b>${esc(L().places[j.place][0])}</b></span><span><small>Commute &amp; effort</small><b>${q.energy} energy · ${q.trip.fare?C.format(q.trip.fare,j.nation)+' fare':'no fare'}</b></span><span><small>Local trust</small><b>+${Work().shiftTrust(j)} per shift, up to the cap</b></span>`:''}</div>${ready?`<button type="button" class="jm-primary" data-life="civilianShift" data-v="${v}">Work ${time(q.start)}–${time(q.end)} · ${C.local(j.hour*j.hours,j.nation,2)}</button>`:`<p class="jm-unavailable">${esc(local?q.why:'You can browse jobs here; work is only available in your current country.')}</p>`}${apply?`<button type="button" class="jm-secondary" data-life="civilianApply" data-v="${v}">Apply for regular post</button>`:''}${need&&local?'<p class="jm-unavailable">Build sector experience by working an entry-level shift.</p>':''}<div class="jm-source"><b>${post?'Agreed rate · your regular post':esc(j.label)}</b><p>${esc(j.detail)} <a href="${j.source}" target="_blank" rel="noopener noreferrer">View reference</a></p></div></aside>`;
  }
  function results(s){
    const nation=view.nation||s.profile.nation, local=nation===s.profile.nation, list=jobs(s,nation), pages=Math.max(1,Math.ceil(list.length/size)), page=Math.min(view.page,pages-1), rows=list.slice(page*size,(page+1)*size);
    const focused=rows.find(({j})=>j.offerId===view.selected);
    return `<div class="jm-results-top"><p class="wm-results" role="status">${list.length} ${list.length===1?'occupation':'occupations'} · ${esc(nation)}${!local?' · Browse only':''}</p>${list.length>size?`<small>${page*size+1}–${page*size+rows.length} of ${list.length}</small>`:''}</div><div class="jm-browser" style="--jm-rows:${rows.length||1}">${rows.map(item=>{
      const {j,ready,need}=item, selected=item===focused;
      return `<button type="button" class="jm-listing" data-jm-listing="${esc(j.offerId)}" aria-expanded="${selected}"${selected?' aria-controls="jm-job-detail"':''}><span class="jm-mark" data-sector="${j.sector}">${icon(j.sector)}</span><span class="jm-name"><b>${esc(j.title)}</b><small>${esc(sectors[j.sector][0])} · ${j.hours}h shift</small></span><span class="jm-earn"><b>${rate(j)}</b><small class="jm-badge ${ready?'is-ready':need&&local?'is-locked':''}">${badge(item)}</small></span></button>${selected?listing(item):''}`;
    }).join('')||'<div class="jm-empty"><b>No matching jobs</b><p>Try another title, sector or country.</p><button type="button" data-jm-clear>Clear filters</button></div>'}${!focused&&rows.length?`<aside class="jm-detail jm-placeholder"><span class="jm-mark">${icon('case')}</span><h4>Find your next shift</h4><p>Select a listing to see its hours, requirements and pay source, then decide whether to work or apply.</p></aside>`:''}</div>${pages>1?`<nav class="wm-pager jm-pager" aria-label="Job result pages"><button type="button" data-wm-job-page="${page-1}" ${page===0?'disabled':''}>Previous</button><span>${page+1} of ${pages}</span><button type="button" data-wm-job-page="${page+1}" ${page+1===pages?'disabled':''}>Next</button></nav>`:''}`;
  }
  function status(s,f){
    const home=s.profile.nation;
    if(f.post?.nation===home){
      const p=f.post,j=listings(home).find(j=>j.offerId===p.id),q=j?quote(s,{...j,hours:p.hours}):null;
      return `<article class="wm-post"><h4>Your regular post · ${esc(p.title)}</h4><p>${C.local(p.hour,home,2)}/hr · ${p.hours}h shifts. You are paid when you work, not just for holding the post.</p>${q&&!q.why?`<button type="button" data-life="civilianShift" data-v="${esc(home+'|'+p.id)}">Work your regular shift</button>`:`<p>${esc(q?.why||'This role is no longer listed.')}</p>`} <button type="button" class="wm-quiet" data-life="civilianLeave">Resign from post</button></article>`;
    }
    if(f.application?.nation===home){
      const a=f.application;
      return `<article class="wm-post"><h4>${s.day<a.due?'Application pending':'Offer ready'} · ${esc(a.title)}</h4><p>${C.local(a.hour,home,2)}/hr · ${a.hours}h shifts${s.day<a.due?' · review on '+esc(g.TLManagerLife.date(a.due)):''}.</p>${s.day>=a.due?'<button type="button" data-life="civilianAccept">Accept regular post</button> ':''}<button type="button" class="wm-quiet" data-life="civilianLeave">Withdraw application</button></article>`;
    }
    return '';
  }
  function record(s){
    const f=file(s), history=Work().read(s).recent, hours=Object.values(f.hours).reduce((a,b)=>a+b,0);
    return `<section class="jm-record" aria-label="My work"><header class="jm-lane-heading"><small>PERSONAL JOURNAL</small><h3>My work</h3><p>See who you met, what you earned and what your choices set in motion.</p></header>${status(s,f)||''}${Work().render(s)}<section class="jm-shift-history"><h4>Shift history · ${hours} civilian hours</h4>${history.length?`<ul>${history.slice(0,10).map(r=>`<li><div><b>${esc(r.title)}</b><span>${esc(r.nation)} · ${r.hours}h · ${r.energy} energy · ${r.trust>0?'+':''}${r.trust} trust</span></div><strong>+${C.format(r.cash,s.profile.nation)}</strong></li>`).join('')}</ul>`:f.history.length?`<ul>${f.history.slice(0,10).map(r=>`<li><b>${esc(r.title)}</b><span>${esc(r.nation)} · ${r.hours}h · ${C.local(r.hour,r.nation,2)}/hr</span></li>`).join('')}</ul>`:'<p>Your completed shifts will appear here.</p>'}</section></section>`;
  }
  function recordTag(s){
    const f=file(s), a=f.application;
    const b=Work().read(s);return b.offer?'New offer':a?.nation===s.profile.nation?(s.day>=a.due?'Offer ready':'Pending'):f.post?.nation===s.profile.nation?'In post':b.people.some(p=>!p.connected&&p.nation===s.profile.nation)?'New contact':'';
  }
  function render(s){
    return `<section class="jm-board" aria-label="Civilian jobs" data-filters-open="${view.filtersOpen}"><div class="jm-search"><label class="jm-query">Find a job<span>${icon('search')}<input type="search" data-wm-job="query" maxlength="80" placeholder="Try baker or technician" value="${esc(view.query)}"></span></label><button class="jm-filter-toggle" type="button" aria-expanded="${view.filtersOpen}" aria-controls="jm-filters" data-jm-filters>Filters</button><div class="jm-filters" id="jm-filters"><label>Country<select data-wm-job="nation">${options(Object.fromEntries(Object.keys(reference).sort().map(n=>[n,n])),view.nation||s.profile.nation)}</select></label><label>Sector<select data-wm-job="sector">${options({'':'All sectors',...Object.fromEntries(Object.entries(sectors).map(([k,v])=>[k,v[0]]))},view.sector)}</select></label><label>Sort<select data-wm-job="sort">${options({featured:'Recommended',entry:'Entry level first',high:'Highest hourly pay',low:'Lowest hourly pay'},view.sort)}</select></label><label class="jm-check"><input type="checkbox" data-wm-job="ready" ${view.ready?'checked':''} ${view.nation&&view.nation!==s.profile.nation?'disabled':''}>Available today only</label></div></div><div data-wm-job-results>${results(s)}</div></section>`;
  }
  function bind(root, getCareer){
    const redraw=el=>{const target=el.closest('.jm-board')?.querySelector('[data-wm-job-results]');if(target)target.innerHTML=results(getCareer());return target;};
    const filter=e=>{const k=e.target.dataset?.wmJob;if(!['query','nation','sector','sort','ready'].includes(k))return;
      view[k]=k==='ready'?e.target.checked:e.target.value;
      if(k==='nation'){view.ready=false;const checkbox=e.target.closest('.jm-board').querySelector('[data-wm-job="ready"]');checkbox.checked=false;checkbox.disabled=view.nation!==getCareer().profile.nation;}
      view.page=0;view.selected='';
      redraw(e.target);
    };
    root.addEventListener('input',e=>{if(e.target.matches('input[type="search"][data-wm-job]'))filter(e);});
    root.addEventListener('change',e=>{if(e.target.matches('select[data-wm-job],input[type="checkbox"][data-wm-job]'))filter(e);});
    function close(el){const id=view.selected;view.selected='';redraw(el)?.querySelector(`[data-jm-listing="${id}"]`)?.focus();}
    root.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.closest('.jm-detail[id]')){e.preventDefault();close(e.target);}});
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-wm-job-page],[data-jm-listing],[data-jm-close],[data-jm-clear],[data-jm-filters]');if(!b)return;
      if(b.hasAttribute('data-jm-filters')){view.filtersOpen=!view.filtersOpen;b.closest('.jm-board').dataset.filtersOpen=view.filtersOpen;b.setAttribute('aria-expanded',view.filtersOpen);}
      else if(b.hasAttribute('data-jm-listing')){
        if(view.selected===b.dataset.jmListing){close(b);return;}
        view.selected=b.dataset.jmListing;redraw(b)?.querySelector('#jm-job-detail')?.focus();
      }else if(b.hasAttribute('data-jm-close'))close(b);
      else if(b.hasAttribute('data-jm-clear')){
        const board=b.closest('.jm-board');Object.assign(view,{query:'',sector:'',ready:false,page:0,selected:''});
        board.querySelector('[data-wm-job="query"]').value='';board.querySelector('[data-wm-job="sector"]').value='';board.querySelector('[data-wm-job="ready"]').checked=false;
        redraw(b);board.querySelector('[data-wm-job="query"]').focus();
      }else{view.page=+b.dataset.wmJobPage;view.selected='';const p=redraw(b)?.querySelector('.wm-results');if(p){p.tabIndex=-1;p.focus();}}
    });
  }
  const api={work,career,morning,listings,quote,render,record,recordTag,bind,reset,reference,icon};g.TLCivilianJobs=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
