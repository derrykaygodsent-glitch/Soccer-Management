/* npm run build && node scripts/world-markets-browser.cjs */
'use strict';
const a = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const runtime = require('./browser.cjs').ensure();
const {chromium} = require(path.join(runtime.modules,'playwright-core'));
const html = readFileSync(path.join(__dirname,'..','index.html'));
const server = createServer((req,res) => req.url === '/' ? res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html) : res.writeHead(404).end());
const nation = 'Ghana';
const s = W.create({name:'Ama Mensah',age:30,gender:'Female',nation,job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'world-markets-browser');
s.cash=100000;
const M=require('../src/asset-market');
const studio=M.catalog(nation).find(o=>o.id==='studio');

async function check(browser,url,viewport,hasTouch) {
  const p=await browser.newPage({viewport,hasTouch,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  try {
    await p.addInitScript(save=>{
      if(sessionStorage.getItem('economy-seeded'))return;
      sessionStorage.setItem('economy-seeded','1');
      localStorage.setItem('touchline.careers.v2',JSON.stringify([save]));
      localStorage.setItem('touchline.recent.v2',save.id);
    },s);
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('touchline.careers.v2'))[0]);
    const open=async side=>{
      const rail=p.locator('#mofRail-'+side);
      if(!await rail.isVisible()) await p.getByRole('button',{name:side==='life'?'Social & Life':'Football',exact:true}).click();
      return rail;
    };
    const openAssets=async()=>{
      await (await open('life')).getByRole('button',{name:'Assets',exact:true}).click();
      await p.getByRole('button',{name:'Marketplace',exact:true}).click();
    };
    const fits=async section=>a.deepEqual(await section.evaluate(el=>[el,...el.querySelectorAll('.wm-controls,.wm-card,.jm-workspace,.jm-search,.jm-listing,.jm-detail,.jm-tabs,.jm-gig,.jm-journal,.jm-contact,.jm-work-note,.job-offer-card:not([hidden])')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>[n.className,n.scrollWidth,n.clientWidth])),[]);
    await p.goto(url);
    const room=p.locator('#clubPage');
    await room.getByRole('button',{name:'Open the job market',exact:true}).click();
    const jobs=room.getByRole('region',{name:'Civilian jobs',exact:true});
    const sections=room.getByRole('navigation',{name:'Job market sections'});
    await jobs.getByText('195 occupations · Ghana',{exact:true}).waitFor();
    a.equal(await jobs.locator('.jm-listing').count(),7);
    a.equal(await jobs.locator('#jm-job-detail').count(),0);
    a.equal(await jobs.locator('[data-life="civilianShift"]').count(),0);
    await fits(room.getByRole('region',{name:'Job market',exact:true}));
    const filters=jobs.getByRole('button',{name:'Filters',exact:true});
    if(await filters.isVisible())await filters.click();
    await jobs.getByLabel('Available today only').check();
    a.equal(await jobs.locator('.jm-listing:not(:has(.is-ready))').count(),0);
    await jobs.getByLabel('Available today only').uncheck();
    const pager=jobs.getByRole('navigation',{name:'Job result pages'});
    await pager.getByRole('button',{name:'Next',exact:true}).click();
    await pager.getByText(/2 of /).waitFor();
    await sections.getByRole('button',{name:'Football vacancies'}).click();
    await room.getByRole('heading',{name:'Football manager jobs'}).waitFor();
    a.equal(await room.locator('[data-jm-lane=football]').count(),1);
    await fits(room.locator('.job-market'));
    a.equal(await jobs.count(),0);
    const vacancy = room.getByRole('searchbox',{name:'Filter manager vacancies by club or nation'});
    if(await vacancy.count()){
      const visible=room.locator('[data-vacancy-card]:visible');
      a.ok(await visible.count()<=7);
      const more=room.getByRole('button',{name:'Show more',exact:true});
      if(await more.isVisible()){await more.click();a.ok(await visible.count()>7);}
      await vacancy.fill('not a football club');
      await room.getByText('No matching vacancies',{exact:true}).waitFor();
      a.equal(await visible.count(),0);
    }
    await sections.getByRole('button',{name:'District gigs'}).click();
    a.equal(await room.locator('.shift-card').count(),6);
    await room.getByText('The dispatcher won’t say', {exact:false}).waitFor();
    await fits(room.locator('.job-market'));
    const income=room.getByRole('button',{name:'Other ways to raise money',exact:true});
    await income.click();
    await room.getByRole('heading',{name:'Other ways to raise money',exact:true}).waitFor();
    await sections.getByRole('button',{name:'Civilian jobs'}).click();
    await jobs.getByLabel('Country').selectOption('Japan');
    await jobs.getByText(/194 occupations · Japan · Browse only/).waitFor();
    a.ok(await jobs.getByLabel('Available today only').isDisabled());
    await jobs.getByLabel('Find a job').fill('konbini');
    await jobs.getByRole('button',{name:/Konbini retail assistant/}).click();
    await jobs.getByRole('heading',{name:'Konbini retail assistant'}).waitFor();
    a.equal(await jobs.locator('[data-life="civilianShift"]').count(),0);
    await p.keyboard.press('Escape');
    a.equal(await jobs.locator('#jm-job-detail').count(),0);
    a.equal(await jobs.evaluate(el=>el.querySelector('.jm-listing')===document.activeElement),true);
    await jobs.getByLabel('Country').selectOption('Ghana');
    await jobs.getByLabel('Find a job').fill('mobile money');
    await jobs.getByText('1 occupation · Ghana',{exact:true}).waitFor();
    await jobs.getByRole('button',{name:/Mobile money kiosk attendant/}).click();
    await jobs.getByRole('link',{name:'View reference'}).waitFor();
    await fits(jobs);
    if(await filters.isVisible())await filters.click();
    if(process.env.JM_SCREENSHOTS){
      await p.evaluate(()=>document.querySelector('#clubPage').scrollTop=0);
      await p.screenshot({path:`${process.env.JM_SCREENSHOTS}/job-market-${viewport.width}.png`});
    }
    await jobs.getByRole('button',{name:/Work \d/}).click();
    await jobs.getByText('You already worked a market shift today.').waitFor();
    a.equal((await saved()).civilianWork.history[0].id,'mobile-money');
    await jobs.getByRole('button',{name:'Apply for regular post'}).click();
    await sections.getByRole('button',{name:/My work Pending/}).click();
    await room.getByRole('heading',{name:/Application pending · Mobile money kiosk attendant/}).waitFor();
    await room.getByRole('heading',{name:'Shift history · 4 civilian hours'}).waitFor();
    const work=room.getByRole('region',{name:'My work',exact:true});
    await work.getByRole('button',{name:'Exchange contacts'}).click();
    await work.getByText(/In your network · Rapport 1/).waitFor();
    a.equal((await saved()).connections.people[0].source,'Met at work');
    await fits(room.locator('.job-market'));
    const before=await saved();
    await openAssets();
    const market=room.getByRole('region',{name:'Asset marketplace',exact:true});
    await market.getByLabel('Search assets').fill('studio');
    const studioCard=market.locator('article').filter({has:p.getByRole('heading',{name:'Studio apartment',exact:true})});
    await fits(market);
    await studioCard.getByRole('button',{name:/Confirm purchase/}).click();
    a.equal((await saved()).cash,before.cash-studio.price);
    a.equal((await saved()).fund,before.fund);
    const purchased=room.getByRole('region',{name:'Purchased assets',exact:true});
    await purchased.getByRole('button',{name:'Move in',exact:true}).click();
    a.equal((await saved()).familyLife.home,'marketHome');
    await p.reload();
    await openAssets();
    await purchased.getByText('Current home',{exact:true}).waitFor();
    await purchased.getByRole('button',{name:/Confirm sale/}).click();
    a.equal((await saved()).cash,before.cash-studio.price+Math.floor(studio.price*studio.retention));
    a.deepEqual(errors,[]);
    console.log(`${viewport.width}×${viewport.height}: job sections, filters, disclosure, shift, application and asset transactions passed`);
  } finally { await p.close(); }
}
server.listen(0,'127.0.0.1',async()=>{
  let browser;
  try {
    browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
    const url=`http://127.0.0.1:${server.address().port}/`;
    for(const [width,height,touch] of [[1440,900,false],[768,840,true],[390,660,true],[320,568,true]])await check(browser,url,{width,height},touch);
  } catch(e) { console.error(e); process.exitCode=1; }
  finally { await browser?.close(); server.close(); }
});
