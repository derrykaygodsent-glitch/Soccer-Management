/* Six ways into one world. An ambition sets money, standing and who already knows your name.
   The two beginnings that need systems the game does not have yet say so on the card. */
(function(g){'use strict';
const list=[
 {id:'grassroots',label:'Start from the Grassroots',eyebrow:'Beginning one',photo:'pitch',
  line:'Begin with limited resources in local and community football. Work your way up.',
  path:'found',cash:0.6,reputation:44,intro:false,
  short:'A district pitch and a name nobody knows.'},
 {id:'staff',label:'Find a Job in Football',eyebrow:'Beginning two',photo:'job',
  line:'Start as a staff member, as an analyst, a scout or a coach, and build your reputation.',
  path:'apply',cash:0.8,reputation:46,intro:true,
  short:'Ask a club for work and learn the trade.',
  reach:'Analysis, scouting and coaching desks are open now: produce work the department can use, and the manager’s job at that club is the way out.'},
 {id:'unemployed',label:'Start Unemployed',eyebrow:'Beginning three',photo:'roads',
  line:'Begin with no job, money or status. Create opportunities, make ends meet and find your way into football.',
  path:'apply',cash:0.55,reputation:40,intro:true,
  short:'An open calendar and every door still shut.'},
 {id:'existing',label:'Manage an Existing Club',eyebrow:'Beginning four',photo:'club',
  line:'Take charge of a club right away and chase success from day one.',
  path:'apply',cash:1.25,reputation:58,intro:true,
  short:'A badge and a board already waiting.'},
 {id:'own',label:'Start Your Own Club',eyebrow:'Beginning five',photo:'ground',
  line:'Build a club from the ground up. Choose a location, build facilities, recruit people and create your own legacy.',
  path:'found',cash:1,reputation:50,intro:false,
  short:'Name it, badge it, sign the first players.'},
 {id:'global',label:'The Global Journey',eyebrow:'Beginning six',photo:'world',
  line:'Start with freedom. Travel, explore opportunities, take short term roles and see where life takes you.',
  path:'apply',cash:1.5,reputation:52,intro:true,
  short:'Begin anywhere and move when the call comes.',
  reach:'Short term contracts abroad open later. This begins with the world already in play.'}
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
  intro:road==='apply',reach:match?(a.reach||''):''};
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
