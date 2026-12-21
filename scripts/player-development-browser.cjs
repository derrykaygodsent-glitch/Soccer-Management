/* npm run build && node scripts/player-development-browser.cjs [--preview] */
'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const W=require('../src/manager-life'), Dynamics=require('../src/team-dynamics');
const save=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'development-daily-demo');
const club='Asante Kotoko';
save.club={name:club,owner:false,appointed:0};save.day=35;W.activate(save);
const players=W.pool.filter(p=>p.club===club), [victor,rockson]=players;
save.roster=players.map(p=>p.id);
save.playerGrowth={[victor.id]:{attrs:{passing:1,firstTouch:1},log:[{day:34,attribute:'passing',delta:1,staff:'Kwame Owusu',source:'Youth development coach'},{day:18,attribute:'firstTouch',delta:1,staff:'Kwame Owusu',source:'Youth development coach'}]}};
save.staffGrowth={[victor.id]:{sessions:8,points:1}};
save.dressing={club,people:{[victor.id]:{...Dynamics.state(save,victor),sharp:61}},ties:{},diary:[],workload:{[victor.id]:{minutes:186,sessions:7}}};
function seed(career,player){
  if(history.state?.careerId||history.state?.careerMenu)return;
  const key='touchline.careers.v2', careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===career.id))localStorage.setItem(key,JSON.stringify([...careers,career]));
  localStorage.setItem('touchline.recent.v2',career.id);
  history.replaceState({careerId:career.id,view:{page:'development',developmentPlayer:player}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname!=='/')return res.writeHead(404).end();
  const career=url.searchParams.has('empty')?{...save,id:'development-empty',roster:[]}:save;
  const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace('<head>',`<head><script>(${seed})(${JSON.stringify(career).replace(/</g,'\\u003c')},${JSON.stringify(victor.id)});</script>`);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
});
async function check(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);
    const screen=page.locator('.dvx'), player=screen.locator('#dvx-player');
    assert.equal(await player.textContent(),victor.name);
    await screen.locator('.dvx-record').getByText('Passing',{exact:true}).waitFor();
    await screen.getByText('186',{exact:true}).waitFor();
    await screen.getByText('Build sharpness',{exact:true}).waitFor();
    assert.ok(await screen.evaluate(el=>el.clientWidth>0&&el.scrollWidth<=el.clientWidth+1));
    if(width>=1200){const size=await screen.evaluate(el=>({width:el.getBoundingClientRect().width,maxWidth:getComputedStyle(el).maxWidth,focus:el.querySelector('.dvx-focus').getBoundingClientRect().width}));assert.equal(size.maxWidth,'none');assert.ok(size.width>1130,`Player Development should fill desktop width, got ${size.width}px`);assert.ok(size.focus>700,`Player focus should expand with the page, got ${size.focus}px`);}
    assert.ok(await screen.locator('.dvx-heading').evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('data:image/webp;base64,')));
    if(process.env.DEVELOPMENT_SCREENSHOTS)await page.screenshot({path:path.join(process.env.DEVELOPMENT_SCREENSHOTS,`development-modern-${width}.png`)});
    const button=screen.getByRole('button',{name:new RegExp(rockson.name)});
    if(await button.isVisible())await button.click();else await screen.getByLabel('View player').selectOption(rockson.id);
    assert.equal(await player.textContent(),rockson.name);
    await screen.getByText('No individual attribute change logged yet.').waitFor();
    await page.goBack();assert.equal(await player.textContent(),victor.name);
    await page.goForward();assert.equal(await player.textContent(),rockson.name);
    await screen.getByText('Development staff and reports',{exact:true}).click();
    await screen.getByRole('button',{name:'Open staff office'}).waitFor();
    await page.goBack();await screen.getByRole('button',{name:'Training',exact:true}).click();
    await page.locator('.training-room').waitFor();
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: daily review, recorded gains, player selection, history and Training link passed`);
  }finally{await page.close();}
}
if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4208);
  server.listen(port,'0.0.0.0',()=>console.log(`Player Development ready on port ${port}`));
}else{
  const runtime=require('./browser.cjs').ensure();
  const {chromium}=require(path.join(runtime.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try{
      browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
      const url=`http://127.0.0.1:${server.address().port}/`;
      for(const [w,h] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,w,h);
      const page=await browser.newPage({viewport:{width:320,height:568}});
      await page.goto(url+'?empty');await page.getByRole('heading',{name:'No players to develop yet'}).waitFor();
    }catch(err){console.error(err);process.exitCode=1;}finally{await browser?.close();server.close();}
  });
}
