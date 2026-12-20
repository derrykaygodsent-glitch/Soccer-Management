/* Build the offline game. Fonts, icons and player portraits travel with the HTML. */
'use strict';
const { readFileSync, writeFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const src = join(__dirname, 'src');
const read = name => readFileSync(join(src, name), 'utf8');
const base64 = name => readFileSync(join(src, name)).toString('base64');
const css = [read('tokens.css'), read('style.css'), read('home.css'), read('club.css'), read('matchday.css'), read('season.css'), read('office.css'), read('reading.css'), read('tactics-desk.css'), read('entry.css'), read('console.css'), read('managers-office.css'), read('squad-office.css'), read('club-hub.css'), read('founder-studio.css'), read('world-hub.css'), read('life-hub.css'), read('career-hub.css'), read('relationships-hub.css'), read('finance-hub.css'), read('assets-hub.css'), read('world-market.css'), read('job-market.css'), read('settings-hub.css'), read('desk-skin.css'), read('inbox-newsroom.css'), read('calendar-desk.css'), read('matches-desk.css'), read('training-room.css'), read('backroom.css'), read('scout-centre.css'), read('development.css'), read('registration.css')].join('\n')
  .replaceAll('{{FAMILY_STREET}}', () => base64('media/family-street.jpg'))
  .replaceAll('{{LOCAL_REPORTER}}', () => base64('media/local-reporter.webp'))
  .replaceAll('{{LOCAL_FOUNDER}}', () => base64('media/local-founder.webp'))
  .replaceAll('{{COMMUNITY_EVENT}}', () => base64('media/community-event.webp'))
  .replaceAll('{{MARKET_RADIO}}', () => base64('media/market-radio.webp'))
  .replaceAll('{{REGISTRATION_KIT_ROOM}}', () => base64('media/registration-kit-room.webp'))
  .replaceAll('{{DEVELOPMENT_ANALYSIS}}', () => base64('media/development-analysis.webp'))
  .replaceAll('{{TRAINING_GROUND_SCENE}}', () => base64('media/training-ground-scene.webp'))
  .replaceAll('{{HOUSEHOLD}}', () => base64('media/household.jpg'))
  .replaceAll('{{OPEN_GROUND}}', () => base64('media/open-ground.jpg'))
  .replaceAll('{{ENTRY_ROOM}}', () => base64('media/entry-room.jpg'))
  .replaceAll('{{ENTRY_TUNNEL}}', () => base64('media/entry-tunnel.jpg'))
  .replaceAll('{{WORLD_TUNNEL}}', () => base64('media/world-tunnel.jpg'))
  .replaceAll('{{WORLD_HERO}}', () => base64('media/world-hero.jpg'))
  .replaceAll('{{WORLD_CLUB}}', () => base64('media/world-club.jpg'))
  .replaceAll('{{WORLD_WORLD}}', () => base64('media/world-world.jpg'))
  .replaceAll('{{INTER}}', () => base64('fonts/inter-variable.woff2'))
  .replaceAll('{{BARLOW}}', () => base64('fonts/barlow-condensed-700.woff2'))
  .replaceAll('{{SERIF6}}', () => base64('fonts/source-serif-600.woff2'))
  .replaceAll('{{SERIF7}}', () => base64('fonts/source-serif-700.woff2'))
  .replaceAll('{{COMM400}}', () => base64('fonts/commissioner-latin-400-normal.woff2'))
  .replaceAll('{{COMM500}}', () => base64('fonts/commissioner-latin-500-normal.woff2'))
  .replaceAll('{{COMM600}}', () => base64('fonts/commissioner-latin-600-normal.woff2'))
  .replaceAll('{{COMM700}}', () => base64('fonts/commissioner-latin-700-normal.woff2'))
  .replaceAll('{{CRIM600}}', () => base64('fonts/crimson-pro-latin-600-normal.woff2'))
  .replaceAll('{{CRIM700}}', () => base64('fonts/crimson-pro-latin-700-normal.woff2'))
  .replaceAll('{{SPLINE}}', () => base64('fonts/spline-sans-mono-latin-500-normal.woff2'))
  .replaceAll('{{KALAM}}', () => base64('fonts/kalam-700.woff2'));
const portraits = Object.fromEntries(['forward', 'winger', 'defender', 'midfielder'].map(id => [id, 'data:image/webp;base64,' + base64(`media/home-player-${id}.webp`)]));
const mediaFiles = {
  terrace: 'club-terrace.webp', floodlights: 'club-floodlights.webp', pressroom: 'club-pressroom.webp',
  briefing: 'club-briefing.webp', dressing: 'club-dressing.webp', quayside: 'club-quayside.webp',
  supporters: 'club-supporters.webp', training: 'club-training.webp', silverware: 'club-silverware.webp',
  ground: 'open-ground.jpg', overlook: 'ambition-overlook.jpg', household: 'household.jpg',
  officeDusk: 'office-dusk.jpg', squadDynamics: 'squad-dynamics-dressing-room.webp',
  hero: 'world-hero.jpg', life: 'world-life.jpg', career: 'world-career.jpg', club: 'world-club.jpg',
  world: 'world-world.jpg', job: 'world-job.jpg', pitch: 'world-pitch.jpg', roads: 'world-roads.jpg',
  trophy: 'world-trophy.jpg'
};
const mime = file => file.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
const clubMedia = Object.fromEntries(Object.entries(mediaFiles).map(([id, file]) => [id, `data:${mime(file)};base64,` + base64(`media/${file}`)]));
// The manager face bank: ten studio portraits, cut to one 3:4 bust each.
const faceFiles = readdirSync(join(src,'media','faces')).filter(f => /\.jpg$/.test(f)).sort();
const faceLabels = {
  f1: 'Face 1', f2: 'Face 2', f3: 'Face 3', f4: 'Face 4',
  m1: 'Face 5', m2: 'Face 6', m3: 'Face 7', m4: 'Face 8', m5: 'Face 9', m6: 'Face 10'
};
// frames.json is cut by scripts/crop-faces.cjs: the square each face owns in its own portrait,
// so a thumbnail frames the head the same way on every face.
const faceFrames = (() => { try { return JSON.parse(readFileSync(join(src, 'media', 'faces', 'frames.json'), 'utf8')); } catch { return {}; } })();
const faceBank = faceFiles.map(file => {
  const id = file.replace(/\.jpg$/, '');
  const cut = faceFrames[id] || {};
  return { id, gender: id[0] === 'f' ? 'Female' : 'Male', label: faceLabels[id] || id, frame: cut.frame || [40, 18, 340], head: cut.head || 0.56, src: 'data:image/jpeg;base64,' + base64(`media/faces/${file}`) };
});
const files = ['world-crests.js', 'world-real.js', 'world-atlas.js', 'world-people.js', 'club-books.js', 'data.js', 'mail-envelope.js', 'player-intelligence.js', 'tactical-zones.js', 'tactical-analysis.js', 'home-data.js', 'club-data.js', 'matchday-data.js', 'season-calendar.js', 'season-state.js', 'calendar-progress.js', 'club-state.js', 'pitch.js', 'physics.js', 'runoff.js', 'decisions.js', 'setpieces.js', 'referee.js', 'engine.js', 'render.js', 'preferences.js', 'audio.js', 'broadcast.js', 'highlights.js', 'season-match.js', 'ui.js', 'club-ui.js', 'matchday-ui.js', 'club-season.js', 'club-readiness.js', 'club-matchday-pre.js', 'club-matchday-game.js', 'club-matchday.js', 'club-office.js', 'club-tactics.js', 'club-player.js', 'club-recruitment.js', 'club-inbox.js', 'club-squad.js', 'club-identity.js', 'club-people.js', 'club-finance.js', 'club-desk.js',  'career-files.js', 'club-crest.js', 'world-ladder.js', 'cloud.js', 'meridian.js', 'world-guide.js', 'atlas-map.js', 'season-turnover.js', 'world-version.js', 'world-talent.js', 'world-economy.js', 'world-lore.js', 'fa-season.js', 'technical-area.js', 'consortium.js', 'currency.js', 'economy-data.js', 'work-life.js', 'civilian-jobs.js', 'asset-market.js', 'luma.js', 'characters.js', 'club-estate.js', 'fa-office.js', 'boardroom.js', 'founders-committee.js', 'founding-rules.js', 'founder-studio.js', 'founder-travel.js', 'fa-hearing.js', 'district-life.js', 'office-planner.js', 'district-people.js', 'family-paths.js', 'district-circle.js', 'ambitions.js', 'manager-standing.js', 'household.js', 'career-legacy.js', 'football-memory.js', 'player-contracts.js', 'transfer-market.js', 'transfer-centre.js', 'competition-honours.js', 'club-succession.js', 'media-conference.js', 'football-press.js', 'press-room.js', 'touchline-life.js', 'commercial.js', 'personal-enterprise.js', 'career-guide.js', 'team-dynamics.js', 'match-board.js', 'board-room.js', 'scouting-travel.js', 'squad-registration.js', 'match-story.js', 'office-reports.js', 'terrace-trials.js', 'terrace-world.js', 'supporters-network.js', 'manager-profile.js', 'staff-office.js', 'club-confidence.js', 'pre-season.js', 'career-path.js', 'staff-career.js', 'event-deck.js', 'season-ledger.js', 'club-statement.js', 'manager-character.js', 'manager-life.js', 'manager-faces.js', 'career-entry.js', 'scout-centre.js', 'squad-room.js', 'squad-depth.js', 'contract-queue.js', 'district-session.js', 'cup-circuit.js', 'match-plan.js', 'match-conditions.js', 'league-matchday.js', 'district-view.js', 'world-service.js', 'meridian-feed.js', 'season-book.js', 'competition-room.js', 'mail-retention.js', 'board-meeting.js', 'office-organiser.js', 'inbox-newsroom.js', 'inbox-articles.js', 'calendar-desk.js', 'career-clock.js', 'desk-attention.js', 'table-headings.js', 'entity-links.js', 'meta-marks.js', 'list-states.js', 'global-search.js', 'continue-calendar.js', 'desk-scroll.js', 'club-profile.js', 'career-development.js', 'training-room.js', 'football-dossiers.js', 'screen-head.js', 'managers-office.js', 'squad-office.js', 'club-hub.js', 'world-hub.js', 'life-hub.js', 'career-hub.js', 'relationships-hub.js', 'finance-hub.js', 'assets-hub.js', 'settings-hub.js', 'desk-page-head.js', 'list-pager.js', 'wire-pager.js', 'personal-accounts.js', 'matches-desk.js', 'shell-nav.js', 'manager-desk.js', 'home.js', 'offline.js'];
// Only public Supabase configuration belongs in this standalone artifact.
const url = process.env.TOUCHLINE_SUPABASE_URL ?? 'https://dainetwhnjeucsyezlgf.supabase.co', key = process.env.TOUCHLINE_PUBLISHABLE_KEY ?? 'sb_publishable_l2Fud7Sebm1H8hTqgVs9qg_2iEMLtVy';
if ((url || key) && (!/^https:\/\/[a-z0-9.-]+$/i.test(url) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))) throw Error('Expected HTTPS project origin and sb_publishable_ key');
const engine = require('node:crypto').createHash('sha256').update(files.slice(0,files.indexOf('ui.js')).map(read).join('\n')).digest('hex');
const js = files.map(name => `/* ===== ${name} ===== */\n${read(name)}`).join('\n;\n')
  .replace('/* @WORLD_PLAYERS@ */ null', () => read('world-players.json'))
  .replace('/* @VERIFIED_SQUADS@ */ null', () => read('data/verified-squads.json'))
  .replace('/* @WORLD_VERSION@ */ null', () => read('world-version.json'))
  .replace('/* @TOP_FLIGHT_LINEUPS@ */ null', () => read('data/top-flight-lineups.json'))
  .replace('/* @CLOUD@ */ {}', () => JSON.stringify({url,key,engine}))
  .replace('/* @HOME_PORTRAITS@ */ {}', () => JSON.stringify(portraits))
  .replace('/* @CLUB_MEDIA@ */ {}', () => JSON.stringify(clubMedia))
  .replace('/* @MANAGER_FACES@ */ []', () => JSON.stringify(faceBank));
const html = read('template.html')
  .replaceAll('{{BUILD}}', () => require('node:crypto').createHash('sha256').update(css + js).digest('hex').slice(0, 20))
  .replaceAll('{{CSS}}', () => css)
  .replaceAll('{{HOME_ICONS}}', () => read('home-icons.html'))
  .replaceAll('{{HOME}}', () => read('home.html'))
  .replaceAll('{{MATCH_SHELL}}', () => read('match-shell.html'))
  .replaceAll('{{JS}}', () => js);
writeFileSync(join(__dirname, 'index.html'), html);
const revision=require('node:crypto').createHash('sha256').update(html).digest('hex').slice(0,20);
// The worker name carries the build so a new deploy always installs a fresh shell cache.
writeFileSync(join(__dirname,'offline-worker.js'),read('offline-worker.js').replace(/__BUILD__/g,revision));
console.log(`Built Touchline 26 (${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB)`);
