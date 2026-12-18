/* Private purchases, separate from club funds. No live trades or external purchases. */
(function(g){
  'use strict';
  const C=g.TLCurrency||require('./currency'), Data=g.TLEconomyData||require('./economy-data');
  const D=g.TLData||require('./data');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const FX=C.rate('United States');
  const cats={properties:'Properties',vehicles:'Vehicles',businesses:'Businesses',investments:'Investments',other:'Other assets'};
  const cc={England:'GB','United States':'US',France:'FR',Spain:'ES',Germany:'DE',Italy:'IT',Netherlands:'NL',Portugal:'PT',Poland:'PL',Turkey:'TR',Brazil:'BR',Argentina:'AR',Colombia:'CO',Mexico:'MX',Japan:'JP','Saudi Arabia':'SA',Ghana:'GH',Nigeria:'NG',Egypt:'EG',Kenya:'KE'};
  const sources={
    property:['Untera · June 2026 asking-price data (CC BY 4.0)','https://untera.io'],
    ghProperty:['VAAL · Accra Q2 2026 apartment asking-price range','https://vaal.com.gh/ghana-property-market-price-analysis/'],
    nlProperty:['NVM · Q2 2026 Dutch new-build apartment median','https://www.nvm.nl/media/lcehzfcr/overview-of-the-dutch-property-market-in-the-second-quarter-of-2026.pdf'],
    toyota:['Toyota USA · 2026 starting MSRP, before fees','https://www.toyota.com/all-vehicles/'],
    corolla:['Toyota USA · 2026 Corolla grade MSRP, before fees','https://www.toyota.com/corolla/2026/'],
    honda:['Honda USA · 2026 starting MSRP','https://automobiles.honda.com/tools/build-and-price'],
    scooter:['Honda Powersports · 2026 US base MSRP','https://powersports.honda.com/motorcycle/scooter/adv160/2026/adv160'],
    bike:['Trek · US Marlin list price','https://www.trekbikes.com/us/en_US/bikes/mountain-bikes/cross-country-mountain-bikes/marlin/c/B321/'],
    bikeSpain:['Trek Spain · Marlin 5 Gen 3 retail price','https://www.trekbikes.com/es/es_ES/bicicletas/bicicletas-de-monta%C3%B1a/bicicletas-de-monta%C3%B1a-de-cross-country/marlin/f/F321/marlin-5-gen-3/40773/5292506'],
    nintendo:['Nintendo · US launch prices, June 2025','https://www.nintendo.com/us/whatsnew/power-up-your-play-with-nintendo-switch-2-and-mario-kart-world-launching-today/'],
    seiko:['Seiko 5 Sports · US list price','https://www.seikowatches.com/us-en/products/5sports'],
    billy:['IKEA · US white BILLY bookcase retail price','https://www.ikea.com/us/en/p/billy-bookcase-white-00263850/'],
    kallax:['IKEA · US KALLAX shelf retail price','https://www.ikea.com/us/en/p/kallax-shelf-unit-black-brown-00631640/'],
    ghCar:['Cars45 Ghana · local advertised asking price','https://www.cars45.com.gh/listing/toyota/corolla_cross'],
    ghCarRange:['Accra Street Journal · indicative Ghana showroom ranges','https://accrastreetjournal.com/2026/10/31/new-car-prices-in-ghana/'],
    apple:['Apple · 2025 US launch pricing','https://www.apple.com/newsroom/2025/09/apple-introduces-iphone-17/'],
    appleLaunch:['Apple launch reporting · US list prices, 2025','https://www.businessinsider.com/apple-new-iphone-17-lineup-launch-announcement-event-live-2025-9'],
    garmin:['Fleet Feet · US Garmin Forerunner 55 retail price','https://www.fleetfeet.com/products/garmin-forerunner-55'],
    treasury:['TreasuryDirect · bill terms and denominations','https://www.treasurydirect.gov/marketable-securities/treasury-bills/'],
    coffee:['Startup Cost Guide · indicative kiosk and café budgets','https://www.startupcostguide.com/cost-to-start-a-coffee-shop'],
  };
  function propertyBasis(n){
    if(n==='Ghana')return [26000/C.rate(n),'ghProperty']; // midpoint of GH¢24,000–28,000 per m²
    if(n==='Netherlands')return [6010/C.rate(n),'nlProperty'];
    return [Data.property[cc[n]][0]/FX,'property'];
  }
  const buildings=[
    ['studio','Studio apartment',30,.78,true],['flat','One-bedroom apartment',45,.9,true],['two-bed','Two-bedroom apartment',68,1,true],
    ['family-flat','Three-bedroom apartment',95,1,true],['townhouse','Three-bedroom townhouse',120,1.05,true],['detached','Detached family home',160,1.13,true],
    ['villa','Premium villa',245,1.65,true],['loft','City penthouse',150,1.8,true],['office-unit','Small office unit',55,1,false],['retail-unit','Street-level retail unit',75,1.15,false],
  ];
  const motors=[
    ['corolla-le','Toyota Corolla LE',23125,'corolla'],['corolla-se','Toyota Corolla SE',25565,'corolla'],['corolla-xse','Toyota Corolla XSE',28840,'corolla'],
    ['corolla-hybrid','Toyota Corolla Hybrid LE',24975,'corolla'],['corolla-hse','Toyota Corolla Hybrid SE',27415,'corolla'],['corolla-hxle','Toyota Corolla Hybrid XLE',29340,'corolla'],
    ['camry','Toyota Camry Hybrid',29600,'toyota'],['rav4','Toyota RAV4 Hybrid',31900,'toyota'],['rav4-phev','Toyota RAV4 Plug-in Hybrid',41500,'toyota'],['tacoma','Toyota Tacoma',32545,'toyota'],['tacoma-hybrid','Toyota Tacoma i-FORCE MAX',47335,'toyota'],['4runner','Toyota 4Runner',42270,'toyota'],['4runner-hybrid','Toyota 4Runner i-FORCE MAX',53490,'toyota'],
    ['civic','Honda Civic Sedan',24695,'honda'],['civic-hatch','Honda Civic Hatchback',27895,'honda'],['civic-hybrid','Honda Civic Sedan Hybrid',29395,'honda'],['crv','Honda CR-V',30920,'honda'],['crv-hybrid','Honda CR-V Hybrid',35630,'honda'],['accord','Honda Accord',28395,'honda'],['accord-hybrid','Honda Accord Hybrid',33795,'honda'],
    ['pcx','Honda PCX scooter',4349,'scooter','scooter'],['adv160','Honda ADV160 scooter',4499,'scooter','scooter'],
    ['marlin4','Trek Marlin 4 Gen 3 bicycle',599.99,'bike','bike'],['marlin5','Trek Marlin 5 Gen 3 bicycle',799.99,'bike','bike'],['marlin6','Trek Marlin 6 Gen 3 bicycle',999.99,'bike','bike'],
  ];
  const goods=[
    ['iphone17','Apple iPhone 17',799,'apple'],['iphone17pro','Apple iPhone 17 Pro',1099,'appleLaunch'],['iphone-air','Apple iPhone Air',999,'appleLaunch'],
    ['watch-se','Apple Watch SE (3rd generation)',249,'appleLaunch'],['watch11','Apple Watch Series 11',399,'appleLaunch'],['watch-ultra','Apple Watch Ultra 3',799,'appleLaunch'],
    ['airpods','Apple AirPods Pro (3rd generation)',249,'appleLaunch'],['forerunner55','Garmin Forerunner 55',199.99,'garmin'],
    ['switch2','Nintendo Switch 2',449.99,'nintendo'],['switch2-bundle','Nintendo Switch 2 + Mario Kart World',499.99,'nintendo'],
    ['seiko-srpd55','Seiko 5 Sports SRPD55',350,'seiko'],['seiko-srpg35','Seiko 5 Sports SRPG35',315,'seiko'],['seiko-ssk023','Seiko 5 Sports SSK023 GMT',450,'seiko'],
    ['billy','IKEA BILLY white bookcase',59,'billy'],['kallax','IKEA KALLAX black-brown shelf',79.99,'kallax'],
  ];
  const bills=[['4-week',28],['8-week',56],['13-week',91],['26-week',182],['52-week',364]];
  const billDiscount=.04; // Fixed annualised game assumption, not an auction rate.
  const ventures=[
    ['coffee-cart','Mobile coffee cart',15000,'coffee'],['coffee-kiosk','Coffee kiosk',25000,'coffee'],['cafe','Neighbourhood café',100000,'coffee'],
    // Other businesses are game bundles: premises/fit-out from the local m² benchmark and imported equipment allowances.
    ['tailor','Tailoring and alterations',2200,5],['print','Print and kit workshop',5800,8],['cycle','Bicycle repair shop',6500,10],
    ['grocer','Neighbourhood grocery',12500,12],['barber','Two-chair barbershop',6500,8],['bakery','Small bakery',22000,15],
    ['laundry','Laundry and dry-cleaning counter',16000,12],['photo','Photography studio',4200,8],['fitness','Personal training studio',12000,12],
  ];
  const basis=(source,text)=>({source,note:text});
  const toWallet=(price,rate=FX)=>Math.max(1,Math.round(price/rate));
  function catalog(nation){
    if(!Object.hasOwn(cc,nation))return [];
    const [sqm,pSource]=propertyBasis(nation);
    const row=(id,name,group,price,desc,origin,opts={})=>({id,name,group,nation,price:Math.max(1,Math.round(price)),desc,...origin,...opts});
    const marketMsrp=(source)=>basis(source,nation==='United States'?'US reference price; rounded to game units.':'US reference converted at game exchange rates; not a local dealer quote.');
    const cars=motors.flatMap(([id,name,usd,source,mode='car'])=>{
      const spanish=nation==='Spain'&&id==='marlin5', price=spanish?toWallet(699,C.rate(nation)):toWallet(usd);
      const origin=spanish?basis('bikeSpain','Published €699 list price in Spain.'):marketMsrp(source), kind={car:'vehicle',scooter:'scooter',bike:'bicycle'}[mode];
      return [row(id,name,'vehicles',price,'New '+kind,origin,{retention:.72,mode}),
        row(id+'-used',name+' · used','vehicles',price*.55,'Used '+kind,basis(origin.source,'Game estimate at 55% of the new reference price, not a used listing.'),{retention:.79,mode})];
    });
    if(nation==='Ghana')cars.unshift(
      row('ghana-cross','Toyota Corolla Cross · 2025','vehicles',toWallet(494000,C.rate(nation)),'New · Greater Accra benchmark',basis('ghCar','Based on an advertised GH¢494,000 listing. This is not that listing.'),{retention:.72}),
      row('ghana-cross-used','Toyota Corolla Cross · 2022','vehicles',toWallet(330000,C.rate(nation)),'Used · Greater Accra benchmark',basis('ghCar','Based on a GH¢330,000 asking-price example.'),{retention:.79}),
      row('ghana-corolla','Toyota Corolla · sedan','vehicles',toWallet(365000,C.rate(nation)),'New · Ghana price-band midpoint',basis('ghCarRange','Modelled asking price from the GH¢280,000–450,000 segment range.'),{retention:.72}),
      row('ghana-hilux','Toyota Hilux','vehicles',toWallet(800000,C.rate(nation)),'New · Ghana price-band example',basis('ghCarRange','Game price within the published pickup price band, not a dealer quote.'),{retention:.72}));
    const homes=buildings.map(([id,name,m2,weight,residence])=>row(id,name,'properties',sqm*m2*weight,`${m2} m² · ${residence?'residential':'commercial'}`,basis(pSource,'Game property priced from the regional per-m² reference × area × a property-type adjustment. Not a real listing.'),{residence,retention:.94}));
    const business=ventures.map(([id,name,usd,extra])=>row(id,name,'businesses',toWallet(usd)+(typeof extra==='number'?extra*sqm:0),'Small business',typeof extra==='string'?basis(extra,'Startup budget benchmark, converted from USD. Payouts are simulated.'):basis(pSource,'Game estimate: local premises/fit-out allowance plus a US-dollar equipment budget. Payouts are simulated.'),{retention:.58}));
    const investments=bills.flatMap(([term,days])=>[100,1000,10000].map(face=>{
      const maturity=toWallet(face);
      // Whole-unit settlement can round small discounts away; never charge more than redemption.
      return row('bill-'+term+'-'+face,'US Treasury bill · '+term,'investments',Math.min(maturity,toWallet(face*(1-billDiscount*days/360))),`US$${face.toLocaleString('en-US')} face value`,basis('treasury','Real bill terms with a simulated 4% annualised discount and fixed game exchange rate. Not a live investment.'),{maturity,days});
    }));
    return [...homes,...cars,...business,...investments,...goods.flatMap(([id,name,usd,source])=>[
      row(id,name,'other',toWallet(usd),'New personal equipment',marketMsrp(source),{retention:.6}),
      row(id+'-refurb',name+' · pre-owned','other',toWallet(usd*.62),'Pre-owned personal equipment',basis(source,'Game estimate at 62% of the original US reference price.'),{retention:.72})])];
  }
  const holdings=s=>s.assetPortfolio?.holdings||[];
  const value=a=>a.maturity!=null?a.cost:Math.floor(a.cost*a.retention);
  const activeVehicle=s=>holdings(s).find(a=>a.key===s.assetPortfolio?.vehicle&&a.group==='vehicles'&&a.nation===s.profile.nation);
  const home=s=>holdings(s).find(a=>a.key===s.assetPortfolio?.residence&&a.residence&&a.nation===s.profile.nation&&s.familyLife?.home==='marketHome');
  function buy(s,input){
    const [nation,id]=String(input).split('|'), offer=catalog(nation).find(o=>o.id===id);
    if(!offer)throw Error('That asset is not listed in this market.');
    if(!Number.isSafeInteger(s.cash)||s.cash<offer.price)throw Error('Not enough in your personal wallet. Club funds cannot be used.');
    const book=s.assetPortfolio||={serial:0,holdings:[]};
    s.cash-=offer.price;
    const {name,group,retention,residence,maturity,days,mode}=offer;
    const a={key:'asset-'+(++book.serial),id,name,nation,group,cost:offer.price,day:s.day,retention,residence,maturity,mode};
    if(days)a.due=s.day+days;
    if(group==='businesses'){a.next=s.day+7;a.earned=0;}
    book.holdings.unshift(a);
    s.activity=`Purchased ${name} in ${nation}. Paid ${C.format(offer.price,s.profile.nation)} from your personal wallet.`;
  }
  function manage(s,cmd,key){
    const book=s.assetPortfolio, a=holdings(s).find(r=>r.key===key);
    if(!a)throw Error('You do not own that asset.');
    if(cmd==='assetSell'){
      if(a.maturity!=null)throw Error('This bill is held until maturity.');
      const paid=value(a);
      if(book.residence===key){if(home(s))s.familyLife.home='cousin';delete book.residence;}
      if(book.vehicle===key)delete book.vehicle;
      book.holdings=book.holdings.filter(r=>r!==a);s.cash+=paid;s.activity=`Sold ${a.name} for ${C.format(paid,s.profile.nation)}.`;
    }else{
      if(s.trip||['booked','travelling'].includes(s.founderTravel?.status))throw Error('Return to the district before changing your home or vehicle.');
      if(a.nation!==s.profile.nation)throw Error('You need to live in this country to use that asset.');
      if(cmd==='assetDrive'&&a.group==='vehicles'){
        if(book.vehicle===key){delete book.vehicle;s.activity='Vehicle parked.';}
        else{book.vehicle=key;if(s.neighbourhood?.car)s.neighbourhood.car.driving=false;s.activity=`Using ${a.name} for district travel.`;}
      }else if(cmd==='assetMoveIn'&&a.residence){
        const F=g.TLFamilyPaths||require('./family-paths');
        (s.familyLife||=F.read(s)).home='marketHome';book.residence=key;s.plans=s.plans.filter(p=>p.kind!=='homeRent');s.activity=`Moved into ${a.name}.`;
      }else throw Error('This asset cannot be used that way.');
    }
  }
  function morning(s){
    if(!s.assetPortfolio)return;
    let matured=0;
    s.assetPortfolio.holdings=s.assetPortfolio.holdings.filter(a=>{
      if(a.maturity!=null&&s.day>=a.due){s.cash+=a.maturity;matured+=a.maturity;s.assetPortfolio.billProfit=(s.assetPortfolio.billProfit||0)+a.maturity-a.cost;return false;}
      if(a.next!=null&&s.day>=a.next){const draw=D.seedFor(`${s.id}:${a.key}:${a.next}`)%13, paid=Math.floor(a.cost*draw/5200);a.earned+=paid;s.cash+=paid;a.next=s.day+7;}
      return true;
    });
    if(matured)s.mail.unshift({day:s.day,from:'Personal account',text:`Treasury bill proceeds of ${C.format(matured,s.profile.nation)} settled into your wallet.`});
  }
  const base={nation:'',group:'properties',query:'',budget:'all',page:0};let view={...base};
  const reset=()=>{view={...base};};
  const select=group=>{if(Object.hasOwn(cats,group))view={...base,group};};
  const m=(n,nation)=>esc(C.format(n,nation));
  const size=12;
  function results(s){
    const nation=view.nation||s.profile.nation, tokens=view.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const raw=catalog(nation).filter(a=>a.group===view.group&&tokens.every(t=>(a.name+' '+a.desc).toLowerCase().includes(t))&&(view.budget!=='affordable'||a.price<=s.cash));
    if(view.budget==='cheap')raw.sort((a,b)=>a.price-b.price);
    const pages=Math.max(1,Math.ceil(raw.length/size)), page=Math.min(view.page,pages-1);
    return `<p class="wm-results" role="status">${raw.length} ${raw.length===1?'offer':'offers'} · ${esc(nation)}</p><div class="wm-grid">${raw.slice(page*size,(page+1)*size).map(a=>{
      const own=holdings(s).filter(x=>x.nation===nation&&x.id===a.id).length, [ref,url]=sources[a.source];
      return `<article class="wm-card"><small>${esc(a.desc)}</small><h4>${esc(a.name)}</h4><b class="wm-price">${m(a.price,nation)}</b>${nation!==s.profile.nation?`<p>${m(a.price,s.profile.nation)} from your wallet</p>`:''}${own?`<p>${own} already owned in ${esc(nation)}</p>`:''}${a.days?`<p>Redeems ${m(a.maturity,nation)} in ${a.days} days.</p>`:''}<details open><summary>Price source &amp; purchase</summary><p>${esc(a.note)} <a href="${url}" target="_blank" rel="noopener noreferrer">${esc(ref)}</a></p>${s.cash>=a.price?`<button type="button" data-life="assetBuy" data-v="${esc(nation+'|'+a.id)}">Confirm purchase · ${m(a.price,s.profile.nation)}</button>`:`<p class="wm-block">Short by ${m(a.price-s.cash,s.profile.nation)} in your wallet.</p>`}</details></article>`;
    }).join('')||'<p>No matching assets. Try another country, search or budget filter.</p>'}</div>${pages>1?`<nav class="wm-pager" aria-label="Asset result pages"><button type="button" data-wm-asset-page="${page-1}" ${page===0?'disabled':''}>Previous</button><span>${page+1} / ${pages}</span><button type="button" data-wm-asset-page="${page+1}" ${page+1===pages?'disabled':''}>Next</button></nav>`:''}`;
  }
  function render(s){
    const opts=(rows,set)=>Object.entries(rows).map(([k,v])=>`<option value="${esc(k)}"${k===set?' selected':''}>${esc(v)}</option>`).join('');
    return `<section class="world-market wm-assets" aria-label="Asset marketplace"><header><small>PERSONAL WALLET · ${m(s.cash,s.profile.nation)}</small><h3>Asset marketplace</h3><p>Browse 20 markets. Buy any listed asset your personal wallet can cover, including additional homes, vehicles and business locations. Club facilities remain club business.</p></header><div class="wm-controls"><label>Country<select data-wm-asset="nation">${opts(Object.fromEntries(Object.keys(cc).sort().map(n=>[n,n])),view.nation||s.profile.nation)}</select></label><label>Category<select data-wm-asset="group">${opts(cats,view.group)}</select></label><label>Search assets<input type="search" data-wm-asset="query" maxlength="80" value="${esc(view.query)}"></label><label>Budget<select data-wm-asset="budget">${opts({all:'Any price',affordable:'Affordable now',cheap:'Lowest price first'},view.budget)}</select></label></div><div data-wm-asset-results>${results(s)}</div><p class="wm-method">Dated published prices and clearly labelled game estimates. No live listings, purchase taxes, credit checks or real money transactions.</p></section>`;
  }
  function owned(s,group){
    const all=holdings(s).filter(a=>!group||group===a.group);
    if(!all.length)return '';
    return `<section class="world-market wm-owned" aria-label="Purchased assets"><header><h3>Purchased assets · ${all.length}</h3><p>Manage individual purchases. Resale prices are game estimates.</p></header><div class="wm-grid">${all.map(a=>{
      const local=a.nation===s.profile.nation, driving=activeVehicle(s)?.key===a.key, resident=home(s)?.key===a.key;
      return `<article class="wm-card"><small>${esc(cats[a.group])} · ${esc(a.nation)}</small><h4>${esc(a.name)}</h4><p>Paid ${m(a.cost,s.profile.nation)}${a.earned!=null?' · distributions '+m(a.earned,s.profile.nation):''}</p>${a.maturity!=null?`<p>Redeems ${m(a.maturity,s.profile.nation)} on ${esc(g.TLManagerLife?.date(a.due)||a.due)}.</p>`:`<details open><summary>Manage ${esc(a.name)}</summary>${local&&a.residence?resident?'<p>Current home</p>':`<button type="button" data-life="assetMoveIn" data-v="${esc(a.key)}">Move in</button>`:''}${local&&a.group==='vehicles'?`<button type="button" data-life="assetDrive" data-v="${esc(a.key)}">${driving?'Park':'Drive'} this vehicle</button>`:''}<button type="button" data-life="assetSell" data-v="${esc(a.key)}">Confirm sale · ${m(value(a),s.profile.nation)}</button></details>`}</article>`;
    }).join('')}</div></section>`;
  }
  function bind(root,getCareer){
    function update(el,focus=false){const out=el.closest('.wm-assets')?.querySelector('[data-wm-asset-results]');if(!out)return;out.innerHTML=results(getCareer());if(focus){const p=out.querySelector('.wm-results');p.tabIndex=-1;p.focus();}}
    const filter=e=>{const k=e.target.dataset?.wmAsset;if(!Object.hasOwn(base,k)||k==='page')return;view[k]=e.target.value;view.page=0;update(e.target);};
    root.addEventListener('input',e=>{if(e.target.matches('input[data-wm-asset]'))filter(e);});
    root.addEventListener('change',e=>{if(e.target.matches('select[data-wm-asset]'))filter(e);});
    root.addEventListener('click',e=>{const b=e.target.closest('[data-wm-asset-page]');if(b){view.page=+b.dataset.wmAssetPage;update(b,true);}});
  }
  const api={catalog,holdings,value,home,activeVehicle,buy,manage,morning,render,owned,bind,reset,select};g.TLAssetMarket=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
