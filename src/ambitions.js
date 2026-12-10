/* Six ways into one world. An ambition sets money, standing and who already knows your name.
   The two beginnings that need systems the game does not have yet say so on the card. */
(function(g){'use strict';
const list=[
 {id:'grassroots',label:'Start from the Grassroots',eyebrow:'Beginning one',photo:'pitch',
  line:'A district pitch, a handful of players and a name nobody knows yet. Find them, name the badge, build the ground.',
  path:'found',cash:0.6,reputation:44,intro:false,
  short:'A district pitch and a name nobody knows.'},
 {id:'staff',label:'Find a Job in Football',eyebrow:'Beginning two',photo:'job',
  line:'Ask for work at a club that already has a badge and a squad. Learn the trade from the inside before you run a team.',
  path:'apply',cash:0.8,reputation:46,intro:true,
  short:'Ask a club for work and learn the trade.',
  reach:'Football staff roles open later. This begins the manager route on the same road.'},
 {id:'unemployed',label:'Start Unemployed',eyebrow:'Beginning three',photo:'roads',
  line:'An open calendar and every door still shut. Your first task is to be chosen.',
  path:'apply',cash:0.55,reputation:40,intro:true,
  short:'An open calendar and every door still shut.'},
 {id:'existing',label:'Manage an Existing Club',eyebrow:'Beginning four',photo:'club',
  line:'A badge, a squad and a board already waiting. Take the seat and answer for results from the first match.',
  path:'apply',cash:1.25,reputation:58,intro:true,
  short:'A badge and a board already waiting.'},
 {id:'own',label:'Start Your Own Club',eyebrow:'Beginning five',photo:'ground',
  line:'Name it, badge it, sign the first players, open the ground. The whole club is yours to build.',
  path:'found',cash:1,reputation:50,intro:false,
  short:'Name it, badge it, sign the first players.'},
 {id:'global',label:'The Global Journey',eyebrow:'Beginning six',photo:'world',
  line:'Begin anywhere. Take the job that is offered, learn the league, move when the next country calls.',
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
const circumstance=c=>({money:moneyOption(c?.money).id,home:homeOption(c?.home).id});
const cashFactor=c=>moneyOption(c?.money).factor;
const homeFactor=c=>homeOption(c?.home).factor;
const homeLabel=c=>homeOption(c?.home).label;
const summary=c=>`${homeOption(c?.home).label}, ${moneyOption(c?.money).label.toLowerCase()} money`;
const api={list,money,home,ambition,conditions,moneyOption,homeOption,circumstance,cashFactor,homeFactor,homeLabel,summary};
g.TLAmbitions=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
