'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const W = require('../src/manager-life');
const FA = require('../src/fa-hearing');
const Studio = require('../src/founder-studio');
const C = require('../src/club-crest');
const Hub = require('../src/club-hub');
const D = require('../src/data');
const Estate = require('../src/club-estate');
const Matchday = require('../src/league-matchday');
global.TLClubUI = {esc: value => String(value ?? '')};

const career = () => W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'founder-studio-test');
const design = s => Studio.values(s,{name:'Old  Harbour Athletic',nick:'Dockers',town:'Accra',ground:'The Salt Yard',badgeShape:'roundel',badgePattern:'hoops',badgeMark:'ship',badgeInitials:'OH',badgePrimary:'#28115d',badgeSecondary:'#ffd900',homeShirt:'#043220',homePattern:'stripes',awayShirt:'#fef2b4',thirdShirt:'#f97218'});

test('the studio is available out of season without accepting a filing or charging a fee', () => {
  const s = career(), v = design(s);
  s.day = FA.foundingWindow(s).close + 1;
  s.faWorksheet = v;
  const html = FA.application(s);
  a.match(html,/id="founderDesign"/);
  a.match(html,/Save club design/);
  a.match(html,/The Salt Yard/);
  a.doesNotMatch(html,/data-file-founder/);
  const fund = s.fund;
  a.throws(() => W.act(s,'register',v), /window closed/i);
  a.equal(s.fund,fund);
});

test('filed identity is frozen, survives reload and appears in the club and match', () => {
  let s = career(), v = design(s);
  s.day = FA.foundingWindow(s).open;
  s.fund = FA.terms(s).minimum;
  s.foundingPapers = {nation:'Ghana',due:s.day};
  s = W.act(s,'register',v);
  const id = s.draft.identity;
  a.equal(s.draft.name,'Old Harbour Athletic');
  a.equal(id.crest.initials,'OH');
  a.equal(id.kits.home.pattern,'stripes');
  s = JSON.parse(JSON.stringify(s));
  s.faWorksheet.ground = 'Unsaved change';
  a.match(FA.application(s),/The Salt Yard/);
  a.doesNotMatch(FA.application(s),/Unsaved change/);
  for(let i=0;s.draft && i<12;i++) s = W.act(s,'advance');
  a.deepEqual(s.club.identity,id);
  a.equal(Hub.kitOf(s).shirt,'#043220');
  a.equal(Hub.kitOf(s,{away:true}).shirt,'#fef2b4');
  a.equal(C.design(s.club.name,C.clubOptions(s.club)).mark,'ship');
  a.equal(Estate.venue(s),null,'the identity must not create a free ground');
  s.fund=1000000;
  s=W.act(s,'estateMotion','lease');
  a.equal(Estate.venue(s).name,'The Salt Yard');
  const opponent = 'Other team';
  for(const isHome of [true,false]) {
    const own = Number(isHome);
    const match = Matchday.replay({team:isHome?opponent:s.club.name,host:isHome?s.club.name:opponent,own,key:'founding-match',seed:14,day:s.day,tactics:[D.defaultTactics(),D.defaultTactics()]},s);
    const club=match.teams[own].club;
    a.deepEqual(club.identity,id);
    a.equal(club.primary,Studio.matchKit(s.club,isHome,D.CLUBS[1-own].primary).shirt);
    a.equal(club.stadium,'The Salt Yard');
    a.equal(match.venue,isHome?'The Salt Yard':opponent+' Ground');
  }
});

test('rejects unlisted designs and clashing shirts, escapes text and preserves legacy emblem choices', () => {
  const s=career(), v=design(s);
  a.match(Studio.valid(s,{...v,town:'London',badgeShape:'__proto__',badgePrimary:'red; background:url()',badgeInitials:'<b',awayShirt:v.homeShirt}).join(' '),/home town.*initials.*valid.*listed.*distinct/);
  a.match(Studio.preview(s,{...v,name:'<img src=x onerror=alert(1)>',badgePrimary:'"><script>'}),/&lt;img/);
  a.doesNotMatch(Studio.preview(s,{...v,ground:'<script>x</script>'}),/<script>/);
  a.equal(Studio.values(s,{name:'Legacy',emblem:'⚓'}).badgeMark,'ship');
  a.equal(Studio.matchKit({identity:Studio.identity(s,v)},false,v.awayShirt).shirt,v.thirdShirt);
});
