'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
/* The Season Book archive: an index of sealed seasons, one season open at a time,
   results and retirements collapsed, and words when there is nothing yet. */
global.window=globalThis;
global.TLClubUI={esc:x=>String(x),art:()=>''};
global.TLTurnover={season:()=>2026};
global.TLManagerLife={pool:[],nations:{Ghana:['Asante Kotoko']},date:d=>String(d)};
require('../src/list-states.js');
require('../src/season-book.js');
const ghana={Ghana:{table:[['Asante Kotoko',38,30,74],['Hearts of Oak',38,28,70]],boot:['Steve Asante','Asante Kotoko',18],results:[['Asante Kotoko','Hearts of Oak',2,1],['Hearts of Oak','Asante Kotoko',1,1]],clubs:{'Asante Kotoko':'Asante Kotoko','Hearts of Oak':'Hearts of Oak'}}};
const book=(year,nations,departures=[])=>({year,departures,nations});

test('the Season Book index picks a sealed season and keeps the rest in the document',()=>{
  /* Saves append sealed seasons oldest first; the book reads them newest first. */
  const s={day:400,seasonBook:[book(2024,ghana),book(2025,ghana,[['Legend','Asante Kotoko','Ghana','GK',38]])]};
  const html=global.TLSeasonBook.render(s,'Ghana',{bookSeason:'2024'});
  const chips=[...html.matchAll(/data-book-season="(\d+)" aria-pressed="(true|false)"/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(chips,[['2025','false'],['2024','true']],'newest first, the picked season pressed');
  assert.match(html,/Showing season 2024 of 2 sealed seasons/);
  assert.match(html,/data-sb-season="2024"/);
  assert.match(html,/data-sb-season="2025" hidden/,'other seasons stay in the document, hidden');
  /* Disclosures render expanded (the standing contract), but only the picked season
     is in the document as visible content. */
  assert.match(html,/<details open><summary>Results · 2 matches/);
  assert.doesNotMatch(html,/data-sb-season="2025"><small>SEALED/,'only the picked season renders its block open');
  assert.match(html,/Retired players · Ghana/);
  assert.match(html,/Legend · GK · 38 · Asante Kotoko/);
});

test('without a saved pick the newest sealed season opens, and unknown picks fall back',()=>{
  const s={day:400,seasonBook:[book(2024,ghana),book(2025,ghana)]};
  assert.match(global.TLSeasonBook.render(s,'Ghana',{}),/data-book-season="2025" aria-pressed="true"/);
  assert.match(global.TLSeasonBook.render(s,'Ghana',{bookSeason:'1999'}),/data-book-season="2025" aria-pressed="true"/);
});

test('an unsealed archive says so in words and still shows the campaign card',()=>{
  const html=global.TLSeasonBook.render({day:100,seasonBook:[]},'Ghana',{});
  assert.match(html,/No sealed seasons yet/);
  assert.match(html,/The first season is sealed on 30 June/);
  assert.match(html,/CURRENT CAMPAIGN/);
  assert.doesNotMatch(html,/data-book-season/);
});
