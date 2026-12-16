/* Private wellbeing; only a public departure belongs on the Wire. */
(function(g){'use strict';const D=g.TLData||require('./data'),District=g.TLDistrictLife||require('./district-life'),B=g.TLTechnical||require('./technical-area');const fresh=()=>({status:'Active',strain:0,until:0,history:[],mortality:false});const read=s=>s.legacy||fresh(),get=s=>s.legacy||=fresh();
const written=d=>{const iso=typeof d==='number'?new Date(Date.UTC(2026,6,1+d)).toISOString().slice(0,10):String(d),t=new Date(iso+'T12:00:00Z');return Number.isNaN(t.getTime())?iso:t.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};
/* The profile's age is the age on the day the career opens; the world then counts the years since. */
function age(s){return (s.profile.age||28)+Math.floor(Math.max(0,s.day-(s.startDay??0))/365);}
function message(s,l,text){l.history.unshift({day:s.day,text});l.history.length=Math.min(l.history.length,80);s.mail.unshift({day:s.day,from:'Career office',topic:'legacy',text});}
function retire(s){const l=get(s);if(l.status!=='Active'||s.practice||s.leagueSession||s.draft||s.interview||s.plans.some(p=>['decision','application'].includes(p.kind)))throw Error('Finish any open match, interview or licence application before retiring.');l.status='Retired';if(s.civilianWork){delete s.civilianWork.post;delete s.civilianWork.application;}l.exit={day:s.day,age:age(s),club:s.club?.name||null,owner:!!s.club?.owner,players:s.roster.length,staff:s.staff.length,practice:(s.practices||[]).length,seasons:(s.seasonBook||[]).length,contacts:Object.keys(s.people||{}).length};if(s.club)B.record(s,s.club.name,null,'Retired from management');s.plans=s.plans.filter(p=>!['reply','training','foundersMeeting','director'].includes(p.kind)&&!(p.kind==='diary'&&p.id==='shift'));message(s,l,'Retired from football management. Your family and the football calendar continue.');}
/* A career can end without the manager choosing it. The household is the survival family's
   loss condition; the record keeps the reason so a load reads the same story. */
function collapse(s,reason){const l=get(s);if(l.status!=='Active')return false;l.status='Retired';if(s.civilianWork){delete s.civilianWork.post;delete s.civilianWork.application;}l.exit={day:s.day,age:age(s),club:s.club?.name||null,owner:!!s.club?.owner,players:s.roster.length,staff:s.staff.length,practice:(s.practices||[]).length,seasons:(s.seasonBook||[]).length,contacts:Object.keys(s.people||{}).length,collapsed:reason||'household'};if(s.club)B.record(s,s.club.name,null,'Left the game');s.plans=(s.plans||[]).filter(p=>!['application','decision','houseBill','mandate','foundersMeeting'].includes(p.kind)&&!(p.kind==='diary'&&p.id==='shift'));message(s,l,reason==='household'?'The household could not cover its bills three weeks running. The home has gone and the career with it; the world carries on around the manager you leave behind.':'The career has ended here.');return true;}
function morning(s){const l=get(s);if(l.status==='Memorial')return;const d=District.state(s),was=l.strain,rough=d.energy<30||d.hour>=21;l.strain=Math.max(0,Math.min(10,was+(rough?2:-1)));if(was<4&&l.strain>=4)message(s,l,'Several demanding days have caught up with you. Try an early finish or a quiet day at home.');if(l.strain>=7&&s.day>=l.until){l.until=s.day+3;l.strain=4;message(s,l,'You feel unwell. Work and touchline duties pause for three days. Rest at home or let fixtures simulate.');}else if(s.day===l.until)message(s,l,'Your recovery break has ended. Ease back into the week.');if(l.status==='Retired'&&l.mortality&&age(s)>=l.finalAge&&!l.farewell){l.farewell=s.day+30;message(s,l,'Later-life chapter: your family is gathering memories. The memorial chapter opens in 30 days unless you turn this option off.');}if(l.mortality&&l.farewell&&s.day>=l.farewell){l.status='Memorial';l.endDay=s.day;s.plans=s.plans.filter(p=>!['diary','promise','contactReview'].includes(p.kind));message(s,l,'Your manager has died in later life. Their record is preserved; Continue follows the world they leave behind.');}}
function guard(s,cmd){const l=read(s);if(l.status==='Memorial'&&cmd!=='advance')throw Error('This is a memorial save. Continue to follow the world.');if(l.status==='Retired'&&!['workDeal','assetBuy','assetSell','assetDrive','assetMoveIn','neighbourChoice','advance','legacyMortality','districtTravel','districtRest','houseText','houseScene','houseMeet','houseCommit','houseEnd','houseDeposit','houseBudget','homeMove','homeProperty','familyGrow','childSupport','family','date','bookDiary','mailAllRead'].includes(cmd))throw Error('You have retired from management. Your household and the world continue.');if(l.until>s.day&&['districtPractice','districtJob','train'].includes(cmd))throw Error('You are on a recovery break. Rest or advance the calendar.');}
function permission(s,v){const l=get(s);if(l.status!=='Retired')throw Error('Later-life chapters are available in retirement.');l.mortality=v==='on';l.finalAge=Math.max(age(s),82+D.seedFor(s.id+':later-life')%15);l.farewell=null;}
function render(s){
  const l=read(s),W=g.TLManagerLife,{art,esc:e}=g.TLClubUI,x=l.exit,d=District.state(s),retired=l.status!=='Active',memorial=l.status==='Memorial';
  const btn=(cmd,t,v='')=>`<button data-life="${cmd}" data-v="${v}">${t}</button>`;
  const seasons=(s.seasonBook||[]).length,practice=(s.practices||[]).length,contacts=Object.keys(s.people||{}).length,players=x?x.players:(s.roster||[]).length,staff=x?x.staff:(s.staff||[]).length;
  const state=memorial?'Memorial':retired?'Retired':l.until>s.day?'Recovering':l.strain>=7?'Unwell':l.strain>=4?'Under strain':'Fit for the week';
  const energy=Math.max(0,Math.min(100,d.energy??100)),pips=Array.from({length:10},(_,i)=>`<i class="${i<l.strain?'on':''}"></i>`).join('');
  const facts=[['Seasons finished',seasons],['District sessions',practice],['Remembered contacts',contacts],[x?'Players at departure':'Players',x?players:(s.roster||[]).length],[x?'Staff at departure':'Staff',x?staff:(s.staff||[]).length]];
  return `<section class="legacy-desk">
  <header class="legacy-hero">${art(x?'terrace':'training')}<div><small>Career journal　 /　 ${e(l.status.toUpperCase())}</small><h2>${e(s.profile.name)}</h2><p>${age(memorial?{...s,day:l.endDay}:s)} years · ${e(s.profile.nation)} · ${e(state)}</p></div></header>
  <div class="legacy-grid">
    <div class="legacy-main">
      ${!x?`<article class="legacy-card legacy-vitals">
        <small>Wellbeing</small>
        <h3>${e(state)}</h3>
        <div class="legacy-bars">
          <div class="legacy-bar"><span>Energy</span><b>${energy}/100</b><div class="legacy-meter" role="img" aria-label="Energy ${energy} of 100"><i style="width:${energy}%"></i></div></div>
          <div class="legacy-bar"><span>Strain</span><b>${l.strain}/10</b><div class="legacy-pips" role="img" aria-label="Strain ${l.strain} of 10">${pips}</div></div>
        </div>
        <p>${l.until>s.day?`Recovery break until ${written(l.until)}: work and touchline duties pause; rest or let fixtures simulate.`:'Low energy or late finishes across several days build strain. Rest and lighter days reduce it.'}</p>
        <footer>${btn('go','Visit district ','district')}${l.strain>=4?btn('go','Rest at home','district'):''}</footer>
      </article>`:''}
      ${!x?`<article class="legacy-card legacy-leaving">
        <small>Leaving the dugout</small>
        <h3>Retire from management</h3>
        <p>Permanent for this career: end managerial duties, not the save: your family, standings and season books remain.</p>
        <p class="legacy-preview">The record would read: <b>${seasons}</b> completed ${seasons===1?'season':'seasons'} · <b>${practice}</b> district ${practice===1?'session':'sessions'} · <b>${contacts}</b> remembered ${contacts===1?'contact':'contacts'}. At departure: <b>${players}</b> players · <b>${staff}</b> staff.</p>
        <footer>${btn('careerRetire','Announce retirement')}</footer>
      </article>`:''}
      ${x?`<article class="legacy-card legacy-retired">
        <small>Legacy　 /　 ${written(x.day)}</small>
        <h3>${x.club?e(x.club):'Independent manager'}</h3>
        <p>Retired at ${x.age}${x.owner?' · Club founder':''} · ${e(l.status)}</p>
        ${x.collapsed==='household'?'<p>The household could not be kept: the home went first, then the career. The world carries on around the manager you leave behind.</p>':''}
        <p>${x.seasons} completed ${x.seasons===1?'season':'seasons'} · ${x.practice} district ${x.practice===1?'session':'sessions'} · ${x.contacts} remembered ${x.contacts===1?'contact':'contacts'}.</p>
        <p>At departure: ${x.players} players · ${x.staff} staff.</p>
        <footer>${btn('go','Family paths ','household')}${btn('go','Competition archive ','league')}${btn('go','Career history','succession')}</footer>
      </article>
      ${l.status==='Retired'?`<article class="legacy-card legacy-mortality">
        <small>Later-life chapter</small>
        <h3>${l.mortality?'Later-life mortality is on':'Later-life mortality is off'}</h3>
        <p>Optional and off by default. At an advanced age, a 30-day family farewell can lead to a memorial. It is not triggered by one bad shift, and you can turn it off before the farewell ends.${l.farewell?` The farewell window is open until ${written(l.farewell)}.`:''}</p>
        <footer>${btn('legacyMortality',l.mortality?'Turn off later-life mortality':'Enable later-life mortality',l.mortality?'off':'on')}</footer>
      </article>`:''}`:''}
      <article class="legacy-card legacy-record">
        <small>Personal record</small>
        ${l.history.length?`<div class="legacy-log" data-wire-stream="record" data-wire-key="legacy:record" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="entries">${l.history.map(r=>`<p><span>${written(r.day)}</span>${e(r.text)}</p>`).join('')}</div>`:'<p class="legacy-empty">No health notices or retirement milestones yet. Strain warnings and retirement milestones will be written here.</p>'}
      </article>
    </div>
    <aside class="legacy-rail">
      <article class="legacy-card">
        <small>${x?'The record':'Career at a glance'}</small>
        <dl class="legacy-facts">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </article>
      <article class="legacy-card legacy-where">
        <small>Elsewhere</small>
        ${btn('go','Career history','succession')}${btn('go','Household','household')}${btn('go','Competitions','league')}${btn('go','News & social','social')}
      </article>
    </aside>
  </div>
</section>`;
}
const api={read,age,guard,retire,collapse,morning,permission,render};g.TLLegacy=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
