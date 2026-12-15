/* Who the manager is before the first match.

   Two things on the create screen used to be decoration. "Personality" was a locked tab: the game
   modelled a manager's style only after a dozen press answers, so there was nothing honest to put
   behind the tab and it was disabled rather than faked. "Preferred language" was recorded on the
   profile and read by nothing at all.

   This module is the small amount of machinery both needed. A temperament and a press manner shift
   three of the readings a career keeps - board confidence, supporter confidence and dressing-room
   trust - at the moment the file is opened; a first job in a country whose language the manager does
   not speak costs him part of the dressing room until he has worked for it. No new statistics: the
   same numbers, moved at the start instead of at fifty.

   Media reputation is deliberately not on the list. What the press thinks of a manager is what his
   record has earned (manager-standing.js) and what he then does in the room; a form cannot award it.

   Deliberately small. A manager's style still emerges from what he actually says in the press room;
   these choices name where he starts, not where he ends up. */
(function(g){
'use strict';

/* Temperament. Each option lists the readings it moves when the career begins. */
const TEMPERAMENTS=[
  {id:'players',label:'A players’ manager',line:'You win the room first and argue with the board later.',
    note:{dressingRoom:8,boardTrust:-3,supporterTrust:1}},
  {id:'board',label:'The board’s manager',line:'You speak the language of budgets, targets and the long term.',
    note:{boardTrust:8,dressingRoom:-3,supporterTrust:-2}},
  {id:'media',label:'Front foot with the press',line:'You take the cameras on and use them before they use you.',
    note:{supporterTrust:5,dressingRoom:-2,boardTrust:-2}},
  {id:'steady',label:'Even-handed',line:'No side of the club gets a louder voice than another.',
    note:{boardTrust:2,supporterTrust:2,dressingRoom:2}}
];

/* How he deals with the microphone. */
const PRESS_MANNER=[
  {id:'open',label:'Open',line:'Answer the question that was asked, then one more.',
    note:{supporterTrust:3,boardTrust:-1}},
  {id:'guarded',label:'Guarded',line:'Say only what the club needs you to say.',
    note:{boardTrust:3,supporterTrust:-1}},
  {id:'straight',label:'Straight',line:'Say what you think and take the consequences in the morning.',
    note:{supporterTrust:2,boardTrust:-2}}
];

const READING_NAMES={boardTrust:'Board confidence',supporterTrust:'Supporter confidence',dressingRoom:'Dressing-room trust'};
const byId=list=>Object.fromEntries(list.map(x=>[x.id,x]));
const TEMP_BY_ID=byId(TEMPERAMENTS),PRESS_BY_ID=byId(PRESS_MANNER);
/* A file with no choice on it is even-handed and open - not whichever option happens to be last. */
const DEFAULT_TEMPERAMENT='steady',DEFAULT_MANNER='open';

function pick(map,id,fallback){return map[id]||map[fallback];}
/* The full shift for a profile, clamped per reading afterwards. */
function shifts(profile){
  const p=profile||{},out={boardTrust:0,supporterTrust:0,dressingRoom:0};
  for(const note of [pick(TEMP_BY_ID,p.temperament,DEFAULT_TEMPERAMENT).note,pick(PRESS_BY_ID,p.pressManner,DEFAULT_MANNER).note])
    for(const [k,v] of Object.entries(note))if(k in out)out[k]+=v;
  return out;
}
/* Reads better as "+8 dressing room · −3 board confidence" under the choice. */
function noteText(note){
  return Object.entries(note).map(([k,v])=>`${v>0?'+':'−'}${Math.abs(v)} ${READING_NAMES[k].toLowerCase()}`).join(' · ');
}
function labelOf(profile){return pick(TEMP_BY_ID,profile?.temperament,DEFAULT_TEMPERAMENT).label;}
function mannerOf(profile){return pick(PRESS_BY_ID,profile?.pressManner,DEFAULT_MANNER).label;}

/* The tongues of the world the game plays in. A manager speaks the one he came up in unless he
   chose otherwise on the form. */
const TONGUES={England:'English',Spain:'Spanish',Italy:'Italian',Germany:'German',France:'French',
  Netherlands:'Dutch',Portugal:'Portuguese',Turkey:'Turkish',Poland:'Polish',Brazil:'Portuguese',
  Argentina:'Spanish',Colombia:'Spanish','United States':'English',Mexico:'Spanish',Japan:'Japanese',
  'Saudi Arabia':'Arabic',Ghana:'English',Nigeria:'English',Egypt:'Arabic',Kenya:'Swahili'};
const tongue=nation=>TONGUES[nation]||'English';
/* A first job in your own language is worth part of a dressing room; one in another tongue costs
   the same again until the words land. Zero when the country is unknown to the map. */
const LANGUAGE_AT_HOME=4, LANGUAGE_FOREIGN=-3;
function languageShift(profile,nation){
  if(!nation||!Object.hasOwn(TONGUES,nation))return 0;
  const spoken=tongue(nation),mine=profile?.lang||tongue(profile?.nation);
  return spoken===mine?LANGUAGE_AT_HOME:LANGUAGE_FOREIGN;
}

g.TLManagerCharacter={TEMPERAMENTS,PRESS_MANNER,shifts,noteText,labelOf,mannerOf,tongue,
  languageShift,READING_NAMES,LANGUAGE_AT_HOME,LANGUAGE_FOREIGN};
if(typeof module!=='undefined')module.exports=g.TLManagerCharacter;
})(typeof window==='undefined'?globalThis:window);
