/* Build first, then run `node scripts/confirm-spacing-browser.cjs`. */
'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const runtime=require('./browser.cjs').ensure();
const {chromium}=require(path.join(runtime.modules,'playwright-core'));
const html=readFileSync(path.join(__dirname,'..','index.html'));
const server=createServer((req,res)=>{
 if(req.url==='/')res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
 else res.writeHead(404).end();
});
async function check(browser,viewport){
 const page=await browser.newPage({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await page.addInitScript(()=>sessionStorage.setItem('touchline.entry.flow.v2',JSON.stringify({
   screen:'confirm',ambition:'own',path:'found',circ:{money:'steady',home:'rented',situation:'modest'},
   p:{name:'Ama Mensah',age:30,nation:'Ghana',place:'Accra',startCity:'Accra',district:'Accra',job:'Community coach',gender:'Female',marital:'Single',children:[]}
  })));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const start=page.getByRole('button',{name:'Start My Journey'});
  await start.scrollIntoViewIfNeeded();
  const info=await start.evaluate(button=>{
   const root=document.getElementById('careerStart');
   const rect=button.getBoundingClientRect();
   const cards=[...root.querySelectorAll('.cf2-panel,.cf2-chips')];
   const bottom=Math.max(...cards.map(card=>card.getBoundingClientRect().bottom));
   const tags=root.querySelector('.cf2-chips');
   const withinCard=tags.getBoundingClientRect().bottom<=tags.closest('.cf2-panel').getBoundingClientRect().bottom;
   return {gap:rect.top-bottom, withinCard, width:root.clientWidth, content:root.scrollWidth, hit:button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))};
  });
  console.log(`${viewport.width}×${viewport.height}`,info);
  assert.ok(info.gap>=24,'Start My Journey needs at least 24px of clearance below every card and tag');
  assert.ok(info.withinCard,'the tags must fit inside What You Carry');
  assert.equal(info.content,info.width,'the confirmation screen must not overflow horizontally');
  assert.equal(info.hit,true,'the button must be unobstructed');
  await start.click({trial:true});
 }finally{await page.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
 try{
  for(const viewport of [{width:1343,height:422},{width:1280,height:720},{width:1440,height:900},{width:768,height:700},{width:390,height:660}])await check(browser,viewport);
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
