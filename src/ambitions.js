/* Three doors into one world, and one of them is still being built. An ambition sets the
   money you arrive with, the standing you are given and whether a board already knows your name. */
(function(g){'use strict';
const list=[
 {id:'existing',label:'Manage an Existing Club',photo:'club',path:'apply',cash:1.25,reputation:33,intro:false,
  line:'Take over a club that is already playing its season. A board, a squad and a table you did not build.',
  short:'Any club, any league. What it is really worth is not written on the door.'},
 {id:'own',label:'Start Your Own Club',photo:'ground',path:'found',cash:1,reputation:50,intro:false,
  line:'Build a club from the ground up: a place to play, a badge, a first squad and a legacy that is yours.',
  short:'Name it, badge it, sign the first players.'},
 /* The staff road is designed but not built: it needs analyst, scouting and coaching desks,
    departmental budgets and a sporting director who sets the targets. The door stays shut
    and says so, rather than opening onto a manager's job with a different job title. */
 {id:'staff',label:'Find a Job in Football',photo:'job',path:'apply',cash:0.8,reputation:46,intro:true,locked:true,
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
/* Six starting situations, drawn from the reference sheet. Each one is a real pair of
   money and housing factors, so the situation panel and the household bill agree. */
const situations=[
 {id:'modest',label:'Modest Life',line:'A simple start with limited money and basic living.',icon:'home',money:'steady',home:'rented'},
 {id:'comfortable',label:'Comfortable Start',line:'A stable life with a job, savings and independence.',icon:'cash',money:'comfortable',home:'rented'},
 {id:'family',label:'Family Responsibilities',line:'Start with dependants (e.g. partner, children or parents).',icon:'family',money:'steady',home:'family'},
 {id:'business',label:'With a Side Business',line:'Begin with a small business for extra income.',icon:'shop',money:'comfortable',home:'family'},
 {id:'expectations',label:'High Expectations',line:'A privileged start with good finances and connections.',icon:'star',money:'comfortable',home:'owned'},
 {id:'tough',label:'A Tough Start',line:'Face early challenges such as debt, health or a past setback.',icon:'alert',money:'thin',home:'rented'}
];
/* Difficulty moves the money you arrive with, and nothing else yet. */
const difficulty=[
 {id:'story',label:'Story',line:'More life and story freedom',detail:'A forgiving world with room for the story to breathe.',factor:1.15},
 {id:'balanced',label:'Balanced',line:'A realistic experience',detail:'A realistic experience with a good mix of opportunities and challenges.',factor:1},
 {id:'hard',label:'Hard',line:'Greater challenges',detail:'A testing journey where every good result is earned.',factor:0.85},
 {id:'legend',label:'Legend',line:'A demanding journey',detail:'A demanding journey that asks everything of you and gives little back.',factor:0.7}
];
const findSituation=id=>find(situations,id);
const situationFor=c=>findSituation(c?.situation)||situations.find(x=>x.money===moneyOption(c?.money).id&&x.home===homeOption(c?.home).id)||situations[0];
const difficultyOption=id=>find(difficulty,id)||find(difficulty,'balanced');
const difficultyFactor=c=>difficultyOption(c?.difficulty).factor;
const fallback={id:'own',path:'found',cash:1,reputation:50,intro:false};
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
  cash:match?a.cash:fallback.cash,reputation:match?a.reputation:fallback.reputation,
  intro:match?a.intro:road==='apply',reach:match?(a.reach||''):''};
}
const moneyOption=id=>find(money,id)||find(money,'steady');
const homeOption=id=>find(home,id)||find(home,'rented');
const circumstance=c=>({money:moneyOption(c?.money).id,home:homeOption(c?.home).id,situation:situationFor(c).id,difficulty:difficultyOption(c?.difficulty).id});
const cashFactor=c=>moneyOption(c?.money).factor;
const homeFactor=c=>homeOption(c?.home).factor;
const homeLabel=c=>homeOption(c?.home).label;
const summary=c=>`${homeOption(c?.home).label}, ${moneyOption(c?.money).label.toLowerCase()} money`;
const api={list,money,home,situations,difficulty,ambition,conditions,moneyOption,homeOption,circumstance,cashFactor,homeFactor,homeLabel,summary,situationFor,difficultyOption,difficultyFactor};
g.TLAmbitions=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
