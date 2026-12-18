/* Three doors into one world, and one of them is still being built. An ambition sets the
   money you arrive with, the standing you are given and whether a board already knows your name. */
(function(g){'use strict';
const list=[
 {id:'existing',label:'Manage an Existing Club',photo:'club',path:'apply',cash:1.25,intro:false,
  line:'Take over a club that is already playing its season. A board, a squad and a table you did not build.',
  short:'Any club, any league. What it is really worth is not written on the door.'},
 {id:'own',label:'Start Your Own Club',photo:'ground',path:'found',cash:1,intro:false,
  line:'Build a club from the ground up: a place to play, a badge, a first squad and a legacy that is yours.',
  short:'Name it, badge it, sign the first players.'},
 /* The staff road is designed but not built: it needs analyst, scouting and coaching desks,
    departmental budgets and a sporting director who sets the targets. The door stays shut
    and says so, rather than opening onto a manager's job with a different job title. */
 {id:'staff',label:'Find a Job in Football',photo:'job',path:'apply',cash:0.8,intro:true,locked:true,
  line:'Learn the trade as an analyst, a scout or a coach, with targets set by the people above you.',
  short:'A department, a budget and a boss who sets the target.',
  note:'Opens later. A staff career needs its own desks, departmental budgets and a sporting director to answer to.'}
];
const money=[
 {id:'thin',label:'Thin',line:'A little put by, nothing spare.',factor:0.7},
 {id:'steady',label:'Steady',line:'Two months of breathing room.',factor:1},
 {id:'comfortable',label:'Comfortable',line:'A cushion behind you.',factor:1.5}
];
const home=[
 {id:'family',label:'Family home',line:'Bills shared with the family.',factor:0.7},
 {id:'rented',label:'Rented flat',line:'Bills of your own each week.',factor:1},
 {id:'owned',label:'Your own place',line:'A mortgage to carry each week.',factor:1.3}
];
/* Four starting situations. Each one is not a mood but a set of numbers the career can keep:
   the money you arrive with, the rent you carry, the work that pays you, what you already
   founded, what you owe and how much rope the people above you give you. The three that are
   not plain are the three the player asked about: a business that is already trading, a
   privileged start that comes with expectation, and a start in arrears. */
const situations=[
 {id:'modest',label:'Modest Life',line:'A steady cushion, a rented flat and no job waiting for you.',icon:'home',
  money:'steady',home:'rented',post:0,venture:false,debt:0,connections:0,patience:'Normal',
  what:'You arrive with two months of breathing room and nothing else arranged. Paid work in the district is how the rent gets paid until football does.',
  gives:['No post waiting','Find work yourself']},
 {id:'business',label:'With a Side Business',line:'A paid post covers the rent; a kit stall is already trading.',icon:'shop',
  money:'steady',home:'rented',post:120,venture:true,debt:0,connections:1,patience:'Normal',
  what:'You come with work already lined up: a part-time coaching post that pays every week, and a kit-printing stall that is open on day one and pays its takings weekly.',
  gives:['Weekly post','Stall trading day one']},
 {id:'expectations',label:'High Expectations',line:'Money and contacts before day one, and people who expect you to use them.',icon:'star',
  money:'comfortable',home:'owned',post:600,venture:false,debt:0,connections:2,patience:'High',
  what:'A salaried post, a mortgaged place and a network that opens doors. The trade is the expectation: a board and a press that measure you against the start you were given.',
  gives:['Salaried post','Contacts','Less patience']},
 {id:'tough',label:'A Tough Start',line:'Arrears, no work and a thin wallet. The hardest road in the game.',icon:'alert',
  money:'thin',home:'family',post:0,venture:false,debt:900,connections:0,patience:'Low',
  what:'No post, a family sofa and personal arrears that are paid down out of your own wallet every week until they are gone. Every week you must find paid work and hold the dream together.',
  gives:['Arrears to clear','No post','Thin wallet']}
];
const findSituation=id=>find(situations,id);
const plain={post:0,venture:false,debt:0,connections:0,patience:'Normal',gives:[]};
/* Effects belong to a situation that was actually chosen. A career made before situations existed
   carries its money and its rent, and nothing it never agreed to. */
const effectsOf=id=>id?(findSituation(id)||situations[0]):plain;
const situationFor=c=>findSituation(c?.situation)||situations.find(x=>x.money===moneyOption(c?.money).id&&x.home===homeOption(c?.home).id)||situations[0];
const fallback={id:'own',path:'found',cash:1,intro:false};
const find=(set,id)=>set.find(x=>x.id===id);
const ambition=id=>find(list,id);
/* A career made before ambitions existed, or one whose road is set directly, still starts honestly. */
function conditions(id,path){
 const a=ambition(id);
 const wanted=path||(a?a.path:fallback.path);
 const road=['found','apply'].includes(wanted)?wanted:a?a.path:fallback.path;
 const match=a&&a.path===road;
 const id2=match?a.id:(road==='apply'?'existing':'own');
 return {id:id2,label:match?a.label:(road==='apply'?'A manager job':'Your own club'),path:road,
  cash:match?a.cash:fallback.cash,
  intro:match?a.intro:road==='apply',reach:match?(a.reach||''):''};
}
const moneyOption=id=>find(money,id)||find(money,'steady');
const homeOption=id=>find(home,id)||find(home,'rented');
const circumstance=c=>({money:moneyOption(c?.money).id,home:homeOption(c?.home).id,situation:situationFor(c).id});
const cashFactor=c=>moneyOption(c?.money).factor;
const homeFactor=c=>homeOption(c?.home).factor;
const homeLabel=c=>homeOption(c?.home).label;
const summary=c=>`${homeOption(c?.home).label}, ${moneyOption(c?.money).label.toLowerCase()} money`;
const api={list,money,home,situations,ambition,conditions,moneyOption,homeOption,circumstance,cashFactor,homeFactor,homeLabel,summary,situationFor,effectsOf};
g.TLAmbitions=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
