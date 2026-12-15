/* Negotiated professional terms are private career state. The catalogue is read-only. */
(function(g){'use strict';
const Books=g.TLBooks||require('./club-books');
const showMoney=n=>(g.TLLuma||require('./luma')).format(n);const F=g.TLFASeason||require('./fa-season');
const quote=(p,s)=>{const h=(g.TLPlayerMind||require('./player-intelligence')).personality(p);const base=Math.max(30,Math.round((30+Math.sqrt(p.value||0)*.65)*(1+(h.ambition-10)*.008)/5)*5);return s?(g.TLEconomy||require('./world-economy')).adjust(s,s.profile?.nation||p.nation,base,'wages'):base;};
const request=(s,p)=>(g.TLFootballMemory||require('./football-memory')).wage(s,p,s.contracts?.[p.id]?Math.round(quote(p,s)*(1-((g.TLPlayerMind||require('./player-intelligence')).personality(p).loyalty-10)*.007)):quote(p,s));
/* An agent is a person, not a letterhead: every represented player has one named agent at a firm.
   `representative` still answers with the firm, because that is what older saves store. */
const AGENCIES=['Meridian Player Bureau','First Eleven Agency','Harbour Sports Partners','District Football Group'];
const AGENT_FIRST=['Nadia','Stefan','Iona','Leon','Mara','Tobias','Priya','Rowan','Camille','Bashir','Ellis','Sofia'];
const AGENT_LAST=['Vale','Keller','Rook','Dawson','Moreau','Foster','McKay','Haddad','Brandt','Soro','Lowry','Bianchi'];
function agentOf(p){
 if(!p||(!p.club&&!p.professional))return null;
 const d=g.TLData||require('./data'),seed=d.seedFor(p.id);
 const k=Math.abs(seed);
 return {id:'agent-'+k%9973,name:AGENT_FIRST[k%AGENT_FIRST.length]+' '+AGENT_LAST[Math.floor(k/7)%AGENT_LAST.length],agency:AGENCIES[k%AGENCIES.length]};
}
function representative(p){const a=agentOf(p);return a?a.agency:null;}
/* The agent's face comes from the same character engine as everyone else, keyed by the agent id. */
function agentFace(a){
 const CH=g.TLCharacters||(typeof require==='function'?(()=>{try{return require('./characters')}catch{return null}})():null);
 if(!CH||!a)return '';
 return `<span class="tl-av" style="--av:34px">${CH.head(CH.keyFor('agent',a.id),CH.hintsFor(a.name,{age:30+Math.abs(CH.keyFor('agent',a.id).length)%26,role:'Agent'}))}</span>`;
}
function packageFor(p,wage,mode='standard',term=730){const agent=representative(p),bonus=agent?wage*(mode==='clause'?1:3):0,fee=agent?wage*(1+(g.TLData||require('./data')).seedFor(agent)%3):0,release=mode==='clause'?Math.max(100,Math.round((p.value||0)*.9)):0;return {agent,bonus,fee,release,wage,term,commitment:wage*Math.floor(term/7)+bonus+fee};}
function priority(p){return p.age<=23?'A route into the first team. A shorter commitment leaves room to reassess if minutes are scarce.':'Security over the length of the contract, or the freedom to move when another club meets a release price.';}
function brief(s,p){if(!p||!s.club)throw Error('Choose a player and take charge of a club first.');(s.agentBriefs||={})[p.id]=true;}
function leave(s,p){const i=s.plans.findIndex(x=>x.id===p?.id&&x.kind==='contractTalk');if(i<0)throw Error('No pending contract proposal.');s.plans.splice(i,1);s.mail.unshift({day:s.day,from:'Player representative',playerId:p.id,text:`You withdrew the proposal to ${p.name}. No signing costs were paid.`});}
function offer(s,p,mode){if(s.loans?.[p?.id]||s.plans.some(e=>e.kind==='marketDeal'&&e.id===p?.id)||!s.club||s.legacy?.exit||!p||(!p.local&&!s.roster.includes(p.id))||p.club&&p.club!==s.club.name)throw Error('A registered club and an available player are required.');if(s.practice||s.leagueSession)throw Error('Finish the match first.');if(s.people?.[p.id]?.until>s.day||s.plans.some(x=>['contractTalk','reply'].includes(x.kind)&&x.id===p.id))throw Error('This player is already away or in talks.');const old=s.contracts?.[p.id];if(old&&old.end-s.day>90)throw Error('Renewal talks open in the last 90 days.');const wage=['standard','clause','pathway'].includes(mode)?request(s,p):mode==='economy'?Math.max(1,Math.floor(request(s,p)*.8)):0;const term=['standard','clause'].includes(mode)?730:365,pack=packageFor(p,wage,mode,term);if(mode==='pathway'&&p.age>23||mode==='clause'&&!pack.agent)throw Error('Those terms are not available.');if(!wage||s.fund<wage*4+pack.bonus+pack.fee)throw Error('Keep at least four weeks of the proposed wage in club funds.');s.plans.push({kind:'contractTalk',asked:request(s,p),id:p.id,due:s.day+2,...pack,mode,club:s.club.name});}
function decision(s,event,p){if(!s.club||s.legacy?.exit||!p||event.club&&s.club.name!==event.club)return;/* Terms can arrive on the plan itself or in its pack; either way nothing is signed on NaN. */const pack=event.pack||{},num=k=>Number(event[k]??pack[k])||0;event={...event,term:num('term')||730,wage:num('wage')||request(s,p),bonus:num('bonus'),fee:num('fee'),release:num('release'),agent:event.agent??pack.agent};const mail=text=>s.mail.unshift({day:s.day,from:'Player representative',playerId:p.id,text,report:{title:p.name+' · contract decision',facts:[['Player wage',showMoney(event.wage)+' / week'],['Signing bonus',showMoney(event.bonus||0)],['Agent fee',showMoney(event.fee||0)]],body:[event.agent?'Negotiations were handled by '+(agentOf(p)?.name||event.agent)+' of '+event.agent+'.':'The player discussed terms directly.',priority(p)]}});if(event.wage<(event.asked??request(s,p))){mail(`${p.name} declined the shorter deal and wants ${showMoney(event.asked??request(s,p))} per week. You can submit improved terms in the player file.`);return;}if(s.fund<event.wage*4+(event.bonus||0)+(event.fee||0)){mail(`Talks with ${p.name} ended: insufficient club reserves.`);return;}if(event.mode==='pathway'){try{(g.TLFootballMemory||require('./football-memory')).create({...s,roster:[...new Set([...s.roster,p.id])],footballPromises:(s.footballPromises||=[])},p,1);}catch{mail('No agreement: a league start could not be promised on the current schedule. Offer standard terms instead.');return;}}s.fund-=(event.bonus||0)+(event.fee||0);if(event.bonus)Books.spend(s,'fees',event.bonus);if(event.fee)Books.spend(s,'agents',event.fee);const renewal=!!s.contracts?.[p.id];(s.contracts||={})[p.id]={name:p.name,club:s.club.name,agent:event.agent,release:event.release||0,wage:event.wage,end:s.day+event.term,payDay:s.day+7,arrears:0,...(renewal?{payDay:s.contracts[p.id].payDay,arrears:s.contracts[p.id].arrears}: {})};if(!s.roster.includes(p.id))s.roster.push(p.id);const yrs=Math.max(1,Math.round((s.contracts[p.id].end-s.day)/365));const text=`${p.name} ${renewal?'renewed with':'signed for'} ${s.club.name} on a ${yrs}-year deal.`;mail(text);(s.transferWire||=[]).unshift({day:s.day,id:p.id,text});s.transferWire.length=Math.min(80,s.transferWire.length);}
function namesOf(list){const n=list.map(x=>x.name);return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' and '+n[n.length-1];}
function morning(s){const expiring=[],leaving=[];for(const [id,c] of Object.entries(s.contracts||{})){if(c.payDay<=s.day){c.arrears+=c.wage;c.payDay=s.day+7;}const paid=Math.min(Math.max(0,s.fund),c.arrears);s.fund-=paid;c.arrears-=paid;if(paid)Books.spend(s,'wages',paid);if(c.arrears&&c.payDay===s.day+7)s.mail.unshift({day:s.day,from:'Club accountant',text:`Wages the club still owes ${c.name}: ${showMoney(c.arrears)}.`});if(c.end-s.day===90)expiring.push({id,name:c.name,end:c.end,wage:c.wage});if(c.end<=s.day||!s.roster.includes(id)){if(c.arrears)(s.wageDebts||=[]).push({name:c.name,amount:c.arrears});s.roster=s.roster.filter(x=>x!==id);delete s.contracts[id];delete (s.approached||{})[id];leaving.push({id,name:c.name});}}
/* The secretary writes one memo a day. A letter per player only repeated itself. */
if(expiring.length)s.mail.unshift({day:s.day,from:'Club secretary',topic:'expiry',playerId:expiring[0].id,players:expiring,text:`${namesOf(expiring)} ${expiring.length===1?'enters':'enter'} the final 90 days. Renew in the player file.`});
if(leaving.length)s.mail.unshift({day:s.day,from:'Club secretary',topic:'departure',players:leaving,text:`${namesOf(leaving)} ${leaving.length===1?'is':'are'} off the payroll.`});
for(const debt of s.wageDebts||[]){const n=Math.min(Math.max(0,s.fund),debt.amount);debt.amount-=n;s.fund-=n;if(n)Books.spend(s,'wages',n);}if(s.wageDebts)s.wageDebts=s.wageDebts.filter(d=>d.amount);}
function breakdown(pack,money){return `<dl class="report-facts">${[['Weekly wage',money(pack.wage)],['Player signing bonus',money(pack.bonus)],['Agency fee',money(pack.fee)],['Full term incl. fees',money(pack.commitment)]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;}
function day(d){const iso=g.TLManagerLife.iso(Number(d));const x=new Date(iso+'T12:00:00Z');return Number.isNaN(x.getTime())?iso:x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});}
function render(s,p){if(!s.club||s.legacy?.exit||(!p.local&&!s.roster.includes(p.id))||s.loans?.[p.id])return '';const W=g.TLManagerLife,e=g.TLClubUI.esc,c=s.contracts?.[p.id],agent=representative(p),talk=s.plans.find(x=>x.kind==='contractTalk'&&x.id===p.id),btn=(mode,label)=>`<button data-life="contractOffer" data-v="${mode}|${e(p.id)}">${label}</button>`,w=request(s,p);const ag=agentOf(p);return `<section class="rec-box"><small>${ag?`${agentFace(ag)} ${e(ag.name)} · ${e(ag.agency)}`:agent?e(agent):'DIRECT CONVERSATION'} · PROFESSIONAL TERMS</small><h3>${e(p.name)} · contract desk</h3>${c?`<p>${W.money(c.wage)} / week · expires ${day(c.end)}${c.release?' · release price '+W.money(c.release):''}</p>`:''}${s.agentBriefs?.[p.id]?`<p><b>Player priority:</b> ${priority(p)}</p>`:btn('ask','Ask what matters to the player')}${talk?`<p>Proposal delivered. Reply due ${day(talk.due)}.</p>${btn('leave','Withdraw without signing')}`:!c||c.end-s.day<=90?['standard','economy',...(p.age<=23?['pathway']:[]),...(agent?['clause']:[])].map(mode=>{const pack=packageFor(p,mode==='economy'?Math.max(1,Math.floor(w*.8)):w,mode,['standard','clause'].includes(mode)?730:365);return `<details open><summary>${({standard:'Two-year agreement',economy:'Counter with a lower wage',pathway:'One year · promise a league start',clause:'Counter with a release clause'})[mode]}</summary>${breakdown(pack,W.money)}<p>${mode==='pathway'?'One start in the next three available league fixtures. The club records and reviews this promise.':pack.release?'Other clubs can trigger a sale at '+W.money(pack.release)+'.':'No release clause.'} Answer in two days. Signing costs are paid only on acceptance.</p>${btn(mode,'Send proposal')}</details>`;}).join(''):''}</section>`;}
/* ---- the squad you inherit already has terms ------------------------------
   An appointed manager walks into twenty-four players on existing contracts.
   The bill is a share of the club's own money, split by what each man would ask
   for, so the wage line is real from the first week and the club can pay it. */
function inherit(s, pool) {
  if (!s.club || s.legacy?.exit) return 0;
  const contracts = (s.contracts ||= {});
  const roster = s.roster || [];
  if (!roster.some(id => !contracts[id])) return 0;
  const byId = new Map();
  for (const p of pool || []) byId.set(p.id, p);
  const open = roster.map(id => byId.get(id)).filter(p => p && !p.local && !contracts[p.id] && p.club === s.club.name);
  if (!open.length) return 0;
  const size = Math.max(14, roster.length);
  const bill = Math.min(4000, Math.max(250, Math.round((s.fund || 0) * 0.009)));
  const per = bill / size;
  const avg = open.reduce((n, p) => n + quote(p, s), 0) / open.length || 1;
  for (const p of open) {
    const seed = (g.TLData || require('./data')).seedFor('contract:' + s.id + ':' + p.id);
    contracts[p.id] = {
      name: p.name, club: s.club.name,
      wage: Math.max(20, Math.round(per * (quote(p, s) / avg) / 5) * 5),
      release: 0, agent: null, payDay: s.day + 7, arrears: 0,
      end: s.day + 90 + seed % 800, inherited: true,
    };
  }
  return open.length;
}
/* A player at another club is on terms too. They are generated once from his own
   seed and kept in the save, so the board, the file and the negotiation all read
   the same wage and the same expiry. Nothing is invented per render. */
function deal(s, p) {
  if (!p) return null;
  if (s.contracts?.[p.id]) return s.contracts[p.id];
  if (!p.club) return null;
  const store = (s.marketDeals ||= {});
  const key = p.club + '|' + p.id;
  if (!store[key]) {
    const seed = (g.TLData || require('./data')).seedFor('deal:' + key);
    store[key] = {
      wage: Math.max(20, Math.round(quote(p, s) * (0.7 + (seed % 70) / 100) / 5) * 5),
      end: s.day + 60 + ((seed >>> 3) % 1000), club: p.club,
    };
  }
  return store[key];
}
const api={priority,breakdown,brief,leave,representative,agentOf,agentFace,packageFor,offer,decision,morning,render,quote,inherit,deal};g.TLContracts=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
