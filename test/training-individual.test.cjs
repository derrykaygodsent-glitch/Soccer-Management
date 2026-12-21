const test=require('node:test'),a=require('node:assert/strict');
const O=require('../src/staff-office');
const Room=require('../src/training-room');
const money=n=>'L'+Number(n||0).toLocaleString('en-GB');
global.TLManagerLife={date:d=>'Day '+d,iso:d=>'Day '+d,money};
global.TLLuma={format:money};
global.TLClubUI={esc:v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;'),art:()=>''};
const player={id:'young',name:'Kofi Mensah',pos:'CM',age:18,nation:'Ghana',club:'Kay FC',attrs:{corners:9,crossing:9,dribbling:9,finishing:9,firstTouch:9,freeKicks:9,passing:9,tackling:9,technique:9,acceleration:9,agility:9,balance:9,jumpingReach:9,naturalFitness:9,pace:9,stamina:9,strength:9}};
const make=()=>({id:'training-focus',club:{name:'Kay FC'},profile:{nation:'Ghana',name:'Manager'},staff:[],fund:500000,cash:5000,day:0,roster:[player.id],mail:[],plans:[]});

test('individual development focus is saved per roster player and guides eligible coach growth',()=>{
  const s=make();
  O.act(s,'trainingFocus',{id:player.id,attribute:'pace'});
  a.equal(s.trainingFocus[player.id],'pace');
  a.throws(()=>O.act(s,'trainingFocus',{id:player.id,attribute:'value'}),/valid individual training focus/);
  a.throws(()=>O.act(s,'trainingFocus',{id:'not-in-squad',attribute:'pace'}),/current squad player/);
  O.act(s,'staffHire','7|0');
  O.act(s,'staffDuty','7|1');
  for(const day of [7,14,21,28]){s.day=day;O.morning(s,[player]);}
  a.equal(s.playerGrowth[player.id].log[0].attribute,'pace');
  O.act(s,'trainingFocus',{id:player.id,attribute:''});
  a.equal(s.trainingFocus[player.id],undefined);
});

test('individual training can be delegated globally with per-player manager overrides',()=>{
  const s=make();
  a.throws(()=>O.act(s,'staffIndividualTrainingOwner','staff'),/Appoint an active/);
  O.act(s,'staffHire','7|0');
  O.act(s,'staffIndividualTrainingOwner','staff');
  a.equal(O.individualTrainingControl(s).owner,'staff');
  a.throws(()=>O.act(s,'trainingFocus',{id:player.id,attribute:'pace'}),/Take manager control/);
  O.act(s,'trainingFocusOverride',{id:player.id,owner:'manager'});
  O.act(s,'trainingFocus',{id:player.id,attribute:'pace'});
  a.equal(s.trainingFocus[player.id],'pace');
  a.equal(s.trainingFocusOverrides[player.id],true);
  O.act(s,'trainingFocusOverride',{id:player.id,owner:'staff'});
  a.equal(s.trainingFocus[player.id],undefined);
  a.equal(s.trainingFocusOverrides[player.id],undefined);
});

test('training page exposes saved individual focus controls alongside the existing team practice',()=>{
  const s=make();s.trainingFocus={[player.id]:'pace'};
  const html=Room.render(s,[player]);
  a.match(html,/Team practice/);
  a.match(html,/Individual training/);
  a.match(html,/data-training-focus/);
  a.match(html,/value="pace" selected/);
  a.match(html,/Player development/);
});
