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
    const fits=section=>section.evaluate(el=>[el,...el.querySelectorAll('.wm-controls,.wm-card')].every(n=>n.scrollWidth<=n.clientWidth+1));
    await p.goto(url);
    const room=p.locator('#clubPage');
    await room.getByRole('button',{name:'Open the job market',exact:true}).click();
    const jobs=room.getByRole('region',{name:'Civilian jobs',exact:true});
    await jobs.getByText('195 occupations · Ghana',{exact:true}).waitFor();
    a.ok(await fits(jobs));
    await room.getByRole('link',{name:/Jump to football manager jobs/}).click();
    a.equal(await p.evaluate(()=>document.activeElement?.id),'football-manager-jobs');
    await jobs.getByLabel('Country').selectOption('Japan');
    await jobs.getByText(/194 occupations · Japan · Browse only/).waitFor();
    await jobs.getByLabel('Find a job').fill('konbini');
    await jobs.getByRole('heading',{name:'Konbini retail assistant'}).waitFor();
    a.equal(await jobs.locator('[data-life="civilianShift"]').count(),0);
    await jobs.getByLabel('Country').selectOption('Ghana');
    await jobs.getByLabel('Find a job').fill('mobile money');
    await jobs.getByText('1 occupation · Ghana',{exact:true}).waitFor();
    await jobs.getByRole('button',{name:/Work \d/}).click();
    await jobs.getByText('You already worked a market shift today.').waitFor();
    a.equal((await saved()).civilianWork.history[0].id,'mobile-money');
    const before=await saved();
    await openAssets();
    const market=room.getByRole('region',{name:'Asset marketplace',exact:true});
    await market.getByLabel('Search assets').fill('studio');
    const studioCard=market.locator('article').filter({has:p.getByRole('heading',{name:'Studio apartment',exact:true})});
    await studioCard.getByText('Price source & purchase').click();
    a.ok(await fits(market));
    await studioCard.getByRole('button',{name:/Confirm purchase/}).click();
    a.equal((await saved()).cash,before.cash-studio.price);
    a.equal((await saved()).fund,before.fund);
    const purchased=room.getByRole('region',{name:'Purchased assets',exact:true});
    await purchased.getByText('Manage Studio apartment',{exact:true}).click();
    await purchased.getByRole('button',{name:'Move in',exact:true}).click();
    a.equal((await saved()).familyLife.home,'marketHome');
    await p.reload();
    await openAssets();
    await purchased.getByText('Manage Studio apartment',{exact:true}).click();
    await purchased.getByText('Current home',{exact:true}).waitFor();
    await purchased.getByRole('button',{name:/Confirm sale/}).click();
    a.equal((await saved()).cash,before.cash-studio.price+Math.floor(studio.price*studio.retention));
    a.deepEqual(errors,[]);
    console.log(`${viewport.width}×${viewport.height}: filters, layout, football jump, shift, purchase, move-in, reload and sale passed`);
  } finally { await p.close(); }
}
server.listen(0,'127.0.0.1',async()=>{
  let browser;
  try {
    browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
    const url=`http://127.0.0.1:${server.address().port}/`;
    for(const [width,height,touch] of [[1440,900,false],[390,660,true],[320,568,true]])await check(browser,url,{width,height},touch);
  } catch(e) { console.error(e); process.exitCode=1; }
  finally { await browser?.close(); server.close(); }
});
