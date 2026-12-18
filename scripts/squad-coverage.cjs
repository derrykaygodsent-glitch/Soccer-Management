/* Rollout checklist. The queue is ordered by country; documented gaps are not work to retry by default. */
'use strict';
const A=require('../src/world-atlas'),V=require('../src/world-version'),EA=require('../src/ea-players.json');
const gaps=require('../src/data/squad-review-gaps.json');
const quotes=require('../src/data/verified-squads.json').marketValues?.players||{};

function coverage(edition=V.rosterEdition(), country=null){
  const reviews=V.editionClubs(edition);
  if(!reviews)throw Error(`Unknown roster edition: ${edition}`);
  // League membership for this save's edition, not today's baseline field.
  const atlas=A.forEdition(edition);
  const scope=country?atlas.countries.filter(({code})=>code===country.toUpperCase()):atlas.countries;
  if(!scope.length)throw Error(`Unknown country code: ${country}`);
  const countries=scope.map(({code,name,members})=>{
    const reviewed=[],flashscoreOnly=[],datedBaseline=[],needsSource=[],blockers=[],queue=[];
    let publicReferences=0,unquotedReviewedPlayers=0;
    for(const club of members){
      const squad=reviews[club.name];
      if(squad){
        reviewed.push(club.name);
        if(squad.method==='flashscore')flashscoreOnly.push(club.name);
        for(const [key] of squad.players){
          if(['flashscore','premier-league','laliga','serie-a','bundesliga','ligue-1','netherlands','liga-portugal'].includes(squad.method)?Object.hasOwn(squad.values||{},key):Object.hasOwn(quotes,`${club.id}:${key}`))publicReferences++;
          else unquotedReviewedPlayers++;
        }
        continue;
      }
      const baseline=(EA.clubs[`${code}:${club.name}`]?.players.length||0)>=11;
      (baseline?datedBaseline:needsSource).push(club.name);
      const gap=gaps[club.id];
      if(gap)blockers.push({club:club.name,clubId:club.id,...gap});
      else queue.push({club:club.name,clubId:club.id,baseline:baseline?'dated':'none'});
    }
    return {code,name,total:members.length,reviewed,flashscoreOnly,datedBaseline,needsSource,blockers,queue,
      passComplete:queue.length===0,publicReferences,unquotedReviewedPlayers};
  });
  const count=key=>countries.reduce((n,row)=>n+row[key].length,0);
  const sum=key=>countries.reduce((n,row)=>n+row[key],0);
  const summary={edition,total:sum('total'),reviewed:count('reviewed'),flashscoreOnly:count('flashscoreOnly'),
    datedBaseline:count('datedBaseline'),needsSource:count('needsSource'),documentedBlockers:count('blockers'),
    pendingPass:count('queue'),completedPasses:countries.filter(row=>row.passComplete).length,
    publicReferences:sum('publicReferences'),unquotedReviewedPlayers:sum('unquotedReviewedPlayers')};
  return {summary,countries};
}

function main(args){
  const countryArg=args.find(arg=>arg.startsWith('--country='));
  if(args.some(arg=>arg.startsWith('-')&&arg!==countryArg&&!['--json','--queue'].includes(arg))||countryArg==='--country='){
    throw Error('Usage: squad-coverage.cjs [edition] [--country=CODE] [--queue] [--json]');
  }
  const {summary,countries}=coverage(args.find(arg=>!arg.startsWith('-')),countryArg?.slice('--country='.length));
  // --queue lists the unresolved clubs that do not yet have a documented reason to skip them.
  if(args.includes('--queue')){
    const queue=countries.filter(c=>!c.passComplete).map(({code,name,queue})=>({code,name,clubs:queue}));
    if(args.includes('--json'))console.log(JSON.stringify({summary,queue},null,2));
    else{
      for(const {name,clubs} of queue){
        console.log(`${name} — ${clubs.length} to check`);
        for(const {club,clubId} of clubs)console.log(`  ${clubId}  ${club}`);
      }
      if(!queue.length)console.log('First pass complete: every club in scope is updated or has a documented blocker.');
    }
    return;
  }
  if(args.includes('--json'))console.log(JSON.stringify({summary,countries},null,2));
  else{
    console.table(countries.map(({name,total,reviewed,blockers,queue})=>({nation:name,total,updated:reviewed.length,blocked:blockers.length,toCheck:queue.length})));
    console.log(`${summary.reviewed}/${summary.total} squads updated (${summary.flashscoreOnly} Flashscore-only), ${summary.documentedBlockers} blocked, ${summary.pendingPass} not yet triaged.`);
    console.log(`${summary.publicReferences} public value references; ${summary.unquotedReviewedPlayers} players in updated squads use in-game estimates.`);
  }
}

if(require.main===module){
  try {main(process.argv.slice(2));}
  catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={coverage};
