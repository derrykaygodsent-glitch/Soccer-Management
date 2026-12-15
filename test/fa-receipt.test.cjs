const test=require('node:test'),a=require('node:assert/strict'),W=require('../src/manager-life'),F=require('../src/fa-hearing'),C=require('../src/currency');
test('the local FA gives the exact blocker, issues a dated receipt, and cannot charge twice',()=>{
 const s=W.create({name:'Nia',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'receipt');
 const form={name:'Harbour Vale',nick:'Gulls',emblem:W.emblems[0]};
 const terms=F.terms(s);
 s.day=F.foundingWindow(s).open;
 s.fund=terms.minimum;
 a.throws(()=>W.act(s,'register',form),/Prepare the local/);
 a.throws(()=>W.act(s,'foundingPapers',{paper0:'yes'}),/all of the local document checks/);
 const filed=W.act(s,'foundingPapers',{paper0:'yes',paper1:'yes'});
 a.throws(()=>W.act(filed,'register',form),/paperwork will be ready/);
 filed.day=filed.foundingPapers.due;
 filed.fund=terms.minimum-100;
 a.deepEqual(F.blockers(filed,form,W.emblems),[`Add ${C.format(100,'Ghana')} to club savings. Personal cash does not count.`]);
 filed.fund=terms.minimum;
 const next=W.act(filed,'register',form);
 a.deepEqual(next.faWorksheet,form);
 a.match(next.mail[0].text,new RegExp(W.date(next.draft.hearing.due)+' at 10:00'));
 a.equal(next.fund,terms.reserve);
 a.throws(()=>W.act(JSON.parse(JSON.stringify(next)),'register',form),/already with the FA/);
});

test('a refused first bid has a late correction hearing before league filing',()=>{
 const s=W.create({name:'Nia',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'correction');
 const window=F.foundingWindow(s),form={name:'Harbour Vale',nick:'Gulls',emblem:W.emblems[0]};
 s.day=window.close+2;
 s.faDecision={day:s.day,year:window.year,ok:false,reason:'Another bid was stronger.'};
 s.foundingPapers={nation:'Ghana',due:s.day};s.fund=F.terms(s).minimum;
 a.equal(F.foundingWindow(s).retry,true);
 const filed=W.act(s,'register',form);
 a.equal(filed.faRetryYear,window.year);
 a.equal(filed.draft.foundingYear,window.year);
 a.equal(F.foundingWindow({...s,faRetryYear:window.year}).active,false);
});
