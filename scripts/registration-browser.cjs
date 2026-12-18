/* npm run build && node scripts/registration-browser.cjs [--preview] */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('node:http'),{readFileSync}=require('node:fs'),path=require('node:path');
const W=require('../src/manager-life'), K=require('../src/squad-registration');
const demo=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'},'registration-workspace-demo');
demo.club={name:'Asante Kotoko',owner:false,appointed:0};W.activate(demo);
const squad=W.pool.filter(p=>p.club===demo.club.name), keeper=squad.find(p=>p.pos==='GK'), league=K.contests(demo,W.pool)[0];
demo.roster=squad.map(p=>p.id);demo.day=0;
const nums=K.draft(demo,W.pool,league), newSigning=squad.find(p=>p.name==='Victor Eletu');delete nums[newSigning.id];
K.file(demo,W.pool,{title:league.title,numbers:nums});demo.day++;
const pressDemo=JSON.parse(JSON.stringify(demo));pressDemo.id='registration-press-demo';
const captain=squad.find(p=>nums[p.id]&&p.pos==='ST');
pressDemo.armband=[captain.id];const pressList={...nums};delete pressList[captain.id];
K.file(pressDemo,W.pool,{title:league.title,numbers:pressList});
pressDemo.pressFocus=pressDemo.pressConferences.find(c=>c.type==='registration').id;
function seed(career,destination){
  if(history.state?.careerId||history.state?.careerMenu)return;
  const key='touchline.careers.v2', careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===career.id))localStorage.setItem(key,JSON.stringify([...careers,career]));
  localStorage.setItem('touchline.recent.v2',career.id);
  history.replaceState({careerId:career.id,view:{page:destination}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');if(url.pathname!=='/')return res.writeHead(404).end();
  const showPress=url.searchParams.has('press')||process.argv.includes('--press')&&!url.searchParams.has('sheet');
  const save=url.searchParams.has('locked')?{...demo,id:'registration-locked',day:league.first}:showPress?pressDemo:demo;
  const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace('<head>',`<head><script>(${seed})(${JSON.stringify(save).replace(/</g,'\\u003c')},${JSON.stringify(save===pressDemo?'pressroom':'kitOffice')});</script>`);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
});
async function check(browser,url,width,height){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    const reg=page.locator('.reg'), search=reg.getByRole('searchbox'), review=reg.getByRole('button',{name:'Review & file',exact:true});
    await reg.getByRole('heading',{name:'Registration & numbers'}).waitFor();
    assert.ok(await reg.evaluate(el=>el.clientWidth>0&&el.scrollWidth<=el.clientWidth+1));
    const back=page.locator('.mof-history:visible [data-shell-back]'), forward=page.locator('.mof-history:visible [data-shell-fwd]');
    assert.ok(await back.isDisabled());assert.ok(await forward.isDisabled());
    for(const button of [back,forward]){const bounds=await button.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width);}
    if(process.env.REGISTRATION_SCREENSHOTS)await page.screenshot({path:path.join(process.env.REGISTRATION_SCREENSHOTS,`registration-${width}.png`)});
    await search.fill(newSigning.name);
    await reg.getByText('1 of 18 players').waitFor();
    const include=reg.getByRole('checkbox',{name:`Include ${newSigning.name} in the draft`}), shirt=reg.getByRole('combobox',{name:`Shirt number for ${newSigning.name}`});
    assert.equal(await include.isChecked(),false);
    await include.check();
    await reg.getByText('Assign 1 missing shirt number.').waitFor();assert.ok(await review.isDisabled());
    assert.ok(await shirt.locator(`option[value="${nums[keeper.id]}"]`).isDisabled());
    await shirt.selectOption('99');assert.ok(await review.isEnabled());
    await shirt.selectOption('');assert.ok(await include.isChecked());assert.ok(await review.isDisabled());
    await page.reload();await reg.getByText('Assign 1 missing shirt number.').waitFor();assert.ok(await include.isChecked());
    await reg.getByRole('button',{name:'National Cup',exact:true}).click();
    await reg.getByRole('heading',{name:'National Cup list'}).waitFor();assert.equal(await include.isChecked(),true);
    await back.click();await reg.getByText('Assign 1 missing shirt number.').waitFor();
    assert.ok(await back.isDisabled());
    await forward.click();await reg.getByRole('heading',{name:'National Cup list'}).waitFor();
    await back.click();await reg.getByText('Assign 1 missing shirt number.').waitFor();
    await page.locator('.mof-quick [data-hc-open=fixtures]').click();
    await page.locator('.matches-desk').waitFor();assert.ok(await forward.isDisabled());
    await back.click();await reg.getByRole('heading',{name:'League list'}).waitFor();
    await shirt.selectOption('99');await review.click();
    const confirm=page.getByRole('dialog',{name:'File competition list'});
    await confirm.getByText(new RegExp(`Added: ${newSigning.name}`)).waitFor();
    await confirm.getByRole('button',{name:'Confirm filing'}).click();
    await reg.getByText('18 on the filed list').waitFor();
    const stories=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(s=>s.id===id).kitWire,demo.id);
    assert.equal(stories[0].kind,'first-list');
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: competition switching, draft inclusion, shirt checks, reload and filing passed`);
  }finally{await ctx.close();}
}
if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4209);server.listen(port,'0.0.0.0',()=>console.log(`Registration & Numbers demo ready on port ${port}`));
}else{
  const r=require('./browser.cjs').ensure(),{chromium}=require(path.join(r.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{let browser;try{
    browser=await chromium.launch({executablePath:r.executablePath,env:{...process.env,...r.env}});
    const url=`http://127.0.0.1:${server.address().port}/`;
    for(const [w,h] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,w,h);
    const page=await browser.newPage({viewport:{width:320,height:568}});await page.goto(url+'?locked');await page.getByRole('heading',{name:'Read-only list'}).waitFor();assert.equal(await page.locator('[data-kit-id]').count(),0);
    const media=await browser.newPage({viewport:{width:1440,height:900}});await media.goto(url+'?press');
    const room=media.locator('.press-room');await room.getByRole('heading',{name:'Squad registration interview'}).waitFor();
    await room.getByText(new RegExp(`${captain.name} was left off`)).waitFor();
    await room.getByRole('button',{name:/Explain that this is a competition squad decision/}).click();
    await room.getByRole('button',{name:'Read the coverage'}).click();
    await media.getByRole('button',{name:'Local',exact:true}).click();
    const story=media.locator('.pulse article').filter({hasText:`${captain.name} left off`}).first();
    await story.getByRole('button',{name:'View filed list',exact:true}).click();
    await media.locator('.reg').getByRole('heading',{name:'League list'}).waitFor();
    console.log('Captain omission: press question, response, local coverage and competition link passed');
  }catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}});
}
