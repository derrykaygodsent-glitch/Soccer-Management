/* A sponsor buys community appearances, not equity or a personal payday. */
(function(g){'use strict';const F=g.TLFASeason||require('./fa-season'),L=g.TLDistrictLife||require('./district-life');
const offers={local:['Local kit partner',3500,45000,2,21,11,0],regional:['Regional campaign',24000,360000,4,42,16,6],national:['National broadcast partner',95000,2400000,8,84,20,12]};
const amount=(s,n)=>F.rate(s,s.profile.nation,n),book=s=>s.commercial?.['club:'+s.club?.name];
function sign(s,key){const o=Object.hasOwn(offers,key)&&offers[key],old=book(s),local=deal(s);if(!s.club||s.legacy?.exit||!o)throw Error('Take charge of a club first.');if(old&&s.day<old.renew)throw Error('The exclusive sponsorship term has not ended.');if(s.roster.length<o[5]||L.state(s).trust<o[6])throw Error('Build your squad and local trust before pitching.');const fee=amount(s,o[1]);if(s.fund<fee)throw Error('Not enough in the club treasury for campaign production.');s.fund-=fee;(g.TLBooks||require('./club-books')).spend(s,'bills',fee);(s.commercial||={})['club:'+s.club.name]={key,start:s.day,end:s.day+o[4],renew:s.day+o[4]+28,count:0,next:s.day,fee,total:amount(s,o[2]),revenue:0};if(local)slight(s,`The club signed ${o[0].toLowerCase()} and let the local shirt deal go.`);}
function appear(s){const c=book(s),d=s.districtLife,o=c&&offers[c.key];if(!o||s.legacy?.exit||s.trip||s.day>=c.end||c.count>=o[3]||s.day<c.next)throw Error('No sponsor appearance is available today.');if(d?.place!=='ground'||d.hour+4>18||d.energy<28)throw Error('Attend at the community ground by 14:00 with 28 energy.');d.hour+=4;d.energy-=28;c.count++;c.next=s.day+7;const target=Math.floor((c.total??F.salary(s.profile.nation,o[2]))*c.count/o[3]),pay=target-c.revenue;c.revenue=target;s.fund+=pay;(g.TLBooks||require('./club-books')).income(s,'sponsor',pay);s.mail.unshift({day:s.day,from:'Club commercial desk',text:`${o[0]}: appearance ${c.count}/${o[3]} delivered. L${pay.toLocaleString('en-GB')} paid to the club.`});}
/* ---- Local business is the club's money ------------------------------------------------------
   The shop on the corner is not a tier on a menu: it is a named business at a place you already
   walk past, and what it will do for you depends on how you have treated it. A good relationship
   is a shirt deal - real money into the club every four weeks. A bad one is a story in the
   district paper, which costs the club the only audience that lives on its street. */
const SHOPS=[
 {id:'hardware',kind:'Hardware shop',place:'market',week:900},
 {id:'bakery',kind:'Bakery',place:'cafe',week:700},
 {id:'printers',kind:'Printers',place:'office',week:600}
];
/* A corner business carries the family's name over the door, the way corner businesses do: Mensah
   Hardware, Soro & Sons Bakery. No invented high streets. */
const givenNames=['Mensah','Soro','Varela','Bell','Okoro','Rivas','Novak','Arden','Silva','Mendes','Neri','Ito'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const dateOf=day=>{const M=g.TLManagerLife;return M&&M.date?M.date(day):String(day);};
const envelope=()=>g.TLMailEnvelope||(typeof require==='function'?require('./mail-envelope'):null);
function note(s,letter){const E=envelope();if(E)return E.write(s,{from:letter.from,text:letter.text,kind:'notice',topic:letter.topic||'localbusiness',subject:letter.subject});return (s.mail||(s.mail=[])).unshift({day:s.day,from:letter.from,text:letter.text,topic:letter.topic||'localbusiness'});}
function shops(s){
  const seedId=s.id;
  return SHOPS.map(seat=>{const r=Dlike(seedId+':shop:'+seat.id);const family=givenNames[Math.floor(r()*givenNames.length)];const name=family+(r()<.5?' & Sons ':' ')+(seat.id==='bakery'?'Bakery':seat.id==='printers'?'Printers':'Hardware');return {...seat,name};});
}
function Dlike(key){const D=g.TLData;if(D?.mulberry32&&D?.seedFor)return D.mulberry32(D.seedFor(key));let h=2166136261;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^h>>>15,2246822507);return (h>>>0)/4294967296;};}
function books(s){return s.localShops||={};}
/* Standing with a shop: local trust earned in the district, plus a point for knowing someone who
   works there, minus whatever you have done to it. */
function standing(s,shop){
  const d=s.districtLife||{},b=books(s)[shop.id]||{},word=shop.name.split(' ')[0].toLowerCase(),kind=shop.kind.split(' ')[0].toLowerCase();
  const people=[...(s.household?.contacts||[]),...(s.connections?.people||[]),...Object.values(s.people||{})];
  const known=people.some(c=>c&&[c.work,c.organisation,c.organization,c.source].some(v=>{const t=String(v||'').toLowerCase();return t.includes(word)||t.includes(kind);}));
  const grudge=b.slight!=null&&s.day<b.slight+56?3:0;
  return clamp(Math.floor((d.trust||0)/3)+(known?1:0)+(b.banter||0)-grudge,0,10);
}
const deal=s=>s.shirtDeal&&s.shirtDeal.end>s.day?s.shirtDeal:null;
/* A good relationship is a shirt deal. */
function pitch(s,id){
  const shop=shops(s).find(x=>x.id===id);if(!s.club||s.legacy?.exit||!shop)throw Error('Take charge of a club first.');
  if(deal(s))throw Error('The shirts already carry a name. End that deal before pitching another.');
  const b=books(s)[id]||={};
  if(b.refusedOn!=null&&s.day<b.refusedOn+28)throw Error(`They are still sore about the last conversation. Try again after ${dateOf(b.refusedOn+28)}.`);
  const st=standing(s,shop);
  if(st<4){b.refusedOn=s.day;note(s,{from:shop.name,subject:'Not this season',text:`Come back when the club and this street know each other better. You are at ${st} of 10 with us; a shirt costs real money.`});throw Error(`They need a relationship of 4 first. You are at ${st}.`);}
  const value=amount(s,shop.week*4),weekly=amount(s,shop.week);
  s.fund+=value;(g.TLBooks||require('./club-books')).income(s,'sponsorship',value);
  s.shirtDeal={id,shop:shop.name,start:s.day,end:s.day+28,weekly,renew:s.day+28};
  b.dealDay=s.day;b.deal=shop.name;b.deals=(b.deals||0)+1;
  note(s,{from:shop.name,subject:'On the shirts',text:`The ${shop.name} name goes on the shirts for four weeks. ${showMoney(value)} into the club account today and ${showMoney(weekly)} every week after that. We will be at every home match.`});
  return s.shirtDeal;
}
const showMoney=n=>(g.TLLuma||require('./luma')).format(n);
/* A bad one is a story in the district paper. */
function slight(s,why){
  const current=deal(s);if(!current)return null;
  const b=books(s)[current.id]||={};
  b.slight=s.day;b.banter=0;b.deal=null;s.shirtDeal=null;
  const m=s.media||={journalists:{},personality:{},history:[],reputation:50,boardTrust:50,supporterTrust:50,dressingRoom:50};
  m.supporterTrust=clamp((m.supporterTrust??50)-2,0,100);
  note(s,{from:'District Voice',subject:'A shirt without a shop',text:`${current.shop} took their name off the shirts this week. ${why} On a street where everyone knows the shopkeeper, the club's supporters noticed before the league table did.`});
  return current;
}
/* The four-week clock: a deal that is still welcome renews, one that is not becomes a story. */
function morning(s){
  if(!s.club||s.legacy?.exit)return null;
  const current=s.shirtDeal;if(!current||s.day<current.end)return null;
  const shop=shops(s).find(x=>x.id===current.id),st=shop?standing(s,shop):0;
  if(st>=4){current.start=s.day;current.end=s.day+28;current.renew=s.day+28;const value=current.weekly*4;s.fund+=value;(g.TLBooks||require('./club-books')).income(s,'sponsorship',value);note(s,{from:current.shop,subject:'Another month on the shirts',text:`Four more weeks. ${showMoney(value)} into the club account; the shop is still proud to be on the shirts.`});return current;}
  return slight(s,'The shop felt the club had stopped calling.');
}
/* The panel: the shops on the corner, their standing, and the one decision worth taking. */
function localPanel(s){
  if(!s.club||s.legacy?.exit)return '';
  const e=g.TLClubUI?.esc||(x=>String(x??'')),current=deal(s),list=shops(s).map(shop=>{const st=standing(s,shop),b=books(s)[shop.id]||{},mine=current&&current.id===shop.id;return `<article class="org-agenda"><small>${e(shop.kind.toUpperCase())} · ${e(String(shop.place).toUpperCase())}</small><h3>${e(shop.name)}</h3><p>Standing ${st}/10${b.deals?` · ${b.deals} season${b.deals===1?'':'s'} on the shirts`:''}${b.slight?` · took its name off the shirts on ${dateOf(b.slight)}`:''}</p><p>${mine?`On the shirts until ${dateOf(current.end)} · ${showMoney(current.weekly)} a week.`:st>=4?`Would take the shirts for ${showMoney(amount(s,shop.week*4))} over four weeks.`:`Not yet. Local trust of 4 opens the conversation; you are at ${st}.`}</p>${mine?'':current?'':st>=4?`<button data-life="shopPitch" data-v="${e(shop.id)}">Pitch the shirts</button>`:(b.refusedOn!=null&&s.day<b.refusedOn+28?`<small>Ask again after ${dateOf(b.refusedOn+28)}.</small>`:'')}</article>`;}).join('');
  return `<section class="org-agenda"><small>THE STREET · LOCAL BUSINESS</small><h3>The shops on the corner</h3><p>A good relationship is a shirt deal: money into the club every four weeks, and a name on the shirts that the street recognises. Sign over the top of one and the shop takes its name off — then the district paper writes about it.</p>${list}</section>`;
}
function render(s){if(!s.club||s.legacy?.exit)return '';const c=book(s),m=g.TLManagerLife.money,date=g.TLManagerLife.date;return `<section class="org-agenda"><small>CLUB INCOME · EXCLUSIVE RIGHTS</small><h3>Commercial partnerships</h3><p>Your club pays production costs upfront. Each appearance earns an instalment in the club treasury. Miss the deadline and unearned fees are lost; production costs are not refunded.</p>${c&&s.day<c.renew?`<h4>${offers[c.key][0]}</h4><p>${c.count}/${offers[c.key][3]} appearances · ${m(c.revenue)} earned · term ends ${date(c.end)}. New pitches from ${date(c.renew)}.</p>${s.day<c.end&&c.count<offers[c.key][3]?`<p>Next slot: ${date(Math.max(c.next,s.day))}. Four hours at the ground, 28 energy. Arrive by 14:00.</p>${L.state(s).place==='ground'?'<button data-life="sponsorAppear">Deliver appearance</button>':'<button data-life="districtTravel" data-v="ground">Travel to the ground</button>'}`:''}`:Object.entries(offers).map(([k,[title,fee,total,n,days,players,trust]])=>`<article><h4>${title} · up to ${m(amount(s,total))}</h4><p>${players} squad members and ${trust} trust required · ${n} appearances in ${days} days, at least a week apart. Exclusive for another 28 days after the term.</p><button data-life="sponsorSign" data-v="${k}">Sign · pay ${m(amount(s,fee))} from club funds</button></article>`).join('')}</section>${localPanel(s)}`;}
const api={sign,appear,render,shops,standing,pitch,slight,deal,morning,localPanel};g.TLCommercial=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
