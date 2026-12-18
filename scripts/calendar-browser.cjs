/* npm run build && node scripts/calendar-browser.cjs */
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
const s = W.create({name:'Ama Mensah',age:30,gender:'Female',nation,job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'calendar-browser');
s.cash=100000;
const initialDay=s.day+2;
const save=W.act(s,'bookTime',{day:initialDay,hour:11,id:'household'});

async function check(browser,url,viewport,hasTouch){
  const p=await browser.newPage({viewport,hasTouch,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  try{
    await p.addInitScript(s=>{
      if(sessionStorage.getItem('calendar-seeded'))return;
      sessionStorage.setItem('calendar-seeded','1');
      localStorage.setItem('touchline.careers.v2',JSON.stringify([s]));
      localStorage.setItem('touchline.recent.v2',s.id);
      history.replaceState({careerId:s.id,view:{page:'day'}},'');
    },save);
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('touchline.careers.v2'))[0]);
    await p.goto(url);
    const room=p.locator('#clubPage'), diary=room.locator('.cdesk'), booking=room.getByRole('region',{name:'Book time'});
    const fits=async()=>a.deepEqual(await diary.evaluate(el=>[el,...el.querySelectorAll('.cd-book-grid,.cd-book-step,.cd-book-summary,.cd-head,.cd-toolbar,.cd-date-strip')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    await room.getByRole('heading',{name:'Calendar',exact:true}).waitFor();
    await fits();
    a.equal(await diary.locator('.cd-date-strip button').count(),7);
    a.equal(await booking.count(),0);
    if(process.env.CALENDAR_SCREENSHOTS)await p.screenshot({path:`${process.env.CALENDAR_SCREENSHOTS}/calendar-agenda-${viewport.width}.png`});
    await diary.getByRole('button',{name:'Book time',exact:true}).click();
    a.equal(await p.evaluate(()=>document.activeElement.id),'cd-book-title');
    await fits();
    const formDate=booking.getByLabel('Date',{exact:true});
    a.equal(await formDate.inputValue(),W.iso(s.day));
    a.equal(await booking.getByRole('button',{name:'Confirm booking'}).count(),0);
    await formDate.fill(W.iso(initialDay));
    await booking.getByLabel('Activity',{exact:true}).selectOption('shift:porter');
    a.equal(await booking.locator('[data-cal-slot="11"]').count(),0);
    const slot=booking.getByRole('group',{name:'Available start times'}).getByRole('button',{name:'13:00',exact:true});
    await slot.click();
    a.equal(await slot.getAttribute('aria-pressed'),'true');
    const summary=booking.getByRole('complementary',{name:'Booking summary'});
    await summary.getByText(/13:00–17:00/).waitFor();
    await summary.getByText(/Leave 12:00/).waitFor();
    await summary.getByText(/22 energy/).waitFor();
    await formDate.fill(W.iso(s.day-1));
    a.equal(await formDate.evaluate(el=>el.validity.rangeUnderflow),true);
    await booking.getByRole('button',{name:'Confirm booking'}).click();
    a.equal((await saved()).appointments.length,1);
    await formDate.fill(W.iso(initialDay));
    await booking.getByRole('group',{name:'Available start times'}).getByRole('button',{name:'13:00',exact:true}).click();
    await fits();
    if(process.env.CALENDAR_SCREENSHOTS)await p.screenshot({path:`${process.env.CALENDAR_SCREENSHOTS}/calendar-booking-${viewport.width}.png`});
    await booking.getByRole('button',{name:'Confirm booking'}).click();
    await booking.getByText('Market porter booked',{exact:true}).waitFor();
    a.ok((await saved()).appointments.some(x=>x.day===initialDay&&x.hour===13&&x.id==='shift:porter'));
    a.equal((await saved()).cash,save.cash);
    await booking.getByRole('button',{name:'View day agenda'}).click();
    a.equal(await booking.count(),0);
    await diary.locator('.cd-agenda').getByRole('button',{name:/Market porter/}).click();
    await diary.getByRole('button',{name:'Remove booking'}).click();
    a.equal((await saved()).appointments.length,1);
    await diary.getByRole('button',{name:'Month',exact:true}).click();
    await diary.locator('.cd-month').waitFor();
    await diary.getByRole('button',{name:'Week grid',exact:true}).click();
    await diary.locator('.cd-wk').waitFor();
    await diary.getByRole('button',{name:'Day grid',exact:true}).click();
    await diary.locator('.cd-day').waitFor();
    await diary.getByRole('button',{name:'Book time',exact:true}).click();
    const personal=booking.getByRole('button',{name:'Family time or date night'});
    a.equal(await personal.getAttribute('aria-expanded'),'false');
    await personal.click();
    await booking.getByRole('button',{name:'Schedule family time'}).click();
    a.ok((await saved()).plans.some(x=>x.kind==='diary'&&x.due===initialDay&&x.id==='family'));
    await booking.getByRole('button',{name:'Back to calendar',exact:true}).click();
    a.equal(await diary.getAttribute('data-view'),'day');
    a.deepEqual(errors,[]);
    console.log(`${viewport.width}×${viewport.height}: agenda, date selection, reachable time, booking, cancellation and alternate views passed`);
  }finally{await p.close();}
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
