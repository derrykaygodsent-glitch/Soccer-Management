/* Civilian work is separate from football-board interviews and the original district contacts. */
(function(g){
  'use strict';
  const Data=g.TLEconomyData||require('./economy-data'), C=g.TLCurrency||require('./currency');
  const L=()=>g.TLDistrictLife||require('./district-life');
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
      a.notified=true;s.mail.unshift({day:s.day,from:'Civilian job market',text:`${a.title}: your offer is ready. Open the Job Market to review and accept it.`});
    }
  }
  const size=12, init={nation:'',query:'',sector:'',sort:'featured',page:0};
  let view={...init};
  const reset=()=>{view={...init};};
  function jobs(s,nation,filter=view){
    const tokens=filter.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const result=listings(nation).filter(j=>(!filter.sector||j.sector===filter.sector)&&tokens.every(token=>(j.title+' '+sectors[j.sector][0]+' '+j.id).toLowerCase().includes(token)));
    if(filter.sort==='high')result.sort((a,b)=>b.hour-a.hour||a.title.localeCompare(b.title));
    if(filter.sort==='low')result.sort((a,b)=>a.hour-b.hour||a.title.localeCompare(b.title));
    if(filter.sort==='entry')result.sort((a,b)=>a.know-b.know);
    return result;
  }
  const time=n=>String(n).padStart(2,'0')+':00';
  function results(s){
    const nation=view.nation||s.profile.nation, local=nation===s.profile.nation, list=jobs(s,nation), pages=Math.max(1,Math.ceil(list.length/size)), page=Math.min(view.page,pages-1);
    return `<p class="wm-results" role="status">${list.length} ${list.length===1?'occupation':'occupations'} · ${esc(nation)}${!local?' · Browse only until you relocate':''}</p><div class="wm-grid">${list.slice(page*size,(page+1)*size).map(j=>{
      const f=file(s), active=f.post?.nation===nation&&f.post.id===j.offerId, rate=active?f.post.hour:j.hour, apply=local&&!s.legacy?.exit&&!s.trip&&!['booked','travelling'].includes(s.founderTravel?.status)&&f.post?.nation!==nation&&f.application?.nation!==nation&&exp(s,j)>=j.know;
      const q=quote(s,j), why=!local?'Work is only available in your current country.':q.why;
      return `<article class="wm-card"><small>${esc(sectors[j.sector][0])}${j.local?' · Local example':''}</small><h4>${esc(j.title)}</h4><b class="wm-price">${C.local(rate,nation,2)}<span> / hr</span></b><p>${active?'Agreed rate · your regular post':esc(j.label)} · ${j.hours}h shift</p><details open><summary>Pay source &amp; shift details</summary><p>${esc(j.detail)} <a href="${j.source}" target="_blank" rel="noopener noreferrer">Source</a></p><p>${j.know?`${j.know} hours of in-game sector experience.`:'No experience required.'}${local?` ${esc(L().places[j.place][0])} · ${q.energy} energy${q.trip.fare?' · '+C.format(q.trip.fare,nation)+' fare':''}.`:''}</p></details>${why?`<p class="wm-block">${esc(why)}</p>`:`<button type="button" data-life="civilianShift" data-v="${esc(nation+'|'+j.offerId)}">Work ${time(q.start)}–${time(q.end)} · ${C.local(rate*j.hours,nation,2)}</button>`}${apply?`<button type="button" class="wm-quiet" data-life="civilianApply" data-v="${esc(nation+'|'+j.offerId)}">Apply for regular post</button>`:''}</article>`;
    }).join('')||'<p>No matching occupations. Try a broader search.</p>'}</div>${pages>1?`<nav class="wm-pager" aria-label="Job result pages"><button type="button" data-wm-job-page="${page-1}" ${page===0?'disabled':''}>Previous</button><span>${page+1} / ${pages}</span><button type="button" data-wm-job-page="${page+1}" ${page+1===pages?'disabled':''}>Next</button></nav>`:''}`;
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
  function render(s){
    const f=file(s), opts=(values,selected)=>Object.entries(values).map(([k,name])=>`<option value="${esc(k)}"${k===selected?' selected':''}>${esc(name)}</option>`).join('');
    return `<section class="world-market wm-jobs" aria-label="Civilian jobs"><header><small>LOCAL EMPLOYMENT</small><h3>Civilian jobs</h3><p>Browse real occupations in 20 countries. Work one shift a day in your current country. More roles open as you build experience in each sector. Apply for a regular post or work a shift without committing.</p></header>${status(s,f)}<div class="wm-controls"><label>Country<select data-wm-job="nation">${opts(Object.fromEntries(Object.keys(reference).sort().map(n=>[n,n])),view.nation||s.profile.nation)}</select></label><label>Find a job<input type="search" data-wm-job="query" maxlength="80" placeholder="e.g. baker or technician" value="${esc(view.query)}"></label><label>Sector<select data-wm-job="sector">${opts({'':'All sectors',...Object.fromEntries(Object.entries(sectors).map(([k,v])=>[k,v[0]]))},view.sector)}</select></label><label>Sort<select data-wm-job="sort">${opts({featured:'Local examples first',entry:'Entry level first',high:'Highest hourly pay',low:'Lowest hourly pay'},view.sort)}</select></label></div><div data-wm-job-results>${results(s)}</div>${f.history.length?`<details open class="wm-history"><summary>Work history · ${Object.values(f.hours).reduce((a,b)=>a+b,0)} hours</summary>${f.history.slice(0,7).map(r=>`<p>${esc(r.title)} · ${esc(r.nation)} · ${r.hours}h · ${C.local(r.hour,r.nation,2)}/hr</p>`).join('')}</details>`:''}<p class="wm-method">Wages are dated benchmarks or labelled estimates, not live vacancies or legal guidance. The wallet carries fractions of its accounting unit to the next payday.</p></section>`;
  }
  function bind(root, getCareer){
    const update=(el,focus=false)=>{const target=el.closest('.wm-jobs')?.querySelector('[data-wm-job-results]');if(!target)return;target.innerHTML=results(getCareer());if(focus){const p=target.querySelector('.wm-results');p.tabIndex=-1;p.focus();}};
    const filter=e=>{const k=e.target.dataset?.wmJob;if(!Object.hasOwn(init,k)||k==='page')return;view[k]=e.target.value;view.page=0;update(e.target);};
    root.addEventListener('input',e=>{if(e.target.matches('input[data-wm-job]'))filter(e);});
    root.addEventListener('change',e=>{if(e.target.matches('select[data-wm-job]'))filter(e);});
    root.addEventListener('click',e=>{const b=e.target.closest('[data-wm-job-page]');if(b){view.page=+b.dataset.wmJobPage;update(b,true);}});
  }
  const api={work,career,morning,listings,quote,render,bind,reset,reference};g.TLCivilianJobs=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
