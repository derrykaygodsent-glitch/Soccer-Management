/* Validate and append a sourced squad batch, without changing existing editions.
   node scripts/import-flashscore-squads.cjs <capture.json> [--write]
   Dry run by default. No network requests, name matching across clubs, or fallback data sources. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const atlas=require('../src/world-atlas');
const catalogue=path.join(__dirname,'../src/data/verified-squads.json');
// allCountries so membership-overlay clubs (top-flight lineups) resolve alongside the base atlas.
const members=new Map(atlas.allCountries.flatMap(c=>c.members.map(m=>[m.id,{name:m.name,nation:c.name}])));
const roles={Goalkeepers:'GK',Defenders:'DC',Midfielders:'CM',Forwards:'ST'};
const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const slug=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function isFlashscore(s){
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^(www\.)?flashscore\.(com|co\.uk|com\.ng|com\.au|ca|co\.ke|co\.za)$/.test(u.hostname);}catch{return false;}
}
function sourcePath(s,host,pattern){
  try{const u=new URL(s);return u.protocol==='https:'&&u.hostname===host&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&pattern.test(u.pathname);}catch{return false;}
}
const leagueNews=s=>sourcePath(s,'www.premierleague.com',/^\/en\/news\/\d+\/[a-z0-9-]+\/?$/);
const laligaClubs={
  'real-madrid':'real-madrid',
  'athletic-club':'athletic-club',
  'deportivo-la-corua':'rc-deportivo',
  'atltico-madrid':'atletico-de-madrid',
  'getafe':'getafe-cf',
  'barcelona':'fc-barcelona',
  'valencia':'valencia-cf',
  'mlaga':'malaga-cf',
  'real-betis':'real-betis',
  'rayo-vallecano':'rayo-vallecano',
  'levante':'levante-ud',
  'alavs':'d-alaves',
  'elche':'elche-c-f',
  'sevilla':'sevilla-fc',
  'celta-vigo':'rc-celta',
  'espanyol':'rcd-espanyol',
  'real-sociedad':'real-sociedad',
  'villarreal':'villarreal-cf',
  'osasuna':'c-a-osasuna',
  'racing-santander':'r-racing-club',
};
const isLaLigaSquad=(url,id)=>id?.startsWith('ESP-')&&Object.hasOwn(laligaClubs,id.slice(4))&&
  sourcePath(url,'www.laliga.com',new RegExp(`^/en-GB/clubs/${laligaClubs[id.slice(4)]}/squad$`));
const serieAClubs={
  'ITA-sassuolo': {team:'sassuolo/QDdvI0zl/squad/',match:'https://www.tuttofantacalcio.it/ultime-dai-campi/serie-a-formazioni-ufficiali-sassuolo-genoa-difesa-el-shharawy-fantacalcio-35443',date:'2026-11-22'},
  'ITA-napoli': {team:'napoli/69Dxbc61/squad/',match:'https://sscnapoli.it/news/i-convocati-per-il-match-contro-il-torino',date:'2026-11-21'},
  'ITA-como': {team:'como/ttyLthOA/squad/',match:'https://comofootball.com/en/como-1907-cagliari-2-0-match-report/',date:'2026-11-21'},
  'ITA-venezia': {team:'venezia/MkPmVv50/squad/',match:'https://en.veneziafc.it/news/the-squad-list-for-juventus-venezia-fc',date:'2026-11-21'},
  'ITA-cagliari': {team:'cagliari/SCGVmKHb/squad/',match:'https://comofootball.com/en/como-1907-cagliari-2-0-match-report/',date:'2026-11-21'},
  'ITA-genoa': {team:'genoa/d0PJxeie/squad/',match:'https://www.tuttofantacalcio.it/ultime-dai-campi/serie-a-formazioni-ufficiali-sassuolo-genoa-difesa-el-shharawy-fantacalcio-35443',date:'2026-11-22'},
  'ITA-milan': {team:'ac-milan/8Sa8HInO/squad/',match:'https://www.acmilan.com/en/news/articles/serie-a/2026-11-22/ac-milan-hits-five-at-san-siro',date:'2026-11-22'},
  'ITA-frosinone': {team:'frosinone/pfo9H1Wp/squad/',match:'https://www.acmilan.com/en/news/articles/serie-a/2026-11-22/ac-milan-hits-five-at-san-siro',date:'2026-11-22'},
  'ITA-lazio': {team:'lazio/URcSl02h/squad/',match:'https://www.sslazio.it/it/news/match-report/serie-a-enilive-or-lazio-lecce-le-formazioni-ufficiali-a2026',date:'2026-11-21'},
  'ITA-torino': {team:'torino/MZFZnvX4/squad/',match:'https://sscnapoli.it/en/stagione/calendario/serie-a::Football_Match::dec209353af94fbf91dd6a654ce80f55',date:'2026-11-21'},
  'ITA-juventus': {team:'juventus/C06aJvIB/squad/',match:'https://www.juventus.com/it/news/articoli/serie-a-juventus-venezia-la-partita',date:'2026-11-22'},
  'ITA-inter': {team:'inter/Iw7eKK25/squad/',match:'https://www.inter.it/en/news/atalanta-vs-inter-serie-a-2026-2027',date:'2026-11-22'},
  'ITA-atalanta': {team:'atalanta/8C9JjMXu/squad/',match:'https://www.inter.it/en/news/atalanta-vs-inter-serie-a-2026-2027',date:'2026-11-22'},
  'ITA-lecce': {team:'lecce/G8lYsMgU/squad/',match:'https://www.sslazio.it/it/news/match-report/serie-a-enilive-or-lazio-lecce-le-formazioni-ufficiali-a2026',date:'2026-11-21'},
  'ITA-fiorentina': {team:'fiorentina/Q3A3IbXH/squad/',match:'https://www.acmonza.com/en/news/monza-fiorentina-match-report-23112026/',date:'2026-11-23'},
  'ITA-udinese': {team:'udinese/rXw8YKDE/squad/',match:'https://www.bolognafc.it/en/bologna-1-1-udinese-4/',date:'2026-11-22'},
  'ITA-roma': {team:'as-roma/zVqqL0ma/squad/',match:'https://www.parmacalcio1913.com/en/main-news/serie-a-enilive-parma-1-5-roma/',date:'2026-11-21'},
  'ITA-bologna': {team:'bologna/0M9xNN8N/squad/',match:'https://www.bolognafc.it/en/bologna-1-1-udinese-4/',date:'2026-11-22'},
  'ITA-monza': {team:'monza/4YSMlwj7/squad/',match:'https://www.acmonza.com/en/news/monza-fiorentina-match-report-23112026/',date:'2026-11-23'},
  'ITA-parma': {team:'parma/6DxlaxHN/squad/',match:'https://www.parmacalcio1913.com/en/main-news/serie-a-enilive-parma-1-5-roma/',date:'2026-11-21'},
};
const isSerieASquad=(url,match,matchDate,id)=>Object.hasOwn(serieAClubs,id)&&
  url===`https://www.flashscore.com/team/${serieAClubs[id].team}`&&match===serieAClubs[id].match&&matchDate===serieAClubs[id].date;
const bundesligaRoot='https://www.bundesliga.com/en/bundesliga/';
const schalkeStuttgart='schalke-vfb-stuttgart-match-report-highlights-matchday-10-40089';
const frankfurtHoffenheim='eintracht-frankfurt-hoffenheim-match-report-highlights-matchday-10-burkardt-atubolu-40079';
const augsburgMainz='augsburg-mainz-match-report-highlights-matchday-10-40100';
const bayernKoeln='bayern-munich-cologne-match-report-highlights-matchday-10-40058';
const borussiaDerby='borussia-monchengladbach-borussia-dortmund-match-report-highlights-matchday-10-40073';
const nordderby='werder-bremen-hamburg-match-report-highlights-matchday-10-40103';
const elversbergFreiburg='elversberg-sport-club-freiburg-match-report-highlights-matchday-10-40077';
const bundesligaClubs={
  'GER-werder-bremen': {team:'sv-werder-bremen',match:nordderby,date:'2026-11-22'},
  'GER-hamburger-sv': {team:'hamburger-sv',match:nordderby,date:'2026-11-22'},
  'GER-sc-freiburg': {team:'sport-club-freiburg',match:elversbergFreiburg,date:'2026-11-21'},
  'GER-elversberg': {team:'sv-elversberg',match:elversbergFreiburg,date:'2026-11-21'},
  'GER-union-berlin': {team:'1-fc-union-berlin',match:'union-berlin-rb-leipzig-match-report-highlights-matchday-10-gruda-nusa-40080',date:'2026-11-21'},
  'GER-bayer-leverkusen': {team:'bayer-04-leverkusen',match:'bayer-leverkusen-paderborn-match-report-highlights-matchday-10-40072',date:'2026-11-21'},
  'GER-borussia-mnchengladbach': {team:'borussia-moenchengladbach',match:borussiaDerby,date:'2026-11-21'},
  'GER-borussia-dortmund': {team:'borussia-dortmund',match:borussiaDerby,date:'2026-11-21'},
  'GER-hoffenheim': {team:'tsg-hoffenheim',match:frankfurtHoffenheim,date:'2026-11-21'},
  'GER-eintracht-frankfurt': {team:'eintracht-frankfurt',match:frankfurtHoffenheim,date:'2026-11-21'},
  'GER-mainz-05': {team:'1-fsv-mainz-05',match:augsburgMainz,date:'2026-11-22'},
  'GER-augsburg': {team:'fc-augsburg',match:augsburgMainz,date:'2026-11-22'},
  'GER-fc-kln': {team:'1-fc-koeln',match:bayernKoeln,date:'2026-11-20'},
  'GER-bayern-munich': {team:'fc-bayern-muenchen',match:bayernKoeln,date:'2026-11-20'},
  'GER-vfb-stuttgart': {team:'vfb-stuttgart',match:schalkeStuttgart,date:'2026-11-21'},
  'GER-schalke-04': {team:'fc-schalke-04',match:schalkeStuttgart,date:'2026-11-21'},
  'GER-rb-leipzig': {team:'rb-leipzig',match:'union-berlin-rb-leipzig-match-report-highlights-matchday-10-gruda-nusa-40080',date:'2026-11-21'},
  'GER-paderborn': {team:'sc-paderborn-07',match:'bayer-leverkusen-paderborn-match-report-highlights-matchday-10-40072',date:'2026-11-21'},
};
const isBundesligaSquad=(url,match,matchDate,id)=>Object.hasOwn(bundesligaClubs,id)&&
  url===`${bundesligaRoot}clubs/${bundesligaClubs[id].team}/squad`&&match===`${bundesligaRoot}news/${bundesligaClubs[id].match}`&&matchDate===bundesligaClubs[id].date;
// Ligue 1 sources are pinned to each atlas club, season, and corroborating fixture.
const ligue1Week11=(team,slug,matchId,day,matchSheet,officialSquad)=>({
  url:`https://www.fotmob.com/teams/${team}/squad/${slug}`,
  matchSheet,matchDate:`2026-11-${day}`,
  leagueMatch:`https://ligue1.com/fr/feuille-de-match/l1_championship_match_${matchId}/summary`,
  officialSquad,
});
const ligue1Clubs={
  "FRA-paris-saint-germain": {"url": "https://www.fotmob.com/teams/9847/squad/paris-saint-germain", "matchSheet": "https://www.psg.fr/en/matches/mens-football/20262027/nice-vs-paris-2026-11-21", "matchDate": "2026-11-21", "leagueMatch": "https://ligue1.com/fr/feuille-de-match/l1_championship_match_73916/summary"},
  "FRA-nice": {"url": "https://www.fotmob.com/teams/9831/squad/nice", "matchSheet": "https://www.psg.fr/en/matches/mens-football/20262027/nice-vs-paris-2026-11-21", "matchDate": "2026-11-21", "leagueMatch": "https://ligue1.com/fr/feuille-de-match/l1_championship_match_73916/summary", "officialSquad": "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro"},
  "FRA-lyon": {"url": "https://www.fotmob.com/teams/9748/squad/lyon", "matchSheet": "https://www.losc.fr/actualites/2026-11-21/losc-ol-le-compte-rendu", "matchDate": "2026-11-21", "leagueMatch": "https://ligue1.com/fr/feuille-de-match/l1_championship_match_73912/summary"},
  "FRA-lille": {"url": "https://www.fotmob.com/teams/8639/squad/lille", "matchSheet": "https://www.losc.fr/actualites/2026-11-21/losc-ol-le-compte-rendu", "matchDate": "2026-11-21", "leagueMatch": "https://ligue1.com/fr/feuille-de-match/l1_championship_match_73912/summary"},
  "FRA-strasbourg": ligue1Week11(9848, "strasbourg", 73918, 21, "https://www.rcstrasbourgalsace.fr/en/racing-stade-brestois-29-0-1-3/", "https://www.rcstrasbourgalsace.fr/en/first-team-2026-2027/"),
  "FRA-brest": ligue1Week11(8521, "brest", 73918, 21, "https://www.rcstrasbourgalsace.fr/en/racing-stade-brestois-29-0-1-3/", "https://www.sb29.bzh/mercato-2026.php"),
  "FRA-monaco": ligue1Week11(9829, "monaco", 73915, 21, "https://www.asmonaco.com/en/news/short-on-finishing-touch-as-monaco-fight-back-to-snatch-a-draw-against-auxerre"),
  "FRA-auxerre": ligue1Week11(8583, "auxerre", 73915, 21, "https://www.aja.fr/laja-ramene-un-point-de-monaco-1-1-j11/", "https://www.aja.fr/equipes/equipe-pro/"),
  "FRA-toulouse": ligue1Week11(9941, "toulouse", 73911, 21, "https://www.rclens.fr/fr/compte-rendu-rclens-toulousefc-20261121", "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif"),
  "FRA-lens": ligue1Week11(8588, "lens", 73911, 21, "https://www.rclens.fr/fr/compte-rendu-rclens-toulousefc-20261121"),
  "FRA-troyes": ligue1Week11(10242, "troyes", 73919, 20, "https://www.estac.fr/estac-3-1-le-havre-les-troyens-renversent-le-hac-au-stade-de-laube/"),
  "FRA-le-havre": ligue1Week11(9746, "le-havre", 73919, 20, "https://www.estac.fr/estac-3-1-le-havre-les-troyens-renversent-le-hac-au-stade-de-laube/"),
  "FRA-marseille": ligue1Week11(8592, "marseille", 73914, 22, "https://madeinfoot.ouest-france.fr/infos/article-ligue-1-om-le-mans-fc-les-compos-officielles-546656.html", "https://www.om.fr/fr/equipe/hommes"),
  "FRA-lorient": ligue1Week11(8689, "lorient", 73913, 22, "https://www.staderennais.com/actualites/ligue-1-mcdonalds/statu-quo-apres-le-derby-1-1"),
  "FRA-rennes": ligue1Week11(9851, "rennes", 73913, 22, "https://www.staderennais.com/actualites/ligue-1-mcdonalds/statu-quo-apres-le-derby-1-1"),
  "FRA-angers": ligue1Week11(8121, "angers", 73917, 22, "https://parisfc.fr/equipe-pro/le-paris-fc-se-regale-face-a-angers-et-signe-une-grande-victoire-collective-4-0/", "https://angers-sco.fr/equipe-pro/effectif/"),
  "FRA-paris-fc": ligue1Week11(6379, "paris-fc", 73917, 22, "https://parisfc.fr/equipe-pro/le-paris-fc-se-regale-face-a-angers-et-signe-une-grande-victoire-collective-4-0/"),
  "FRA-le-mans": ligue1Week11(8682, "le-mans", 73914, 22, "https://madeinfoot.ouest-france.fr/infos/article-ligue-1-om-le-mans-fc-les-compos-officielles-546656.html"),
};
const isLigue1Squad=c=>Object.hasOwn(ligue1Clubs,c.clubId)&&c.season==='2026/27'&&
  ['url','matchSheet','matchDate','leagueMatch','officialSquad'].every(key=>c[key]===ligue1Clubs[c.clubId][key]);
const ligue1Supplements={
  "FRA-paris-saint-germain": {"Alessandro Longoni": "https://www.psg.fr/en/players/alessandro-longoni", "Arthur Bar": "https://www.psg.fr/en/content/the-paris-squad-to-host-as-roma-ucl-league-phase-2026-2027", "David Boly": "https://www.psg.fr/en/content/the-paris-squad-to-host-as-roma-ucl-league-phase-2026-2027"},
  "FRA-nice": {"Junior Mandza": "https://www.ogcnice.com/fr/fiche/4921/junior-mandza.html", "Elye Wahi": "https://www.ogcnice.com/en/article/130720/elye-wahi-returns-home.html"},
  "FRA-lyon": {"Justin Bengui": "https://www.uefa.com/uefaeuropaleague/clubs/players/250140951--justin-bengui/"},
  "FRA-lille": {"Loun Srdanovic": "https://www.losc.fr/joueurs/loun-srdanovic", "Maxima Goffi": "https://www.losc.fr/joueurs/maxima-goffi", "Soriba Diaoune": "https://www.losc.fr/joueurs/soriba-diaoune-0"},
  "FRA-brest": {"Noah Edjouma": "https://www.sb29.bzh/10-09-26-mercato-a-lattaque.php", "Djylian N'Guessan": "https://www.sb29.bzh/10-09-26-mercato-a-lattaque.php", "Noé Poillion": "https://www.sb29.bzh/02-06-26-cap-a-l-ouest-pour-noe-poillion.php", "Samba Diop": "https://www.sb29.bzh/17-07-26-premier-contrat-pro-pour-samba-diop.php", "Raphaël Le Guen": "https://www.sb29.bzh/mercato-2026.php", "Ibrahim Kanté": "https://www.whoscored.com/news/Y9Qk_tisy0We9a20C-ZL2g/show/strasbourg-vs-brest-confirmed-lineups"},
  "FRA-monaco": {"Pape Cabral": "https://www.asmonaco.com/en/news/pape-cabral-signe-son-premier-contrat-professionnel"},
  "FRA-auxerre": {"Telli Siwe": "https://www.aja.fr/joueur/telli-siwe-2/", "Louis Mezerette": "https://www.aja.fr/joueur/louis-mezerette/"},
  "FRA-toulouse": {"Théo Collin": "https://www.toulousefc.com/equipes/equipe-professionnelle/theo-collin", "Naïme Saïd Mchindra": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "David Odogu": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Frédéric Efuele Ngoyala": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Gaëtan Bakhouche": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Thibaud-Dorian Garondo": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Adam El Ouali": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Darris Zema": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Aymen Amaaouch": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Ilyas Azizi": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif", "Wassim Dardake": "https://www.toulousefc.com/equipes/equipe-professionnelle/effectif"},
  "FRA-le-havre": {"Hakim Dongopandji": "https://www.espn.com/soccer/team/squad/_/id/3236/le-havre-ac", "Guy Zohouri": "https://www.fotmob.com/matches/le-havre-vs-troyes/3axz38"},
  "FRA-marseille": {"Jeffrey de Lange": "https://www.om.fr/fr/equipe/hommes", "Jelle Van Neck": "https://www.om.fr/fr/equipe/hommes", "Ibrahim Gomis": "https://www.om.fr/fr/equipe/hommes", "Théo Vermot": "https://www.om.fr/fr/equipe/hommes", "Alexi Koum": "https://www.om.fr/fr/equipe/hommes", "Nouhoum Kamissoko": "https://www.om.fr/fr/equipe/hommes", "Kelyann Bezahaf": "https://www.om.fr/fr/equipe/hommes", "Tadjidine Mmadi": "https://www.om.fr/fr/equipe/hommes"},
  "FRA-rennes": {"Boulaye Dia": "https://www.staderennais.com/en/news/le-recap-du-mercato-rouge-et-noir", "Kilian Belazzoug": "https://www.staderennais.com/en/player/show/134", "Djaoui Cissé": "https://www.staderennais.com/en/player/show/102", "Henrick Do Marcolino": "https://www.staderennais.com/equipe-pro/henrick-do-marcolino"},
  "FRA-paris-fc": {"Ibrahim Meïté": "https://parisfc.fr/pro-homme-joueurs/ibrahim-meite/", "Moustapha Mbow": "https://parisfc.fr/en/pro-men/players-staff/", "Otávio Ataíde": "https://parisfc.fr/en/pro-men/players-staff/"},
  "FRA-strasbourg": {"Gabriel Kerckaert": "https://www.rcstrasbourgalsace.fr/les-numeros-maillot-de-lequipe-professionnelle-2026-2027/", "Yoann Becker": "https://www.whoscored.com/news/Y9Qk_tisy0We9a20C-ZL2g/show/strasbourg-vs-brest-confirmed-lineups", "Tyrese Noubissie": "https://www.whoscored.com/news/Y9Qk_tisy0We9a20C-ZL2g/show/strasbourg-vs-brest-confirmed-lineups", "Dário Essugo": "https://www.whoscored.com/news/Y9Qk_tisy0We9a20C-ZL2g/show/strasbourg-vs-brest-confirmed-lineups"},
  "FRA-troyes": {"Lassana Simakha": "https://www.fotmob.com/matches/le-havre-vs-troyes/3axz38", "Idrissa Soukouna": "https://www.fotmob.com/matches/le-havre-vs-troyes/3axz38"},
  "FRA-angers": {"Melvin Zinga": "https://angers-sco.fr/equipe-pro/effectif/", "Oumar Pona": "https://angers-sco.fr/equipe-pro/effectif/", "Marius Louër": "https://angers-sco.fr/equipe-pro/effectif/", "Maël Gernigon": "https://angers-sco.fr/equipe-pro/effectif/"},
  "FRA-le-mans": {"Augustin Delbecque": "https://lemansfc.fr/index.php?actu=4084&amp=&section=actualites-contenu"},
};
const eredivisieRound13="https://eredivisie.nl/nieuws/terugblik-speelronde-13/";
const eersteDivisieResults="https://keukenkampioendivisie.nl/uitslagen";
const dutchSquads={
  "NED-ajax": ["https://www.ajax.nl/teams/ajax-1", "https://english.ajax.nl/articles/ajax-ease-past-ado-den-haag", "2026-11-22", eredivisieRound13, null],
  "NED-psv-eindhoven": ["https://www.psv.nl/teams/psv1", "https://www.nec-nijmegen.nl/wedstrijden/wedstrijd/matchcenter-n.e.c.-psv-21-11-2026.htm", "2026-11-21", eredivisieRound13, null],
  "NED-feyenoord": ["https://www.feyenoord.com/en/feyenoord-1/squad", "https://excelsiorrotterdam.nl/2026/11/excelsior-boekt-historische-overwinning-op-feyenoord/", "2026-11-21", eredivisieRound13, "https://www.transfermarkt.us/feyenoord/startseite/verein/234"],
  "NED-az-alkmaar": ["https://www.az.nl/teams/az", "https://www.sparta-rotterdam.nl/sparta-hard-onderuit-tegen-az/", "2026-11-22", eredivisieRound13, null],
  "NED-twente": ["https://fctwente.nl/teams/eerste-selectie/spelers", "https://fctwente.nl/nieuws/liveblog-fc-twente-thuis-tegen-willem-ii", "2026-11-22", eredivisieRound13, "https://www.footballdatabase.eu/en/club/team/318-fc_twente/2026-2027"],
  "NED-utrecht": ["https://www.fcutrecht.nl/teams/selectie/", "https://www.fcutrecht.nl/nieuws/2026/november/fc-utrecht-verliest-van-sc-cambuur/", "2026-11-21", eredivisieRound13, null],
  "NED-go-ahead-eagles": ["https://www.ga-eagles.nl/eerste-selectie-spelers/", "https://www.ga-eagles.nl/fortuna-sittard-brengt-go-ahead-eagles-eerste-thuisnederlaag-toe/", "2026-11-22", eredivisieRound13, null],
  "NED-nec-nijmegen": ["https://www.nec-nijmegen.nl/teams.htm", "https://www.nec-nijmegen.nl/wedstrijden/wedstrijd/matchcenter-n.e.c.-psv-21-11-2026.htm", "2026-11-21", eredivisieRound13, null],
  "NED-groningen": ["https://fcgroningen.nl/teams/selectie", "https://www.fcgroningen.nl/nieuws/fc-groningen-verliest-in-euroborg-van-sc-heerenveen/", "2026-11-21", eredivisieRound13, "https://www.footballdatabase.eu/en/club/team/820-fc_groningue/2026-2027"],
  "NED-heracles-almelo": ["https://www.heracles.nl/team/", "https://www.heracles.nl/liveblog/heracles-jong-psv/", "2026-11-20", eersteDivisieResults, "https://www.worldfootball.net/teams/te971/heracles-almelo/squad/"],
  "NED-sparta-rotterdam": ["https://www.worldfootball.net/teams/te1762/sparta-rotterdam/squad/", "https://www.sparta-rotterdam.nl/sparta-hard-onderuit-tegen-az/", "2026-11-22", eredivisieRound13, "https://opstellingvandaag.nl/eredivisie/sparta-rotterdam/selectie/"],
  "NED-heerenveen": ["https://app.sc-heerenveen.nl/hoofdelftallen/1e-mannen-elftal/spelers/marcus-linday", "https://www.fcgroningen.nl/nieuws/fc-groningen-verliest-in-euroborg-van-sc-heerenveen/", "2026-11-21", eredivisieRound13, null],
  "NED-fortuna-sittard": ["https://fortunasittard.nl/teams/fortuna", "https://www.ga-eagles.nl/fortuna-sittard-brengt-go-ahead-eagles-eerste-thuisnederlaag-toe/", "2026-11-22", eredivisieRound13, "https://www.worldfootball.net/teams/te828/fortuna-sittard/squad/"],
  "NED-pec-zwolle": ["https://peczwolle.nl/teams/heren/peczwolle-26-27/spelers-en-staf", "https://peczwolle.nl/nieuws/tel-pec-21-11-26", "2026-11-21", eredivisieRound13, null],
  "NED-nac-breda": ["https://www.nac.nl/team/eerste-elftal", "https://www.nac.nl/nieuws/reacties-na-afloop-van-almere-city-fc-nac-2026-2027", "2026-11-20", eersteDivisieResults, "https://www.worldfootball.net/teams/te1331/nac-breda/squad/"],
  "NED-excelsior": ["https://excelsiorrotterdam.nl/team/mannen/", "https://excelsiorrotterdam.nl/2026/11/excelsior-boekt-historische-overwinning-op-feyenoord/", "2026-11-21", eredivisieRound13, "https://www.transfermarkt.com/sbv-excelsior-rotterdam/startseite/verein/798/saison_id/2026"],
  "NED-telstar": ["https://sctelstar.nl/mannen/selectie-staf", "https://peczwolle.nl/nieuws/tel-pec-21-11-26", "2026-11-21", eredivisieRound13, "https://www.transfermarkt.com/sc-telstar/kader/verein/1434/saison_id/2026/plus/1"],
  "NED-volendam": ["https://fcvolendam.nl/voetbal/1e-elftal/selectie/", "https://fcvolendam.nl/live-blog/liveblog-fc-volendam-eindelijk-terug-in-kras-stadion/", "2026-11-20", eersteDivisieResults, "https://www.worldfootball.net/teams/te719/fc-volendam/squad/"],
};
const isDutchSquad=c=>{
  const pin=dutchSquads[c.clubId];
  return c.season==='2026/27'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===pin[3]&&(c.details??null)===pin[4]&&c.competition===(pin[3]===eredivisieRound13?'Eredivisie':'Eerste Divisie');
};
const dutchSupplements={
  "NED-ajax": {"Aymean El Hani": "https://www.ajax.nl/artikelen/deze-ajacieden-reizen-af-naar-split", "Mohamed Abdalla": "https://www.ajax.nl/artikelen/deze-ajacieden-reizen-af-naar-split", "Abdellah Ouazane": "https://www.ajax.nl/artikelen/deze-ajacieden-reizen-af-naar-split", "Tolu Arokodare": "https://www.ajax.nl/teams/ajax-1/tolu-arokodare", "Thilo Kehrer": "https://www.ajax.nl/artikelen/kehrer-het-is-altijd-goed-om-met-oude-bekenden-samen-te-spelen"},
  "NED-psv-eindhoven": {"Shuryjano Cornecion": "https://www.psv.nl/media/artikel/persconferentie-dat-fenomeen-heb-je-vanavond-aan-het-werk-gezien"},
  "NED-feyenoord": {"Tjark Ernst": "https://www.feyenoord.com/en/news/goalkeeper-tjark-ernst-joins-feyenoord-160726"},
  "NED-az-alkmaar": {"Stije Resink": "https://www.az.nl/inside-az/nieuws/2026/augustus/resink-naar-az"},
  "NED-excelsior": {"Aymen Sliti": "https://excelsiorrotterdam.nl/2026/08/excelsior-huurt-aymen-sliti-van-feyenoord-ik-wil-belangrijk-zijn-voor-dit-team/"},
};
const portugalRound11="https://www.ligaportugal.pt/news/29039/media-kits-jornada-11-da-liga-portugal-betclic";
const portugalSquads={
  "POR-vitria-guimares": ["https://www.worldfootball.net/teams/te2109/vitoria-guimaraes/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
  "POR-famalico": ["https://www.worldfootball.net/teams/te18773/fc-famalicao/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223834/fc-famalicao_fc-arouca/", "2026-11-06", portugalRound11, "Liga Portugal Betclic", null],
  "POR-moreirense": ["https://www.worldfootball.net/teams/te1317/moreirense-fc/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223846/sporting-cp_moreirense-fc/", "2026-11-07", portugalRound11, "Liga Portugal Betclic", null],
  "POR-arouca": ["https://www.worldfootball.net/teams/te25428/fc-arouca/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223834/fc-famalicao_fc-arouca/", "2026-11-06", portugalRound11, "Liga Portugal Betclic", null],
  "POR-estoril": ["https://www.worldfootball.net/teams/te864/gd-estoril/vs2026-2027/squad/", "https://www.zerozero.pt/live-ao-minuto/2026-11-21-estoril-praia-fc-felgueiras/12799260", "2026-11-21", "https://www.fcporto.pt/pt/noticias/20261031-pt-dez-em-dez-para-o-campeao", "Liga Portugal Betclic", null],
  "POR-rio-ave": ["https://www.worldfootball.net/teams/te1564/rio-ave-fc/vs2026-2027/squad/", "https://www.abola.pt/futebol/jogo/rio-ave-sc-braga-11216343/liveblog", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
  "POR-gil-vicente": ["https://www.worldfootball.net/teams/te884/gil-vicente/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223828/cd-santa-clara_gil-vicente/", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
  "POR-nacional": ["https://www.worldfootball.net/teams/te343/cd-nacional/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223843/cd-nacional_academico-de-viseu/", "2026-11-08", "https://www.ligaportugal.pt/team/60/academico", "Liga Portugal Betclic", null],
  "POR-santa-clara": ["https://www.worldfootball.net/teams/te349/cd-santa-clara/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223828/cd-santa-clara_gil-vicente/", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
  "POR-estrela-amadora": ["https://www.worldfootball.net/teams/te563/estrela-amadora/vs2026-2027/squad/", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223831/estrela-amadora_sl-benfica/", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
  "POR-casa-pia": ["https://www.worldfootball.net/teams/te18904/casa-pia-ac/vs2026-2027/squad/", "https://www.fotmob.com/matches/alverca-vs-casa-pia-ac/bdqtqqp", "2026-11-07", portugalRound11, "Liga Portugal Betclic", null],
  "POR-alverca": ["https://www.worldfootball.net/teams/te17608/fc-alverca/vs2026-2027/squad/", "https://www.fotmob.com/matches/alverca-vs-casa-pia-ac/bdqtqqp", "2026-11-07", portugalRound11, "Liga Portugal Betclic", null],
  "POR-avs": ["https://www.worldfootball.net/teams/te31203/avs/vs2026-2027/squad/", "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263", "2026-11-21", "https://www.ligaportugal.pt/news/29040/afs-e-fc-vizela-em-duelo-com-quatro-golos", "Liga Portugal 2 Meu Super", null],
  "POR-tondela": ["https://www.worldfootball.net/teams/te31054/cd-tondela/vs2026-2027/squad/", "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263", "2026-11-21", "https://cdtondela.pt/futebol/equipa-principal/resultados", "Liga Portugal 2 Meu Super", "https://cdtondela.pt/futebol/equipa-principal/plantel"],
  "POR-benfica": ["https://www.fotmob.com/teams/9772/squad/benfica", "https://www.slbenfica.pt/pt-pt/agora/noticias/2026/11/08/futebol-cronica-estrela-da-amadora-benfica-11-jornada-liga-betclic", "2026-11-08", portugalRound11, "Liga Portugal Betclic", "https://www.slbenfica.pt/en-US/Futebol/plantel-principal"],
  "POR-porto": ["https://www.fotmob.com/teams/9773/squad/fc-porto", "https://www.fcporto.pt/pt/noticias/20261108-pt-os-onze-dragoes-de-inicio-em-guimaraes", "2026-11-08", portugalRound11, "Liga Portugal Betclic", "https://www.fcporto.pt/pt/noticias/20260725-pt-os-numeros-das-camisolas-para-2026-27"],
  "POR-sporting-cp": ["https://www.fotmob.com/teams/9768/squad/sporting-cp", "https://www.zerozero.pt/jogo/2026-11-07-sporting-moreirense/12278197", "2026-11-07", portugalRound11, "Liga Portugal Betclic", "https://www.sporting.pt/en/football/main-team/squad"],
  "POR-braga": ["https://www.fotmob.com/teams/10264/squad/braga", "https://scbraga.pt/pt/events/rio-ave-fc-vs-sc-braga-/summary/statistics", "2026-11-08", portugalRound11, "Liga Portugal Betclic", null],
};
const isPortugalSquad=c=>{
  const pin=portugalSquads[c.clubId];
  return c.season==='2026/27'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===pin[3]&&c.competition===pin[4]&&(c.officialSquad??null)===pin[5];
};
// Süper Lig season squad pages are pinned to each atlas club and its TFF round 12 match sheet (Nov 21-23, 2026).
const superLigLeagueMatch='https://www.tff.org/Default.aspx?pageID=198&hafta=12';
const superLigSheet=id=>`https://www.tff.org/Default.aspx?pageId=29&macId=${id}`;
const superLigSquads={
  'TUR-galatasaray':['https://www.worldfootball.net/teams/te853/galatasaray/vs2026-2027/squad/',superLigSheet(317889),'2026-11-21'],
  'TUR-trabzonspor':['https://www.worldfootball.net/teams/te1928/trabzonspor/vs2026-2027/squad/',superLigSheet(317883),'2026-11-22'],
  'TUR-beikta':['https://www.worldfootball.net/teams/te221/besiktas/vs2026-2027/squad/',superLigSheet(317888),'2026-11-22'],
  'TUR-amed-sf':['https://www.worldfootball.net/teams/te58903/amed-sfk/vs2026-2027/squad/',superLigSheet(317886),'2026-11-21'],
  'TUR-fenerbahe':['https://www.worldfootball.net/teams/te735/fenerbahce/vs2026-2027/squad/',superLigSheet(317890),'2026-11-21'],
  'TUR-kasmpaa':['https://www.worldfootball.net/teams/te1116/kasimpasa-sk/vs2026-2027/squad/',superLigSheet(317884),'2026-11-22'],
  'TUR-kocaelispor':['https://www.worldfootball.net/teams/te1139/kocaelispor/vs2026-2027/squad/',superLigSheet(317890),'2026-11-21'],
  'TUR-baakehir':['https://www.worldfootball.net/teams/te295/stanbul-basaksehir/vs2026-2027/squad/',superLigSheet(317885),'2026-11-23'],
  'TUR-rizespor':['https://www.worldfootball.net/teams/te326/caykur-rizespor/vs2026-2027/squad/',superLigSheet(317886),'2026-11-21'],
  'TUR-gztepe':['https://www.worldfootball.net/teams/te17630/goeztepe/vs2026-2027/squad/',superLigSheet(317891),'2026-11-22'],
  'TUR-konyaspor':['https://www.worldfootball.net/teams/te1146/konyaspor/vs2026-2027/squad/',superLigSheet(317888),'2026-11-22'],
  'TUR-eypspor':['https://www.worldfootball.net/teams/te18713/eyuepspor/vs2026-2027/squad/',superLigSheet(317883),'2026-11-22'],
  'TUR-alanyaspor':['https://www.worldfootball.net/teams/te80/alanyaspor/vs2026-2027/squad/',superLigSheet(317884),'2026-11-22'],
  'TUR-samsunspor':['https://www.worldfootball.net/teams/te1610/samsunspor/vs2026-2027/squad/',superLigSheet(317889),'2026-11-21'],
  'TUR-gaziantep-fk':['https://www.worldfootball.net/teams/te858/gaziantep-fk/vs2026-2027/squad/',superLigSheet(317887),'2026-11-21'],
  'TUR-genlerbirlii':['https://www.worldfootball.net/teams/te871/genclerbirligi/vs2026-2027/squad/',superLigSheet(317887),'2026-11-21'],
  'TUR-orum-fk':['https://www.worldfootball.net/teams/te70406/corum-fk/vs2026-2027/squad/',superLigSheet(317885),'2026-11-23'],
  'TUR-erzurumspor-fk':['https://www.worldfootball.net/teams/te57749/erzurumspor-fk/vs2026-2027/squad/',superLigSheet(317891),'2026-11-22'],
};
const isSuperLigSquad=c=>{
  const pin=superLigSquads[c.clubId];
  return c.season==='2026/27'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===superLigLeagueMatch;
};
// Ekstraklasa season squad pages are pinned to each atlas club and its matchweek 15 match report (Nov 20-23, 2026).
const ekstraklasaLeagueMatch='https://www.worldfootball.net/competition/co35/poland-ekstraklasa/se123430/2026-2027/ro324304/matchday/md15/results-and-standings/';
const ekstraklasaSheet=(ma,pair)=>`https://www.worldfootball.net/match-report/co35/poland-ekstraklasa/${ma}/${pair}/`;
const ekstraklasaSquads={
  'POL-lech-pozna':['https://www.worldfootball.net/teams/te1194/lech-poznan/vs2026-2027/squad/',ekstraklasaSheet('ma12137515','gks-katowice-lech-poznan'),'2026-11-22'],
  'POL-legia-warsaw':['https://www.worldfootball.net/teams/te1198/legia-warszawa/vs2026-2027/squad/',ekstraklasaSheet('ma12137536','wisla-plock-legia-warszawa'),'2026-11-22'],
  'POL-rakw-czstochowa':['https://www.worldfootball.net/teams/te19860/rakow-czestochowa/vs2026-2027/squad/',ekstraklasaSheet('ma12137530','rakow-czestochowa-widzew-lodz'),'2026-11-22'],
  'POL-pogo-szczecin':['https://www.worldfootball.net/teams/te1477/pogon-szczecin/vs2026-2027/squad/',ekstraklasaSheet('ma12137524','pogon-szczecin-slask-wroclaw'),'2026-11-20'],
  'POL-jagiellonia-biaystok':['https://www.worldfootball.net/teams/te1068/jagiellonia-bialystok/vs2026-2027/squad/',ekstraklasaSheet('ma12137518','ks-cracovia-jagiellonia-bialystok'),'2026-11-21'],
  'POL-grnik-zabrze':['https://www.worldfootball.net/teams/te904/gornik-zabrze/vs2026-2027/squad/',ekstraklasaSheet('ma12137539','zaglebie-lubin-gornik-zabrze'),'2026-11-21'],
  'POL-wisa-krakw':['https://www.worldfootball.net/teams/te2147/wisla-krakow/vs2026-2027/squad/',ekstraklasaSheet('ma12137527','radomiak-radom-wisla-krakow'),'2026-11-21'],
  'POL-cracovia':['https://www.worldfootball.net/teams/te421/ks-cracovia/vs2026-2027/squad/',ekstraklasaSheet('ma12137518','ks-cracovia-jagiellonia-bialystok'),'2026-11-21'],
  'POL-zagbie-lubin':['https://www.worldfootball.net/teams/te2170/zaglebie-lubin/vs2026-2027/squad/',ekstraklasaSheet('ma12137539','zaglebie-lubin-gornik-zabrze'),'2026-11-21'],
  'POL-piast-gliwice':['https://www.worldfootball.net/teams/te1470/piast-gliwice/vs2026-2027/squad/',ekstraklasaSheet('ma12137521','piast-gliwice-korona-kielce'),'2026-11-20'],
  'POL-widzew-d':['https://www.worldfootball.net/teams/te2143/widzew-lodz/vs2026-2027/squad/',ekstraklasaSheet('ma12137530','rakow-czestochowa-widzew-lodz'),'2026-11-22'],
  'POL-motor-lublin':['https://www.worldfootball.net/teams/te13822/motor-lublin/vs2026-2027/squad/',ekstraklasaSheet('ma12137533','wieczysta-krakow-motor-lublin'),'2026-11-23'],
  'POL-radomiak-radom':['https://www.worldfootball.net/teams/te18909/radomiak-radom/vs2026-2027/squad/',ekstraklasaSheet('ma12137527','radomiak-radom-wisla-krakow'),'2026-11-21'],
  'POL-korona-kielce':['https://www.worldfootball.net/teams/te1148/korona-kielce/vs2026-2027/squad/',ekstraklasaSheet('ma12137521','piast-gliwice-korona-kielce'),'2026-11-20'],
  'POL-lsk-wrocaw':['https://www.worldfootball.net/teams/te1734/slask-wroclaw/vs2026-2027/squad/',ekstraklasaSheet('ma12137524','pogon-szczecin-slask-wroclaw'),'2026-11-20'],
  'POL-wieczysta-krakw':['https://www.worldfootball.net/teams/te19993/wieczysta-krakow/vs2026-2027/squad/',ekstraklasaSheet('ma12137533','wieczysta-krakow-motor-lublin'),'2026-11-23'],
  'POL-gks-katowice':['https://www.worldfootball.net/teams/te13821/gks-katowice/vs2026-2027/squad/',ekstraklasaSheet('ma12137515','gks-katowice-lech-poznan'),'2026-11-22'],
  'POL-wisa-pock':['https://www.worldfootball.net/teams/te2148/wisla-plock/vs2026-2027/squad/',ekstraklasaSheet('ma12137536','wisla-plock-legia-warszawa'),'2026-11-22'],
};
const isEkstraklasaSquad=c=>{
  const pin=ekstraklasaSquads[c.clubId];
  return c.season==='2026/27'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===ekstraklasaLeagueMatch;
};
// Brasileirão season squad pages are pinned to each atlas club and its round 36 CBF match sheet (Nov 21-25, 2026).
const brasileiraoLeagueMatch='https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro-serie-a/a/flamengo-pode-ser-campeao-brasileiro-de-2026-neste-sabado';
const brasileiraoSheet=id=>`https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2026/x/${id}`;
const brasileiraoSquads={
  'BRA-flamengo':['https://www.fotmob.com/teams/9770/squad/flamengo',832244,'2026-11-21'],
  'BRA-palmeiras':['https://www.fotmob.com/teams/10283/squad/palmeiras',832244,'2026-11-21'],
  'BRA-corinthians':['https://www.fotmob.com/teams/9808/squad/sc-corinthians-paulista',832246,'2026-11-25'],
  'BRA-so-paulo':['https://www.fotmob.com/teams/10277/squad/sao-paulo',832242,'2026-11-23'],
  'BRA-fluminense':['https://www.fotmob.com/teams/9863/squad/fluminense',832241,'2026-11-22'],
  'BRA-botafogo':['https://www.fotmob.com/teams/8517/squad/botafogo',832242,'2026-11-23'],
  'BRA-grmio':['https://www.fotmob.com/teams/9769/squad/gremio',832243,'2026-11-23'],
  'BRA-internacional':['https://www.fotmob.com/teams/8702/squad/internacional',832247,'2026-11-23'],
  'BRA-cruzeiro':['https://www.fotmob.com/teams/9781/squad/cruzeiro',832250,'2026-11-21'],
  'BRA-atltico-mineiro':['https://www.fotmob.com/teams/10272/squad/atletico-mg',832246,'2026-11-25'],
  'BRA-bahia':['https://www.fotmob.com/teams/7877/squad/bahia',832249,'2026-11-21'],
  'BRA-mirassol':['https://www.fotmob.com/teams/163782/squad/mirassol',832241,'2026-11-22'],
  'BRA-vasco-da-gama':['https://www.fotmob.com/teams/10276/squad/vasco-da-gama',832245,'2026-11-22'],
  'BRA-santos':['https://www.fotmob.com/teams/8514/squad/santos',832243,'2026-11-23'],
  'BRA-red-bull-bragantino':['https://www.fotmob.com/teams/109705/squad/red-bull-bragantino',832245,'2026-11-22'],
  'BRA-athletico-paranaense':['https://www.fotmob.com/teams/10273/squad/athletico-paranaense',832248,'2026-11-22'],
  'BRA-chapecoense':['https://www.fotmob.com/teams/197693/squad/chapecoense',832250,'2026-11-21'],
  'BRA-coritiba':['https://www.fotmob.com/teams/9767/squad/coritiba',832249,'2026-11-21'],
  'BRA-remo':['https://www.fotmob.com/teams/1626/squad/remo',832248,'2026-11-22'],
  'BRA-vitria':['https://www.fotmob.com/teams/7733/squad/vitoria',832247,'2026-11-23'],
};
const isBrasileiraoSquad=c=>{
  const pin=brasileiraoSquads[c.clubId];
  return c.season==='2026'&&pin&&c.url===pin[0]&&c.matchSheet===brasileiraoSheet(pin[1])&&
    c.matchDate===pin[2]&&c.leagueMatch===brasileiraoLeagueMatch;
};
// Liga Profesional season squad pages are pinned to each atlas club and a dated FotMob match (Jul 23-Nov 23, 2026).
const ligaProfesionalLeagueMatch='https://www.ligaprofesional.ar/notas/primera/2026/11/25/agenda-de-los-octavos-de-final-2/';
const ligaProfesionalSquads={
  'ARG-river-plate':['https://www.fotmob.com/teams/10076/squad/river-plate','https://www.fotmob.com/matches/river-plate-vs-gimnasia-lp/3d879x','2026-07-29'],
  'ARG-boca-juniors':['https://www.fotmob.com/teams/10077/squad/boca-juniors','https://www.fotmob.com/matches/boca-juniorsvelez-sarsfield-vs-racing-club/u9fg5','2026-08-24'],
  'ARG-racing-club':['https://www.fotmob.com/teams/10080/squad/racing-club','https://www.fotmob.com/matches/boca-juniorsvelez-sarsfield-vs-racing-club/u9fg5','2026-08-24'],
  'ARG-independiente':['https://www.fotmob.com/teams/10078/squad/independiente','https://www.fotmob.com/matches/independiente-vs-lanus/3czzk2','2026-08-17'],
  'ARG-san-lorenzo':['https://www.fotmob.com/teams/10083/squad/san-lorenzo','https://www.fotmob.com/matches/velez-sarsfield-vs-san-lorenzo/3d0uo6','2026-10-31'],
  'ARG-vlez-sarsfield':['https://www.fotmob.com/teams/10079/squad/velez-sarsfield','https://www.fotmob.com/matches/velez-sarsfield-vs-san-lorenzo/3d0uo6','2026-10-31'],
  'ARG-estudiantes':['https://www.fotmob.com/teams/10094/squad/club-estudiantes-de-la-plata','https://www.fotmob.com/matches/estudiantes-vs-union/3dcyld','2026-10-26'],
  'ARG-gimnasia-la-plata':['https://www.fotmob.com/teams/10103/squad/gimnasia-lp','https://www.fotmob.com/matches/river-plate-vs-gimnasia-lp/3d879x','2026-07-29'],
  'ARG-huracn':['https://www.fotmob.com/teams/10081/squad/huracan','https://www.fotmob.com/matches/huracan-vs-argentinos-juniors/3d30gy','2026-11-07'],
  'ARG-lans':['https://www.fotmob.com/teams/10082/squad/lanus','https://www.fotmob.com/matches/independiente-vs-lanus/3czzk2','2026-08-17'],
  'ARG-banfield':['https://www.fotmob.com/teams/10087/squad/banfield','https://www.fotmob.com/matches/river-plate-vs-banfield/3d1a8d','2026-08-30'],
  'ARG-talleres':['https://www.fotmob.com/teams/10101/squad/talleres','https://www.fotmob.com/matches/talleres-vs-defensa-y-justicia/6s5mhc6','2026-10-24'],
  'ARG-belgrano':['https://www.fotmob.com/teams/10092/squad/belgrano','https://www.fotmob.com/matches/rosario-central-vs-belgrano/3d6wk4','2026-07-23'],
  'ARG-newells-old-boys':['https://www.fotmob.com/teams/10201/squad/newells-old-boys','https://www.fotmob.com/matches/gimnasia-lp-vs-newells-old-boys/3eqfpd','2026-11-23'],
  'ARG-rosario-central':['https://www.fotmob.com/teams/10084/squad/rosario-central','https://www.fotmob.com/matches/rosario-central-vs-belgrano/3d6wk4','2026-07-23'],
  'ARG-coln':['https://www.espn.com/soccer/team/squad/_/id/7','https://www.fotmob.com/matches/colon-vs-san-telmo/bhgz2zl','2026-08-09'],
  'ARG-unin':['https://www.fotmob.com/teams/10096/squad/union-santa-fe','https://www.fotmob.com/matches/estudiantes-vs-union/3dcyld','2026-10-26'],
  'ARG-argentinos-juniors':['https://www.fotmob.com/teams/10086/squad/argentinos-juniors','https://www.fotmob.com/matches/huracan-vs-argentinos-juniors/3d30gy','2026-11-07'],
  'ARG-defensa-y-justicia':['https://www.fotmob.com/teams/161730/squad/defensa-y-justicia','https://www.fotmob.com/matches/talleres-vs-defensa-y-justicia/6s5mhc6','2026-10-24'],
  'ARG-godoy-cruz':['https://www.fotmob.com/teams/10227/squad/godoy-cruz','https://www.fotmob.com/matches/godoy-cruz-vs-club-atletico-estudiantes/bhzma08','2026-10-18'],
};
const isLigaProfesionalSquad=c=>{
  const pin=ligaProfesionalSquads[c.clubId];
  return c.season==='2026'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===ligaProfesionalLeagueMatch;
};
const ligaBetplayLeagueMatch='https://dimayor.com.co/2026/11/14/definidos-los-8-equipos-clasificados-a-los-cuadrangulares-semifinales-de-la-liga-betplay-dimayor-ll-2026/';
const ligaBetplaySquads={
  'COL-atltico-nacional':['https://www.fotmob.com/teams/6368/squad/atletico-nacional','https://www.fotmob.com/matches/millonarios-vs-atletico-nacional/yjjq6','2026-09-25'],
  'COL-millonarios':['https://www.fotmob.com/teams/4403/squad/millonarios','https://www.fotmob.com/matches/millonarios-vs-atletico-nacional/yjjq6','2026-09-25'],
  'COL-amrica-de-cali':['https://www.fotmob.com/teams/10280/squad/america-de-cali-players','https://www.fotmob.com/matches/america-de-cali-vs-internacional-de-bogota/rcyhk0','2026-11-18'],
  'COL-deportivo-cali':['https://www.fotmob.com/teams/6387/squad/deportivo-cali','https://www.fotmob.com/matches/tolima-vs-deportivo-cali/kf4ig','2026-11-14'],
  'COL-junior':['https://www.fotmob.com/teams/2254/squad/junior','https://www.fotmob.com/matches/junior-fc-vs-deportivo-pasto/d7dbv','2026-11-12'],
  'COL-independiente-medelln':['https://www.fotmob.com/teams/2528/squad/independiente-medellin','https://www.fotmob.com/matches/independiente-medellin-vs-internacional-de-bogota/khdbz0','2026-10-29'],
  'COL-santa-fe':['https://www.fotmob.com/teams/7818/squad/santa-fe','https://www.fotmob.com/matches/santa-fe-vs-internacional-de-bogota/p2fagl','2026-11-14'],
  'COL-once-caldas':['https://www.fotmob.com/teams/6024/squad/once-caldas','https://www.fotmob.com/matches/once-caldas-vs-aguilas-doradas/93mkpv9','2026-11-07'],
  'COL-deportes-tolima':['https://www.fotmob.com/teams/1894/squad/tolima','https://www.fotmob.com/matches/tolima-vs-deportivo-pasto/btdgv','2026-10-26'],
  'COL-atltico-bucaramanga':['https://www.fotmob.com/teams/4401/squad/bucaramanga','https://www.fotmob.com/matches/bucaramanga-vs-deportivo-pasto/n383e','2026-10-31'],
  'COL-guilas-doradas':['https://www.fotmob.com/teams/193025/squad/aguilas-doradas','https://www.fotmob.com/matches/aguilas-doradas-vs-fortaleza-fc/17wj8vrf','2026-11-02'],
  'COL-llaneros':['https://www.fotmob.com/teams/348397/squad/llaneros-fc','https://www.fotmob.com/matches/alianza-fc-vs-llaneros-fc/1vc0zow8','2026-11-09'],
  'COL-boyac-chic':['https://www.fotmob.com/teams/6255/squad/boyaca-chico','https://www.fotmob.com/matches/chico-fc-vs-internacional-de-bogota/nnwy6r','2026-11-06'],
  'COL-jaguares':['https://www.fotmob.com/teams/424270/squad/cd-jaguares','https://www.fotmob.com/matches/cucuta-vs-cd-jaguares/16kopff8','2026-11-14'],
  'COL-internacional-de-bogot':['https://www.fotmob.com/teams/47240/squad/internacional-de-bogota','https://www.fotmob.com/matches/independiente-medellin-vs-internacional-de-bogota/khdbz0','2026-10-29'],
  'COL-deportivo-pereira':['https://www.fotmob.com/teams/4404/squad/deportivo-pereira','https://www.fotmob.com/matches/tolima-vs-deportivo-pereira/bt8lv','2026-11-03'],
  'COL-fortaleza-ceif':['https://www.fotmob.com/teams/244167/squad/fortaleza-fc','https://www.fotmob.com/matches/bucaramanga-vs-fortaleza-fc/e6wzi6l','2026-11-14'],
  'COL-alianza':['https://www.fotmob.com/teams/193029/squad/alianza-fc','https://www.fotmob.com/matches/millonarios-vs-alianza-fc/8ybq29b','2026-11-14'],
  'COL-ccuta-deportivo':['https://www.fotmob.com/teams/6254/squad/cucuta','https://www.fotmob.com/matches/cucuta-vs-cd-jaguares/16kopff8','2026-11-14'],
  'COL-deportivo-pasto':['https://www.fotmob.com/teams/4405/squad/deportivo-pasto','https://www.fotmob.com/matches/junior-fc-vs-deportivo-pasto/d7dbv','2026-11-12'],
};
const isLigaBetplaySquad=c=>{
  const pin=ligaBetplaySquads[c.clubId];
  return c.season==='2026'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===ligaBetplayLeagueMatch;
};
const mlsLeagueMatch='https://www.mlssoccer.com/news/audi-2026-mls-cup-playoffs-field-set-and-wild-card-match-schedule-announced';
const ligaMxLeagueMatch='https://www.ligamx.net/cancha/detallenoticia/47591/calendario-oficial-del-torneo-apertura-2026';
const mlsSquads={
  'USA-la-galaxy':['https://www.fotmob.com/teams/6637/squad/la-galaxy','https://www.fotmob.com/matches/real-salt-lake-vs-la-galaxy/1g7r4n','2026-11-08'],
  'USA-lafc':['https://www.fotmob.com/teams/867280/squad/los-angeles-fc','https://www.fotmob.com/matches/los-angeles-fc-vs-st-louis-city/xm2qlfzm#6580840','2026-11-24'],
  'USA-seattle-sounders':['https://www.fotmob.com/teams/130394/squad/seattle-sounders-fc','https://www.fotmob.com/matches/real-salt-lake-vs-seattle-sounders-fc/4b7c0hu#6580834','2026-11-20'],
  'USA-portland-timbers':['https://www.fotmob.com/teams/307690/squad/portland-timbers','https://www.fotmob.com/matches/fc-dallas-vs-portland-timbers/mnrhsos#6580836','2026-11-21'],
  'USA-san-jose-earthquakes':['https://www.fotmob.com/teams/6603/squad/san-jose-earthquakes','https://www.fotmob.com/matches/san-jose-earthquakes-vs-houston-dynamo-fc/1trfsc#6580839','2026-11-25'],
  'USA-colorado-rapids':['https://www.fotmob.com/teams/8314/squad/colorado-rapids','https://www.fotmob.com/matches/fc-dallas-vs-colorado-rapids/1sg7nz','2026-11-08'],
  'USA-real-salt-lake':['https://www.fotmob.com/teams/6606/squad/real-salt-lake','https://www.fotmob.com/matches/real-salt-lake-vs-vancouver-whitecaps/moueiyr#6665007','2026-11-23'],
  'USA-minnesota-united':['https://www.fotmob.com/teams/207242/squad/minnesota-united','https://www.fotmob.com/matches/san-jose-earthquakes-vs-minnesota-united/ai57clu','2026-11-08'],
  'USA-sporting-kansas-city':['https://www.fotmob.com/teams/6604/squad/sporting-kansas-city','https://www.fotmob.com/matches/sporting-kansas-city-vs-san-diego-fc/ilvaop7y','2026-11-08'],
  'USA-fc-dallas':['https://www.fotmob.com/teams/6399/squad/fc-dallas','https://www.fotmob.com/matches/fc-dallas-vs-portland-timbers/mnrhsos#6580836','2026-11-21'],
  'USA-austin-fc':['https://www.fotmob.com/teams/1218886/squad/austin-fc','https://www.fotmob.com/matches/portland-timbers-vs-austin-fc/evaku77m','2026-11-08'],
  'USA-houston-dynamo':['https://www.fotmob.com/teams/8259/squad/houston-dynamo-fc','https://www.fotmob.com/matches/san-jose-earthquakes-vs-houston-dynamo-fc/1trfsc#6580839','2026-11-25'],
  'USA-chicago-fire':['https://www.fotmob.com/teams/6397/squad/chicago-fire-fc','https://www.fotmob.com/matches/chicago-fire-fc-vs-charlotte-fc/bailzapa#6580835','2026-11-22'],
  'USA-columbus-crew':['https://www.fotmob.com/teams/6001/squad/columbus-crew','https://www.fotmob.com/matches/columbus-crew-vs-inter-miami-cf/5ynw6fqp#6580837','2026-11-21'],
  'USA-inter-miami':['https://www.fotmob.com/teams/960720/squad/inter-miami-cf','https://www.fotmob.com/matches/columbus-crew-vs-inter-miami-cf/5ynw6fqp#6580837','2026-11-21'],
  'USA-new-york-city-fc':['https://www.fotmob.com/teams/546238/squad/new-york-city-fc','https://www.fotmob.com/matches/dc-united-vs-new-york-city-fc/1y7avzxq','2026-11-07'],
  'USA-new-york-red-bulls':['https://www.fotmob.com/teams/6514/squad/new-york-red-bulls','https://www.fotmob.com/matches/red-bull-new-york-vs-atlanta-united/3vx0s0jm','2026-11-07'],
  'USA-philadelphia-union':['https://www.fotmob.com/teams/191716/squad/philadelphia-union','https://www.fotmob.com/matches/new-england-revolution-vs-philadelphia-union/915i9ls#6580838','2026-11-21'],
  'USA-atlanta-united':['https://www.fotmob.com/teams/773958/squad/atlanta-united','https://www.fotmob.com/matches/red-bull-new-york-vs-atlanta-united/3vx0s0jm','2026-11-07'],
  'USA-nashville-sc':['https://www.fotmob.com/teams/915807/squad/nashville-sc','https://www.fotmob.com/matches/fc-cincinnati-vs-nashville-sc/h4cat8m3#6665006','2026-11-22'],
};
const isMlsSquad=c=>{
  const pin=mlsSquads[c.clubId];
  return c.season==='2026'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===mlsLeagueMatch;
};
const ligaMxSquads={
  'MEX-amrica':['https://www.fotmob.com/teams/6576/squad/cf-america','https://www.fotmob.com/matches/cf-america-vs-tigres/1w7uw2#1000014649','2026-11-22'],
  'MEX-guadalajara':['https://www.fotmob.com/teams/7807/squad/chivas','https://www.fotmob.com/matches/cruz-azul-vs-chivas/1plwzs#1000014650','2026-11-22'],
  'MEX-cruz-azul':['https://www.fotmob.com/teams/6578/squad/cruz-azul','https://www.fotmob.com/matches/cruz-azul-vs-chivas/1plwzs#1000014650','2026-11-22'],
  'MEX-pumas-unam':['https://www.fotmob.com/teams/1946/squad/pumas','https://www.fotmob.com/matches/pumas-vs-monterrey/skgi7#1000014648','2026-11-22'],
  'MEX-tigres-uanl':['https://www.fotmob.com/teams/8561/squad/tigres','https://www.fotmob.com/matches/cf-america-vs-tigres/1w7uw2#1000014649','2026-11-22'],
  'MEX-monterrey':['https://www.fotmob.com/teams/7849/squad/monterrey','https://www.fotmob.com/matches/pumas-vs-monterrey/skgi7#1000014648','2026-11-22'],
  'MEX-toluca':['https://www.fotmob.com/teams/6618/squad/toluca','https://www.fotmob.com/matches/toluca-vs-pachuca/1qaynf#1000014647','2026-11-21'],
  'MEX-santos-laguna':['https://www.fotmob.com/teams/7857/squad/santos-laguna','https://www.fotmob.com/matches/leon-vs-santos-laguna/s06zo#1000014646','2026-11-21'],
  'MEX-pachuca':['https://www.fotmob.com/teams/7848/squad/pachuca','https://www.fotmob.com/matches/toluca-vs-pachuca/1qaynf#1000014647','2026-11-21'],
  'MEX-atlas':['https://www.fotmob.com/teams/6577/squad/atlas','https://www.fotmob.com/matches/atlas-vs-fc-juarez/2qui27oy#1000014644','2026-11-21'],
  'MEX-necaxa':['https://www.fotmob.com/teams/1842/squad/necaxa','https://www.fotmob.com/matches/necaxa-vs-queretaro-fc/49m1w#1000014651','2026-11-23'],
  'MEX-puebla':['https://www.fotmob.com/teams/7847/squad/puebla','https://www.fotmob.com/matches/atletico-de-san-luis-vs-puebla/1o2rje#1000014643','2026-11-21'],
  'MEX-quertaro':['https://www.fotmob.com/teams/1943/squad/queretaro-fc','https://www.fotmob.com/matches/necaxa-vs-queretaro-fc/49m1w#1000014651','2026-11-23'],
  'MEX-mazatln':['https://www.fotmob.com/teams/1170234/squad/mazatlan-fc','https://www.fotmob.com/matches/tigres-vs-mazatlan-fc/8v6dqajn#5101861','2026-04-25'],
  'MEX-jurez':['https://www.fotmob.com/teams/649424/squad/fc-juarez','https://www.fotmob.com/matches/atlas-vs-fc-juarez/2qui27oy#1000014644','2026-11-21'],
  'MEX-atltico-san-luis':['https://www.fotmob.com/teams/6358/squad/atletico-de-san-luis','https://www.fotmob.com/matches/atletico-de-san-luis-vs-puebla/1o2rje#1000014643','2026-11-21'],
};
const isLigaMxSquad=c=>{
  const pin=ligaMxSquads[c.clubId];
  return c.season==='2026'&&pin&&c.url===pin[0]&&c.matchSheet===pin[1]&&c.matchDate===pin[2]&&
    c.leagueMatch===ligaMxLeagueMatch;
};
const portugalSupplements={
  "POR-vitria-guimares": {"Lucas Furtado": "https://www.zerozero.pt/jogo/2026-11-21-vitoria-sc-sc-braga/12799244", "Alioune Ndoye": "https://www.zerozero.pt/jogo/2026-11-21-vitoria-sc-sc-braga/12799244", "Lohann Doucet": "https://vitoriasc.pt/2026/07/14/lohann-doucet-e-conquistador-ate-2029/", "Arnel Jakupović": "https://vitoriasc.pt/2026/09/02/arnel-jakupovic-e-reforco-dos-conquistadores/"},
  "POR-estoril": {"Longin Bimai": "https://www.fotmob.com/teams/7842/squad/estoril"},
  "POR-rio-ave": {"Julien Lomboto": "https://www.fotmob.com/matches/rio-ave-vs-braga/2pl7me?player=841352", "Antoine Wenck": "https://www.fotmob.com/players/1210508/diogo-nascimento", "Jakub Brabec": "https://www.ligaportugal.pt/backoffice/assets/Rio_Ave_FC_Estrela_Amadora_Jornada_6_53048b7468.pdf", "Antzelo Sina": "https://www.fotmob.com/players/776584/pedro-amaral"},
  "POR-santa-clara": {"Vitinho": "https://www.transfermarkt.com/vitinho/profil/spieler/1072630", "Sorriso": "https://www.fotmob.com/players/1927888/sorriso"},
  "POR-casa-pia": {"Henrique Araújo": "https://www.slbenfica.pt/en-us/agora/noticias/2026/07/28/futebol-benfica-henrique-araujo-transferencia-casa-pia", "João Rêgo": "https://www.record.pt/futebol/futebol-nacional/liga-betclic/casa-pia/detalhe/joao-rego-reforca-casa-pia-por-emprestimo-do-benfica", "Aymen Zouin": "https://www.zerozero.pt/equipa/casa-pia-ac/2412"},
  "POR-avs": {"Leonardo Rivas": "https://www.zerozero.pt/jogador/leonardo-rivas/728579?epoca_id=150", "Carlos Ponck": "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263", "Mateus Pivô": "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263"},
  "POR-tondela": {"João Lima": "https://cdtondela.pt/futebol/equipa-principal/plantel", "Gastón Novero": "https://cdtondela.pt/noticia/4792"},
  "POR-benfica": {"Diogo Ferreira": "https://www.slbenfica.pt/en-us/futebol/plantel-principal/ferreira-diogo"},
  "POR-porto": {"Chris Smalling": "https://www.fcporto.pt/pt/noticias/20260930-pt-conheco-a-historia-deste-clube-sei-que-e-tudo-sobre-ganhar", "Souza": "https://www.fcporto.pt/pt/noticias/20261028-pt-o-onze-portista-para-a-estreia-na-taca-da-liga", "Gabriel Mec": "https://www.fcporto.pt/pt/noticias/20261028-pt-o-onze-portista-para-a-estreia-na-taca-da-liga", "Seko Fofana": "https://www.fcporto.pt/pt/noticias/20260826-pt-seko-fofana-de-volta-ao-fc-porto", "Mateus Mide": "https://www.fcporto.pt/pt/noticias/20261028-pt-o-onze-portista-para-a-estreia-na-taca-da-liga"},
  "POR-sporting-cp": {"Francisco Silva": "https://www.uefa.com/uefachampionsleague/clubs/players/250169894--francisco-silva/", "Pedro Lima": "https://www.sporting.pt/en/news/football/main-team/2026-05-28/sporting-cp-sign-pedro-lima"},
  "POR-braga": {"João Carvalho": "https://www.fotmob.com/players/1633013/joao-carvalho", "Flinto Costa": "https://www.abola.pt/futebol/jogo/rio-ave-sc-braga-11216343/liveblog"},
};
const portugueseValueUpdate="https://www.transfermarkt.com/liga-portugal-market-values-samu-drops-again-prestianni-doubles-his-market-value/view/news/487931";
const marketHistory=s=>sourcePath(s,'www.transfermarkt.com',/^\/[a-z0-9-]+\/marktwertverlauf\/spieler\/\d+\/?$/);
const marketArticle=s=>sourcePath(s,'www.transfermarkt.com',/^\/[a-z0-9-]+\/view\/news\/\d+\/?$/);
const marketProfile=s=>sourcePath(s,'www.transfermarkt.com',/^\/[a-z0-9-]+\/profil\/spieler\/\d+(?:\/1000|\/sort\/matches)?\/?$/);
const rolesByGroup={Goalkeepers:['GK'],Defenders:['DC','FB','WB'],Midfielders:['DM','CM','AM','W'],Forwards:['ST','W']};
const methods={flashscore:'Flashscore','premier-league':'Premier League',laliga:'LaLiga','serie-a':'Serie A',bundesliga:'Bundesliga','ligue-1':'Ligue 1',netherlands:'Dutch','liga-portugal':'Liga Portugal','super-lig':'Süper Lig',ekstraklasa:'Ekstraklasa',brasileirao:'Brasileirão','liga-profesional':'Liga Profesional','liga-betplay':'Liga BetPlay',mls:'MLS','liga-mx':'Liga MX'};
const reviewedLoans=[
  ["Matheus França", "ENG-crystal-palace", "POR-alverca", "https://www.cpfc.co.uk/news/announcement/matheus-franca-heads-to-alverca-on-loan/", "2026-09-04", "Matheus Franca"],
  ["Leo Shahar", "ENG-newcastle-united", "POR-arouca", "https://www.newcastleunited.com/en/news/leo-shahar-joins-fc-arouca-on-loan", "2026-09-04"],
  ["Claudio Echeverri", "ENG-manchester-city", "POR-benfica", "https://www.slbenfica.pt/en-us/agora/noticias/2026/09/02/futebol-benfica-echeverri-reforco-contratacao", "2026-09-02"],
  ["Mikey Moore", "ENG-tottenham-hotspur", "GER-fc-kln", "https://www.tottenhamhotspur.com/news/1087833/mikey-joins-koln-on-loan", "2026-08-31"],
  ["Ethan Nwaneri", "ENG-arsenal", "GER-borussia-dortmund", "https://www.bvb.de/de/en/news/news-overview/news.html/2026/9/1/BVB-signs-Ethan-Nwaneri-on-loan.html", "2026-09-01"],
];
const baselineCorrections=[
  ["Toni Borevković", "m1:TUR-samsunspor:5", "POR-vitria-guimares", "https://vitoriasc.pt/2026/09/04/toni-borevkovic-regressa-ao-castelo/", "2026-09-04"],
  ["Oliwier Zych", "m1:BRA-vit-ria:1", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Óscar Rivas", "m1:BRA-vit-ria:3", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Thiago Balieiro", "m1:BRA-vit-ria:6", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["João Mendes", "m1:BRA-vit-ria:8", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Tony Strata", "m1:BRA-vit-ria:9", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Oumar Camara", "m1:BRA-vit-ria:14", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Telmo Arcanjo", "m1:BRA-vit-ria:15", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Alioune Ndoye", "m1:BRA-vit-ria:16", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Patrick Ouotro", "m1:BRA-vit-ria:17", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Matija Mitrović", "m1:BRA-vit-ria:18", "POR-vitria-guimares", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223849/vitoria-guimaraes_fc-porto/", "2026-11-08"],
  ["Kaique Rocha", "m1:COL-santa-fe:9", "POR-casa-pia", "https://www.fotmob.com/matches/alverca-vs-casa-pia-ac/bdqtqqp", "2026-11-07"],
  ["Renato Marin", "m1:COL-atl-tico-bucaramanga:1", "POR-nacional", "https://www.psg.fr/en/content/pr-renato-marin-joins-cd-nacional-on-season-long-loan", "2026-07-06"],
  ["Lawrence Ofori", "m1:NGA-lobi-stars:13", "POR-casa-pia", "https://www.fotmob.com/matches/alverca-vs-casa-pia-ac/bdqtqqp", "2026-11-07"],
  ["Sabit Abdulai", "m1:GHA-nsoatreman:13", "POR-alverca", "https://www.fotmob.com/matches/alverca-vs-casa-pia-ac/bdqtqqp", "2026-11-07"],
  ["Abraham Marcus", "m1:EGY-al-ittihad-alexandria:17", "POR-estrela-amadora", "https://www.worldfootball.net/match-report/co123/portugal-primeira-liga/ma12223831/estrela-amadora_sl-benfica/", "2026-11-08"],
  ["Zé Ricardo", "m1:COL-uni-n-magdalena:7", "POR-tondela", "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263", "2026-11-21"],
  ["Vitinho", "m1:COL-uni-n-magdalena:14", "POR-santa-clara", "https://www.transfermarkt.com/vitinho/profil/spieler/1072630", "2026-07-13"],
  ["Jhonatan", "m1:COL-uni-n-magdalena:1", "POR-alverca", "https://www.worldfootball.net/teams/te17608/fc-alverca/vs2026-2027/squad/", null],
  ["Bebeto", "m1:BRA-s-o-paulo:7", "POR-tondela", "https://www.zerozero.pt/jogo/2026-11-21-afs-cd-tondela/12799263", "2026-11-21"],
  ["João Moutinho", "m1:POL-rak-w-cz-stochowa:14", "POR-braga", "https://www.abola.pt/futebol/jogo/rio-ave-sc-braga-11216343/liveblog", "2026-11-08"],
  ["Bernardo Fontes", "m1:BRA-red-bull-bragantino:1", "POR-braga", "https://scbraga.pt/equipa-principal-dia-3-da-epoca-2026-27/", "2026-06-24"],
  ["Gianluca Prestianni", "m1:COL-atl-tico-nacional:18", "POR-benfica", "https://www.slbenfica.pt/pt-pt/agora/noticias/2026/11/08/futebol-cronica-estrela-da-amadora-benfica-11-jornada-liga-betclic", "2026-11-08"],
  ["Luis Suárez", "m1:COL-independiente-medell-n:18", "POR-sporting-cp", "https://www.sporting.pt/en/football/main-team/squad/luis-javier-suarez-charris", null],
  ["Enzo Barrenechea", "m1:COL-patriotas:11", "POR-benfica", "https://www.slbenfica.pt/en-US/Futebol/plantel-principal", null],
  ["Santiago Giménez", "m1:MEX-le-n:17", "POR-porto", "https://www.fcporto.pt/pt/noticias/20260831-pt-santiago-gimenez-e-dragao", "2026-08-31"],
  ["Zaidu Sanusi", "m1:EGY-enppi:4", "POR-porto", "https://www.fcporto.pt/pt/futebol/fcporto/jogador/zaidu", null],

  ["Jens Toornstra", "m1:POR-vit-ria-guimar-es:11", "NED-sparta-rotterdam", "https://www.sparta-rotterdam.nl/sparta-verslaat-op-110-jarig-jubileum-van-het-kasteel-willem-ii/", "2026-10-18"],
  ["Sydney van Hooijdonk", "m1:POR-estrela-amadora:17", "NED-pec-zwolle", "https://peczwolle.nl/nieuws/pec-zwolle-versterkt-zich-met-sydney-van-hooijdonk", "2026-09-01"],
  ["Sofyan Amrabat", "m1:TUR-fenerbah-e:17", "NED-ajax", "https://www.ajax.nl/teams/ajax-1/sofyan-amrabat", null],
  ["Jorg Schreuders", "m1:TUR-antalyaspor:13", "NED-groningen", "https://fcgroningen.nl/teams/selectie", null],
  ["Stijn Bultman", "m1:TUR-karag-mr-k:8", "NED-heracles-almelo", "https://www.heracles.nl/team/", null],
  ["Mitchel Bakker", "m1:POL-bruk-bet-termalica:3", "NED-nec-nijmegen", "https://www.nec-nijmegen.nl/nieuws/nieuws/n.e.c.-legt-mitchel-bakker-vast.htm", "2026-10-08"],
  ["Gonzalo Crettaz", "m1:ARG-gimnasia-la-plata:1", "NED-nec-nijmegen", "https://www.nec-nijmegen.nl/teams.htm", null],
  ["Caio Henrique", "m1:COL-deportivo-cali:4", "NED-ajax", "https://www.ajax.nl/teams/ajax-1/caio-henrique", null],
  ["Rodrigo Guth", "m1:COL-fortaleza-ceif:9", "NED-fortuna-sittard", "https://www.worldfootball.net/teams/te828/fortuna-sittard/squad/", null],
  ["Sergiño Dest", "m1:MEX-atl-tico-san-luis:6", "NED-psv-eindhoven", "https://www.psv.nl/teams/psv1", null],
  ["Kamal Sowah", "m1:NGA-nasarawa-united:11", "NED-nac-breda", "https://www.nac.nl/team/eerste-elftal", null],

  ["Youri Regeer", "m1:NED-ajax:10", "GER-werder-bremen", "https://www.werder.de/en/news/first-team/2026-2027/regeer-loan-31082026", "2026-08-31"],
  ["Maximilian Rohr", "m1:POL-rak-w-cz-stochowa:6", "GER-elversberg", "https://www.bundesliga.com/en/player/maximilian-rohr", null],
  ["Noah Atubolu", "m1:GER-sc-freiburg:1", "GER-eintracht-frankfurt", "https://en.eintracht.de/news/eintracht-frankfurt-verpflichtet-noah-atubolu-178912/", "2026-08-28"],
  ["Felix Uduokhai", "m1:TUR-be-ikta:5", "GER-union-berlin", "https://www.fc-union-berlin.de/en/news/felix-uduokhai-with-a-new-challenge-at-the-alte-foersterei-se8y4c", "2026-08-27"],
  ["Guéla Doué", "m1:FRA-strasbourg:7", "GER-bayer-leverkusen", "https://www.bayer04.de/en-us/news/bayer04/bayer-04-sign-ivorian-international-guela-doue", "2026-09-01"],
  ["Facundo Medina", "m1:BRA-cear:4", "GER-bayer-leverkusen", "https://www.bayer04.de/en-us/news/bayer04/bayer-04-sign-argentine-world-cup-runner-up-facundo-medina-from-marseille", "2026-08-11"],
  ["Victor Boniface", "m1:EGY-petrojet:17", "GER-bayer-leverkusen", "https://www.bundesliga.com/en/player/victor-boniface", null],
  ["Joe Scally", "m1:MEX-le-n:4", "GER-borussia-mnchengladbach", "https://www.bundesliga.com/en/player/joe-scally", null],
  ["Alidu Seidu", "m1:FRA-rennes:5", "FRA-nice", "https://www.ogcnice.com/en/article/130857/alidu-seidu-joins-ogc-nice-on-loan.html", "2026-09-18"],
  ["Alidu Seidu", "m1:EGY-ismaily:6", "FRA-nice", "https://www.ogcnice.com/en/article/130857/alidu-seidu-joins-ogc-nice-on-loan.html", "2026-09-18"],
  ["Alidu Seidu", "m1:KEN-nairobi-city-stars:9", "FRA-nice", "https://www.ogcnice.com/en/article/130857/alidu-seidu-joins-ogc-nice-on-loan.html", "2026-09-18"],
  ["Alidu Seidu", "m1:KEN-kenya-commercial-bank:3", "FRA-nice", "https://www.ogcnice.com/en/article/130857/alidu-seidu-joins-ogc-nice-on-loan.html", "2026-09-18"],
  ["Alidu Seidu", "m1:KEN-muhoroni-youth:6", "FRA-nice", "https://www.ogcnice.com/en/article/130857/alidu-seidu-joins-ogc-nice-on-loan.html", "2026-09-18"],
  ["Sofiane Diop", "m1:TUR-antalyaspor:12", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Yéhvann Diouf", "m1:POL-rak-w-cz-stochowa:1", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Salis Abdul Samed", "m1:EGY-al-ahly:10", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Mohamed Abdelmonem", "m1:EGY-ceramica-cleopatra:6", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Mohamed Abdelmonem", "m1:EGY-pharco:4", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Mohamed Abdelmonem", "m1:EGY-baladeyet-el-mahalla:7", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Mohamed Abdelmonem", "m1:KEN-bandari:8", "FRA-nice", "https://www.ogcnice.com/fr/f/equipes/2026-2027/equipe-pro", null],
  ["Ayase Ueda", "m1:NED-feyenoord:17", "FRA-lille", "https://www.losc.fr/joueurs/ayase-ueda", "2026-08-31"],
  ["Orlando Gill", "m1:ARG-san-lorenzo:1", "FRA-lille", "https://www.losc.fr/actualites/2026-08-26/le-gardien-international-paraguayen-orlando-gill-est-lillois", "2026-08-26"],
  ["Ernest Nuamah", "m1:NGA-el-kanemi-warriors:18", "FRA-lyon", "https://www.ol.fr/en/football/roster/players/ernest-nuamah", null],
  ["Nicolás Tagliafico", "m1:COL-c-cuta-deportivo:6", "FRA-lyon", "https://www.ol.fr/fr/actualites/corentin-tolisso-mon-objectif-c-etait-de-rester-au-club-vous-connaissez-mon-amour-pour-l-ol", "2026-07-08"],
  ["Clinton Mata", "m1:COL-c-cuta-deportivo:7", "FRA-lyon", "https://www.ol.fr/fr/actualites/corentin-tolisso-mon-objectif-c-etait-de-rester-au-club-vous-connaissez-mon-amour-pour-l-ol", "2026-07-08"],
  ["Casper Tengstedt", "m1:NED-feyenoord:18", "FRA-toulouse", "https://www.toulousefc.com/play/blog/2026/08/casper-tengstedt-sixieme-recrue-du-mercato-estival-toulousain", "2026-08-31"],
  ["Djibril Sidibé", "m1:NED-az-alkmaar:7", "FRA-le-mans", "https://www.lemansfc.fr/index.php?section=actualites-contenu&actu=4125", "2026-08-18"],
  ["Kevin Trapp", "m1:NED-volendam:1", "FRA-paris-fc", "https://www.fotmob.com/teams/6379/squad/paris-fc", null],
  ["Bradley Locko", "m1:POR-vit-ria-guimar-es:6", "FRA-brest", "https://www.sb29.bzh/mercato-2026.php", null],
  ["Adama Camara", "m1:POL-jagiellonia-bia-ystok:12", "FRA-paris-fc", "https://www.fotmob.com/teams/6379/squad/paris-fc", null],
  ["Vanderson", "m1:BRA-cear:7", "FRA-monaco", "https://www.asmonaco.com/en/news/short-on-finishing-touch-as-monaco-fight-back-to-snatch-a-draw-against-auxerre", "2026-11-21"],
  ["Emerson Palmieri", "m1:ARG-godoy-cruz:9", "FRA-marseille", "https://www.om.fr/fr/equipe/hommes", null],
  ["Bryan Reynolds", "m1:USA-seattle-sounders:6", "FRA-rennes", "https://www.staderennais.com/en/news/linternational-americain-bryan-reynolds-en-renfort", "2026-07-09"],
  ["Mark McKenzie", "m1:USA-new-york-red-bulls:5", "FRA-toulouse", "https://www.rclens.fr/fr/compte-rendu-rclens-toulousefc-20261121", "2026-11-21"],
  ["Luca Koleosho", "m1:MEX-pumas-unam:10", "FRA-paris-fc", "https://parisfc.fr/pro-homme-joueurs/luca-koleosho/", null],
  ["Mohammed Salisu", "m1:EGY-enppi:8", "FRA-monaco", "https://www.fotmob.com/teams/9829/squad/monaco", null],
  ["Nathaniel Adjei", "m1:EGY-al-ittihad-alexandria:8", "FRA-lorient", "https://www.fotmob.com/teams/8689/squad/lorient", null],
];
function fail(message){throw Error(message);}
function number(v,min,max,label){if(!v||v==='?')return null;if(!/^\d+$/.test(v)||+v<min||+v>max)fail(`Invalid ${label}: ${v}`);return +v;}
function append(capture,current){
  const {edition,checked,clubs,method='flashscore'}=capture;
  if(!Object.hasOwn(methods,method)||!date(checked)||typeof edition!=='string'||!edition.startsWith(`${checked}-${method}-`)||Object.hasOwn(current.editions,edition))fail(`A new, dated ${Object.hasOwn(methods,method)?methods[method]:'squad'} edition is required`);
  const premier=method==='premier-league',laliga=method==='laliga',serieA=method==='serie-a',bundesliga=method==='bundesliga',ligue1=method==='ligue-1',dutch=method==='netherlands',portugal=method==='liga-portugal',superLig=method==='super-lig',ekstraklasa=method==='ekstraklasa',brasileirao=method==='brasileirao',ligaProfesional=method==='liga-profesional',ligaBetplay=method==='liga-betplay',mls=method==='mls',ligaMx=method==='liga-mx';
  const matched=serieA||bundesliga||ligue1||dutch||portugal||superLig||ekstraklasa||brasileirao||ligaProfesional||ligaBetplay||mls||ligaMx,flashscore=!premier&&!laliga&&!matched;
  if(premier&&(!date(capture.published)||capture.published>checked||!leagueNews(capture.url)||!leagueNews(capture.registration)||capture.url===capture.registration))fail('Expected dated, distinct Premier League squad and registration articles');
  if(!Array.isArray(clubs)||!clubs.length)fail('No squad captures');
  const next=structuredClone(current),batch={};
  for(const c of clubs){
    const club=members.get(c.clubId);
    if(!club||Object.hasOwn(batch,club.name))fail(`Unknown or duplicate atlas club: ${c.clubId}`);
    if(!c.season||!/^(?:\d{4})(?:\/\d{2})?$/.test(c.season)||c.sourceSeason!==c.season)fail(`${club.name}: source season must match the requested season`);
    if(flashscore&&(!isFlashscore(c.url)||!/^\/team\/[^/]+\/[A-Za-z0-9]{8}\/(?:squad\/|results\/|standings\/)?$/.test(new URL(c.url).pathname)))fail(`${club.name}: expected a Flashscore team page`);
    if(premier&&(!c.clubId.startsWith('ENG-')||c.playerSources||c.url))fail(`${club.name}: not a supported Premier League capture`);
    if(laliga&&(!isLaLigaSquad(c.url,c.clubId)||c.playerSources))fail(`${club.name}: expected its official LaLiga squad page`);
    if(matched&&(!(portugal?isPortugalSquad(c):superLig?isSuperLigSquad(c):ekstraklasa?isEkstraklasaSquad(c):ligaProfesional?isLigaProfesionalSquad(c):ligaBetplay?isLigaBetplaySquad(c):mls?isMlsSquad(c):ligaMx?isLigaMxSquad(c):brasileirao?isBrasileiraoSquad(c):dutch?isDutchSquad(c):ligue1?isLigue1Squad(c):(serieA?isSerieASquad:isBundesligaSquad)(c.url,c.matchSheet,c.matchDate,c.clubId))||c.playerSources||!date(c.matchDate)||c.matchDate>checked))fail(`${club.name}: expected its ${methods[method]} squad and dated match evidence`);
    const source=premier?{squad:capture.url,registration:capture.registration}:matched?{squad:c.url,matchSheet:c.matchSheet}:{squad:c.url}, players=[],ids=new Set(),profileIds=new Set(),names=new Map(),shirts=new Map();
    for(const [group,role] of Object.entries(roles)){
      const body=c.groups?.[group];
      if(typeof body!=='string'||!body.trim())fail(`${club.name}: missing ${group.toLowerCase()}`);
      for(const line of body.trim().split(/\r?\n/)){
        // Optional fifth field: a Flashscore player ID to distinguish real namesakes.
        const [name,shirt,age,nation,profileId,extra]=line.split('|').map(s=>s.trim());
        const base=slug(name),id=profileId?`${base}-${profileId.toLowerCase()}`:base;
        const profileUrl=c.playerSources?.[id];
        if(extra!==undefined||!base||ids.has(id)||names.has(base)&&(!profileId||!names.get(base)))fail(`${club.name}: invalid/duplicate row ${line}`);
        if(!flashscore&&profileId!==undefined)fail(`${club.name}: unexpected Flashscore player ID`);
        if(profileId!==undefined){
          const valid=/^[A-Za-z0-9]{8}$/.test(profileId)&&isFlashscore(profileUrl)&&new RegExp(`^/player/[^/]+/${profileId}/$`).test(new URL(profileUrl).pathname);
          if(!valid||profileIds.has(profileId))fail(`${club.name}: invalid/duplicate profile for ${name}`);
          profileIds.add(profileId);
        }
        names.set(base,Boolean(profileId));ids.add(id);
        const position=!flashscore&&Object.hasOwn(c.positions||{},id)?c.positions[id]:role;
        if(!rolesByGroup[group].includes(position))fail(`${club.name}: invalid position for ${name}`);
        const row=[id,name,position,number(age,15,50,'age'),number(shirt,1,99,'shirt'),nation||null,['squad']];
        players.push(row);
        if(row[4]!=null){const group=shirts.get(row[4])||[];group.push(row);shirts.set(row[4],group);}
      }
    }
    for(const group of shirts.values())if(group.length>1){
      if(!flashscore)fail(`${club.name}: duplicated official shirt number`);
      for(const row of group)row[4]=null;
    }
    if(!flashscore&&Object.keys(c.positions||{}).some(id=>!ids.has(id)))fail(`${club.name}: position key has no listed player`);
    if(players.length<18||players.filter(r=>r[2]==='GK').length<2)fail(`${club.name}: thin squad; leave it open`);
    const rowById=new Map(players.map(r=>[r[0],r])), values={};
    for(const [player,url] of Object.entries(c.playerSources||{})){
      const row=rowById.get(slug(player));
      if(!row||row[1]!==player&&row[0]!==player||!isFlashscore(url)||!/^\/(team|player)\/[^/]+\/[A-Za-z0-9]{8}\/$/.test(new URL(url).pathname))fail(`${club.name}: invalid Flashscore evidence for ${player}`);
      const key=`player:${row[0]}`;
      source[key]=url;row[6].push(key);
    }
    if(ligue1||dutch||portugal||superLig||ekstraklasa||brasileirao||ligaProfesional||ligaBetplay||mls||ligaMx){
      source.leagueMatch=c.leagueMatch;
      if((ligue1||portugal)&&c.officialSquad)source.officialSquad=c.officialSquad;
      if(dutch&&c.details)source.details=c.details;
      for(const [player,url] of Object.entries(c.supplements||{})){
        const row=rowById.get(slug(player));
        if(row?.[1]!==player||(portugal?portugalSupplements:dutch?dutchSupplements:ligue1Supplements)[c.clubId]?.[player]!==url)fail(`${club.name}: invalid supplementary evidence for ${player}`);
        const key=`player:${row[0]}`;
        source[key]=url;row[6].push(key);
      }
    }else if(c.supplements!==undefined)fail(`${club.name}: unsupported supplementary evidence`);
    for(const {player,playerId,eur,url,asOf=null} of c.publicValues||[]){
      const row=rowById.get(playerId??slug(player));
      if(row?.[1]!==player||!(!flashscore?(marketProfile(url)||(laliga||dutch)&&marketArticle(url)||portugal&&url===portugueseValueUpdate&&asOf==='2026-09-29'||(bundesliga||ligue1||dutch||portugal)&&marketHistory(url))&&date(asOf)&&!playerId:isFlashscore(url)&&/^\/player\/[^/]+\/[A-Za-z0-9]{8}\/(?:transfers\/)?$/.test(new URL(url).pathname))||!Number.isSafeInteger(eur)||eur<1||asOf!==null&&(!date(asOf)||asOf>checked))fail(`${club.name}: invalid public value for ${player}`);
      if(playerId&&source[`player:${playerId}`]!==url.replace(/\/transfers\/$/,'/'))fail(`${club.name}: quote must match the player profile for ${player}`);
      if(Object.hasOwn(values,row[0]))fail(`${club.name}: duplicate public value for ${player}`);
      values[row[0]]={eur,url,asOf,checked};
    }
    batch[club.name]={clubId:c.clubId,nation:club.nation,season:c.season,checked,method,coverage:'listed-players',sources:source,players,...(premier?{published:capture.published}:{}),...(matched?{matchDate:c.matchDate}:{}),...(dutch||portugal?{competition:c.competition}:{}),...(Object.keys(values).length?{values}:{})};
  }
  // Exact, corroborated moves only; never infer that two club rows refer to the same person by name alone.
  if(capture.loanMoves!==undefined){
    if(!(bundesliga||portugal)||!Array.isArray(capture.loanMoves)||!capture.loanMoves.length)fail('Unsupported loan evidence');
    for(const move of capture.loanMoves){
      const {player,fromClubId,toClubId,url,asOf}=move||{};
      const pin=reviewedLoans.find(r=>[player,fromClubId,toClubId,url,asOf].every((value,i)=>value===r[i]));
      if(!pin||asOf>checked)fail('Unsupported loan evidence');
      const from=members.get(fromClubId).name,to=batch[members.get(toClubId).name],id=slug(player);
      const row=to?.players.find(r=>r[0]===id&&r[1]===player);
      const priorName=pin[5]??player; // An exact, reviewed display-name variant, not a fuzzy identity match.
      let prior=current.latest;
      while(prior&&!Object.hasOwn(current.editions[prior],from))prior=current.parents[prior];
      if(!row||!prior||!current.editions[prior][from].players.some(r=>r[0]===id&&r[1]===priorName))fail('Loan evidence must match both squad rows');
      const key=`loan:${id}`;
      if(Object.hasOwn(to.sources,key))fail('Duplicate loan evidence');
      to.sources[key]=url;
      row[6].push(key);
      (to.loanMoves??=[]).push({playerId:id,fromClubId,asOf});
    }
  }
  // Legacy captures may contain one correction; new ones can list several exact baseline IDs.
  if(capture.baselineMove!==undefined||capture.baselineMoves!==undefined){
    if(!(bundesliga||ligue1||dutch||portugal)||capture.baselineMoves!==undefined&&(!Array.isArray(capture.baselineMoves)||capture.baselineMove!==undefined))fail('Unsupported baseline move evidence');
    for(const move of capture.baselineMoves??[capture.baselineMove]){
      const {player,fromId,toClubId,url,asOf}=move||{};
      if(!baselineCorrections.some(r=>[player,fromId,toClubId,url,asOf].every((value,i)=>value===r[i]))||asOf!==null&&asOf>checked)fail('Unsupported baseline move evidence');
      const to=batch[members.get(toClubId).name],id=slug(player);
      const row=to?.players.find(r=>r[0]===id&&r[1]===player);
      if(!row||!require('../src/world-players.json').rows.some(r=>r[0]===fromId&&slug(r[3])===id))fail('Baseline move evidence must match both squad rows');
      const key=`transfer:${id}`;
      if(to.excludeLegacyIds?.includes(fromId)||Object.hasOwn(to.sources,key)&&to.sources[key]!==url)fail('Duplicate baseline move evidence');
      if(!Object.hasOwn(to.sources,key)){to.sources[key]=url;row[6].push(key);}
      (to.excludeLegacyIds??=[]).push(fromId);
    }
  }
  next.parents[edition]=next.latest;next.editions[edition]=batch;next.latest=edition;
  return next;
}
function serialize(next){
  // Keep player records compact, including earlier editions.
  function render(o,depth=0){
    if(o===null||typeof o!=='object'||Array.isArray(o)&&o.every(v=>!Array.isArray(v)&&(!v||typeof v!=='object')))return JSON.stringify(o);
    const space='  '.repeat(depth),indent=space+'  ';
    if(Array.isArray(o))return '[\n'+o.map(r=>`${indent}${JSON.stringify(r)}`).join(',\n')+'\n'+space+']';
    const items=Object.entries(o);
    return items.length?'{\n'+items.map(([k,v])=>`${indent}${JSON.stringify(k)}: ${render(v,depth+1)}`).join(',\n')+'\n'+space+'}':'{}';
  }
  return render(next)+'\n';
}
if(require.main===module){
  try{
    const file=process.argv[2];if(!file)fail('Usage: import-flashscore-squads.cjs <capture.json> [--write]');
    const next=append(JSON.parse(fs.readFileSync(file,'utf8')),JSON.parse(fs.readFileSync(catalogue,'utf8')));
    if(process.argv.includes('--write')){const tmp=catalogue+'.tmp';fs.writeFileSync(tmp,serialize(next));fs.renameSync(tmp,catalogue);}
    console.table(Object.entries(next.editions[next.latest]).map(([club,r])=>({club,players:r.players.length,season:r.season})));
    console.log(`${next.latest}: ${process.argv.includes('--write')?'appended':'validated (dry run)'}`);
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={append,isFlashscore,isLaLigaSquad,isSerieASquad,isBundesligaSquad,serialize};
