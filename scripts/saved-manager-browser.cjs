/* Build, then run with `node scripts/saved-manager-browser.cjs` for the picker regression. */
'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const runtime = require('./browser.cjs').ensure();
const {chromium} = require(path.join(runtime.modules, 'playwright-core'));
const key = 'touchline.manager.draft.v2', savesKey = 'touchline.careers.v2';
const manager = (name, nation, age) => ({name, nation, age, job:'Corporate official', gender:'Male', marital:'Single', children:[]});
const gh42 = manager('Derry Godsent','Ghana',42), gh35 = manager('Derry Godsent','Ghana',35);
const drafts = [gh42, gh35];
const careers = [
  {id:'match', profile:gh42, day:194},
  {id:'legacy', profile:manager('Derry Kay Godsent','Zandora',35), day:383}
];
const html = readFileSync(path.join(__dirname,'..','index.html'));
const server = createServer((req,res)=>{if(req.url==='/')res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);else res.writeHead(404).end();});
async function check(browser, base, viewport) {
  const context = await browser.newContext({viewport, serviceWorkers:'block', reducedMotion:'reduce'});
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors=[];page.on('pageerror',e=>errors.push(e));
    await page.addInitScript(({key,savesKey,drafts,careers})=>{
      if(sessionStorage.getItem('picker-test-ready'))return;
      sessionStorage.setItem('picker-test-ready','true');
      localStorage.setItem(key,JSON.stringify(drafts));
      localStorage.setItem(savesKey,JSON.stringify(careers));
    },{key,savesKey,drafts,careers});
    const read = key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const heading = name=>page.getByRole('heading',{name,exact:true});
    await page.goto(base);
    await page.getByRole('button',{name:'Press to start'}).click();
    await page.getByRole('button',{name:/Manager file/}).click();
    await heading('Manager file').waitFor();
    const saved=page.getByRole('region',{name:'Saved profiles'});
    const a42=saved.getByRole('radio',{name:/Derry Godsent.*age 42/});
    const a35=saved.getByRole('radio',{name:/Derry Godsent.*age 35/});
    assert.equal(await a42.count(),1);assert.equal(await a35.count(),1);
    assert.equal(await page.getByRole('radio',{name:/Derry Kay Godsent/}).count(),0);
    assert.ok(await saved.getByRole('button',{name:'Delete selected'}).isDisabled());
    const layout=await page.locator('#careerStart').evaluate(el=>({
      width:el.clientWidth, content:el.scrollWidth, top:el.scrollTop,
      heading:el.querySelector('h1').getBoundingClientRect().top,
      rows:[...el.querySelectorAll('section li')].map(x=>x.getBoundingClientRect().height)
    }));
    assert.ok(layout.heading>=0 && layout.heading<viewport.height);
    assert.equal(layout.top,0);assert.equal(layout.width,layout.content);
    assert.equal(layout.rows[0],layout.rows[1]);
    const fromCareers=page.getByRole('button',{name:'From career saves',exact:true});
    const fromProfiles=page.getByRole('button',{name:'Saved profiles',exact:true});
    await fromCareers.click();
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('touchline.entry.flow.v2')).managerCopies);
    await page.reload();
    assert.equal(await page.getByRole('radio').count(),2);
    assert.equal(await saved.count(),0);
    assert.equal(await page.getByText('Zandora',{exact:true}).count(),0);
    assert.ok(await page.getByText('Country needs updating',{exact:true}).isVisible());
    await fromProfiles.click();
    assert.equal(await a42.count(),1);
    await a42.check();
    assert.ok(await heading('Manager file').isVisible());
    const remove=page.getByRole('button',{name:'Delete selected'});
    await remove.click();
    const dialog=page.getByRole('dialog',{name:'Delete profile'});
    await dialog.getByRole('button',{name:'Cancel'}).click();
    assert.deepEqual(await read(key),drafts);
    await remove.click();
    await dialog.getByRole('button',{name:'Delete permanently'}).click();
    await page.getByText('Profile permanently deleted.',{exact:true}).waitFor();
    assert.deepEqual(await read(key),[gh35]);assert.deepEqual(await read(savesKey),careers);
    await fromCareers.click();
    const oldCareer=page.getByRole('radio',{name:/Derry Godsent.*day 194/});
    await oldCareer.check();
    await remove.click();
    const careerDialog=page.getByRole('dialog',{name:'Delete career'});
    await careerDialog.getByRole('button',{name:'Delete permanently'}).click();
    await page.getByText('Career permanently deleted.',{exact:true}).waitFor();
    assert.equal(await oldCareer.count(),0);
    assert.deepEqual(await read(savesKey),[careers[1]]);
    assert.equal(await read('touchline.careers.removed.v1'),null);
    await page.reload();
    assert.equal(await oldCareer.count(),0);
    await fromProfiles.click();
    await a35.press('Space');
    assert.ok(await a35.isChecked());
    await saved.getByRole('button',{name:'Load profile'}).click();
    const name=page.getByRole('textbox',{name:'Full name'});
    await name.waitFor();
    assert.equal(await name.inputValue(),gh35.name);
    assert.equal(await page.getByLabel('Nationality',{exact:true}).inputValue(),'Ghana');
    assert.equal(await page.getByLabel('Year',{exact:true}).inputValue(),'1991');
    await page.getByLabel('Year',{exact:true}).selectOption('1989');
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem("touchline.entry.flow.v2")).p.dob.y===1989);
    await page.reload();
    await page.getByRole('button',{name:'Save and continue'}).click();
    const edited=await read(key);
    assert.equal(edited.length,1);assert.equal(edited[0].age,37);
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await page.getByRole('button',{name:'Load a saved manager'}).click();
    await heading('Load a manager').waitFor();
    await fromCareers.click();
    await page.getByRole('radio',{name:/Derry Kay Godsent/}).check();
    await page.getByRole('button',{name:'Copy manager',exact:true}).click();
    const nationality=page.getByLabel('Nationality',{exact:true});
    assert.equal(await nationality.inputValue(),'');
    assert.equal(await name.inputValue(),'Derry Kay Godsent');
    const save=page.getByRole('button',{name:'Save and continue'});
    await save.click();
    assert.ok(await page.getByText('Choose a current nationality before continuing.').isVisible());
    assert.deepEqual(await read(key),edited);
    await nationality.selectOption('Ghana');
    assert.equal(await page.getByLabel('Home nation',{exact:true}).inputValue(),'Ghana');
    await save.click();
    assert.equal((await read(key)).length,2);
    assert.equal((await read(key))[1].nation,'Ghana');
    assert.deepEqual(await read(savesKey),[careers[1]]);
    assert.deepEqual(errors,[]);
    console.log(`Saved manager regression passed at ${viewport.width}×${viewport.height}`);
  } finally {await context.close();}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
  try {
    for(const viewport of [{width:1280,height:720},{width:1343,height:422},{width:390,height:660}])await check(browser,`http://127.0.0.1:${server.address().port}`,viewport);
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
