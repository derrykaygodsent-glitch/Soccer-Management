/* npm run build && node scripts/founder-studio-browser.cjs */
'use strict';
const a = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const FA = require('../src/fa-hearing');
const runtime = require('./browser.cjs').ensure();
const {chromium} = require(path.join(runtime.modules,'playwright-core'));
const html = readFileSync(path.join(__dirname,'..','index.html'));
const server = createServer((req,res) => req.url === '/' ? res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html) : res.writeHead(404).end());
const nation = 'Ghana';
const s = W.create({name:'Ama Mensah',age:30,gender:'Female',nation,job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'studio-browser');
const window = FA.foundingWindow(s);
s.day = window.open-1;
s.fund = FA.terms(s).minimum;
s.foundingPapers = {nation,due:s.day};

async function check(browser,url,viewport,hasTouch) {
  const p = await browser.newPage({viewport,hasTouch,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors = [];
  p.on('pageerror',e=>errors.push(e));
  p.setDefaultTimeout(12000);
  try {
    await p.addInitScript(save=>{
      if(sessionStorage.getItem('studio-seeded'))return;
      sessionStorage.setItem('studio-seeded','1');
      localStorage.setItem('touchline.careers.v2',JSON.stringify([save]));
      localStorage.setItem('touchline.recent.v2',save.id);
    },s);
    const saved = () => p.evaluate(()=>JSON.parse(localStorage.getItem('touchline.careers.v2'))[0]);
    const replace = async state => {
      await p.evaluate(state=>localStorage.setItem('touchline.careers.v2',JSON.stringify([state])),state);
      await p.reload();
    };
    await p.goto(url);
    const room=p.locator('#clubPage');
    await room.getByRole('button',{name:/Explore club founding at home or abroad/}).click();
    const form=room.locator('[data-founder-studio]');
    const field=name=>form.locator(`[name="${name}"]`);
    const noOverflow = () => room.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && [...el.querySelectorAll('.founder-studio, fieldset, .founder-preview')].every(node=>node.scrollWidth<=node.clientWidth+1));
    await form.waitFor();
    a.equal(await form.locator('[data-file-founder]').count(),0);
    a.ok(await noOverflow());
    await field('name').fill('New Harbour Athletic');
    await field('nick').fill('Dockers');
    await field('town').selectOption('Accra');
    await field('ground').fill('The Salt Yard');
    await field('badgeShape').selectOption('roundel');
    await field('badgeMark').selectOption('ship');
    await field('badgePrimary').fill('#28115d');
    await field('homeShirt').fill('#114620');
    await field('homePattern').selectOption('stripes');
    await form.locator('[data-founder-preview]').getByRole('heading',{name:'New Harbour Athletic'}).waitFor();
    a.ok(await form.locator('[data-founder-strip="home"] path[fill="#114620"]').count());
    await form.getByRole('button',{name:'Save club design'}).click();
    a.equal((await saved()).fund,s.fund);
    await p.reload();
    a.equal(await field('homeShirt').inputValue(),'#114620');
    a.equal(await field('ground').inputValue(),'The Salt Yard');
    const open=await saved(); open.day=window.open;
    await replace(open);
    const submit=form.getByRole('button',{name:'Submit founding application'});
    await field('awayShirt').fill('#114620');
    await submit.click();
    a.match(await form.locator('#faStatus').textContent(),/more distinct away shirt/);
    a.ok(!(await saved()).draft);
    await field('awayShirt').fill('#f1f2e6');
    await submit.click();
    await room.getByText('SUBMITTED · AWAITING DECISION').waitFor();
    await room.getByLabel('Filed club identity').getByText('The Salt Yard').waitFor();
    let state=await saved();
    a.equal(state.draft.identity.kits.home.shirt,'#114620');
    for(let i=0;state.draft&&i<12;i++)state=W.act(state,'advance');
    a.ok(state.club);
    await replace(state);
    await room.getByText('Registered:',{exact:true}).waitFor();
    a.deepEqual((await saved()).club.identity,state.club.identity);
    a.deepEqual(errors,[]);
    console.log(`${viewport.width}×${viewport.height}: live design, no overflow, draft reload, validation, receipt and approval passed`);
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
