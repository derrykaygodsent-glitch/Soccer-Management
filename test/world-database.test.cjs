'use strict';
/* The world database: the ladder a save writes, the history kept beside a slot, and the
   heartbeat the keep-alive jobs write. These tables were created in the hosted project
   ahead of the repository, so this test is what says the migration file really rebuilds
   them. PGlite runs the release SQL as written; only GoTrue identity is stubbed. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');

const ALICE = '00000000-0000-4000-8000-0000000000a1';
const BOB = '00000000-0000-4000-8000-0000000000b1';

/* The career shape the save function reads: an id, a manager, a club, a day, a board and
   the two maps it counts. Everything else in a real save is carried but not inspected. */
const career = (patch = {}) => ({
  format: 2, engine: 'test',
  career: {
    id: 'career-ari', profile: { name: 'Ari Mensah', nation: 'Ghana' }, club: { name: 'Bibiani Gold Stars' },
    day: 40, seasonYears: [2026, 2027], leagueScores: { 'gh-pl': [2, 1] }, seasonBook: [{ year: 2026 }, { year: 2027 }],
    media: { boardTrust: 61 }, ...patch
  }
});

async function world(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key); insert into auth.users values ('${ALICE}'),('${BOB}');
    create function auth.uid() returns uuid language sql stable as $$ select current_setting('app.uid',true)::uuid $$;
    grant usage on schema auth to authenticated;`);
  for (const file of ['202611190001_careers.sql', '202611190003_cloud_slot_limits_and_delete.sql', '202611250002_world_database.sql']) {
    await db.exec(fs.readFileSync('supabase/migrations/' + file, 'utf8'));
  }
  const save = (slot, expected, snapshot, label = 'Career') => db.query('select * from public.touchline_save($1,$2,$3,$4)', [slot, expected, label, JSON.stringify(snapshot)]);
  return { db, save, as: async (who, role = 'authenticated') => db.exec(`reset role; set role ${role}; set app.uid='${who}'`) };
}

test('the world tables exist, carry row level security, and keep the policies the game relies on', async (t) => {
  const { db } = await world(t);
  const tables = (await db.query(`select tablename from pg_tables where schemaname='public' and tablename like 'touchline%' order by 1`)).rows.map(r => r.tablename);
  assert.deepEqual(tables, ['touchline_career_history', 'touchline_careers', 'touchline_heartbeat', 'touchline_leaderboard']);

  const rls = (await db.query(`select relname, relrowsecurity from pg_class where relname in ('touchline_leaderboard','touchline_heartbeat','touchline_career_history') order by 1`)).rows;
  assert.equal(rls.length, 3);
  for (const row of rls) assert.equal(row.relrowsecurity, true, `${row.relname} is protected by RLS`);

  const policies = (await db.query(`select tablename, policyname, cmd from pg_policies where schemaname='public' and tablename like 'touchline%' order by 1,2`)).rows;
  assert.deepEqual(policies.map(p => `${p.tablename}:${p.policyname}:${p.cmd}`), [
    'touchline_career_history:history_read:SELECT',
    'touchline_careers:own_slots:SELECT',
    'touchline_heartbeat:heartbeat_read:SELECT',
    'touchline_heartbeat:heartbeat_write:INSERT',
    'touchline_leaderboard:leaderboard_read:SELECT',
    'touchline_leaderboard:leaderboard_update:UPDATE',
    'touchline_leaderboard:leaderboard_write:INSERT'
  ]);

  /* the migration is safe to run twice, which is how it can ship to a world already built */
  await db.exec(fs.readFileSync('supabase/migrations/202611250002_world_database.sql', 'utf8'));
  const again = (await db.query(`select count(*)::int as n from pg_policies where schemaname='public' and tablename like 'touchline%'`)).rows[0].n;
  assert.equal(again, 7, 're-running the migration does not duplicate a policy');
});

test('a save moves its career onto the public ladder, and a second save moves it rather than adding one', async (t) => {
  const { db, save, as } = await world(t);
  await as(ALICE);
  const slot = (await save(null, 0, career())).rows[0].slot_id;

  const first = (await db.query(`select career_id, owner_id, manager, club, nation, day, season, matches, board_trust, seasons from public.touchline_leaderboard`)).rows;
  assert.equal(first.length, 1);
  assert.deepEqual(first[0], {
    career_id: 'career-ari', owner_id: ALICE, manager: 'Ari Mensah', club: 'Bibiani Gold Stars', nation: 'Ghana',
    day: 40, season: 2027, matches: 1, board_trust: 61, seasons: 2
  });

  await save(slot, 1, career({ day: 55, media: { boardTrust: 48 }, leagueScores: { 'gh-pl': [2, 2, 1], 'gh-fa-cup': [1, 0] } }));
  const second = (await db.query(`select career_id, day, matches, board_trust from public.touchline_leaderboard`)).rows;
  assert.equal(second.length, 1, 'one career is one row on the board');
  assert.deepEqual(second[0], { career_id: 'career-ari', day: 55, matches: 2, board_trust: 48 });
});

test('the ladder the game reads is public, ordered by day, and writable only by its owner', async (t) => {
  const { db, save, as } = await world(t);
  await as(ALICE);
  const early = (await save(null, 0, career({ id: 'career-early', day: 10 }))).rows[0].slot_id;
  await save(null, 0, career({ id: 'career-late', day: 90, profile: { name: 'Kofi Boateng', nation: 'Ghana' } }));
  assert.ok(early);

  await as(ALICE, 'anon');
  const board = (await db.query(`select manager, club, day, season, matches, board_trust from public.touchline_leaderboard order by day desc limit 12`)).rows;
  assert.deepEqual(board.map(r => r.manager), ['Kofi Boateng', 'Ari Mensah'], 'a signed-out device reads the board, latest day first');
  assert.deepEqual(Object.keys(board[0]).sort(), ['board_trust', 'club', 'day', 'manager', 'matches', 'season']);

  await assert.rejects(db.exec(`insert into public.touchline_leaderboard(career_id, owner_id, manager) values ('forged','${BOB}','Mallory')`), /row-level security|permission denied/,
    'a signed-out visitor cannot put a row on the board');
  await assert.rejects(db.exec(`delete from public.touchline_leaderboard`), /permission denied/);

  await as(BOB);
  await assert.rejects(db.exec(`insert into public.touchline_leaderboard(career_id, owner_id, manager) values ('forged','${ALICE}','Mallory')`), /row-level security/,
    'the board cannot be written in another account’s name');
  await db.exec(`update public.touchline_leaderboard set manager='Mallory'`);
  const named = (await db.query(`select manager from public.touchline_leaderboard where career_id='career-late'`)).rows[0];
  assert.equal(named.manager, 'Kofi Boateng', 'another account cannot rename a manager on the board');
});

test('history keeps the last three revisions, belongs to its owner, and leaves with the slot', async (t) => {
  const { db, save, as } = await world(t);
  await as(ALICE);
  const slot = (await save(null, 0, career())).rows[0].slot_id;
  for (let revision = 1; revision <= 4; revision += 1) await save(slot, revision, career({ day: 40 + revision }));

  const kept = (await db.query(`select revision from public.touchline_career_history where slot_id=$1 order by revision`, [slot])).rows.map(r => r.revision);
  assert.deepEqual(kept, [3, 4, 5], 'the last three saves are kept and older ones pruned');

  await as(BOB);
  assert.deepEqual((await db.query(`select * from public.touchline_career_history`)).rows, [], 'history is the owner’s alone');

  await as(ALICE);
  await db.query(`select * from public.touchline_delete($1,$2)`, [slot, 5]);
  assert.equal((await db.query(`select count(*)::int as n from public.touchline_career_history`)).rows[0].n, 0, 'a deleted slot takes its history with it');
  assert.equal((await db.query(`select count(*)::int as n from public.touchline_leaderboard`)).rows[0].n, 1,
    'the board keeps the career’s last position: it is a record of who played, not of who is subscribed');
});

test('a save without a career id still saves; it simply does not reach the board', async (t) => {
  const { db, save, as } = await world(t);
  await as(ALICE);
  const plain = { format: 1, engine: 'test', season: { day: 1 }, club: {} };
  const { slot_id } = (await save(null, 0, plain)).rows[0];
  assert.ok(slot_id);
  assert.equal((await db.query(`select count(*)::int as n from public.touchline_leaderboard`)).rows[0].n, 0);
  assert.equal((await db.query(`select count(*)::int as n from public.touchline_career_history`)).rows[0].n, 1, 'history is filed even when there is no ladder row');
});

test('the heartbeat takes one row a day from the jobs and refuses anything else', async (t) => {
  const { db, as } = await world(t);
  await as(ALICE, 'anon');
  const beat = (await db.query(`insert into public.touchline_heartbeat(source, note) values ('cron','vercel cron 2026-11-25') returning id, at, source, note`)).rows[0];
  assert.ok(Number(beat.id) > 0, 'the id is generated by the table');
  assert.equal(beat.source, 'cron');
  assert.ok(beat.at instanceof Date || typeof beat.at === 'string');

  assert.equal((await db.query(`insert into public.touchline_heartbeat(note) values ('app beat') returning source`)).rows[0].source, 'cron', 'the source defaults to cron');
  assert.equal((await db.query(`insert into public.touchline_heartbeat(source) values ('app') returning source`)).rows[0].source, 'app');
  assert.equal((await db.query(`insert into public.touchline_heartbeat(source) values ('manual') returning source`)).rows[0].source, 'manual');
  await assert.rejects(db.query(`insert into public.touchline_heartbeat(source) values ('spam')`), /row-level security/, 'only the three known sources are accepted');
  await assert.rejects(db.exec(`delete from public.touchline_heartbeat`), /permission denied/, 'a visitor cannot prune the beats');

  /* the endpoint's own prune, as the cron runs it with elevated rights */
  await db.exec('reset role');
  await db.query(`insert into public.touchline_heartbeat(at) values (now() - interval '30 days')`);
  await db.query(`delete from public.touchline_heartbeat where at < now() - interval '7 days'`);
  const left = (await db.query(`select count(*)::int as n from public.touchline_heartbeat`)).rows[0].n;
  assert.equal(left, 4, 'beats older than a week are pruned and the rest are kept');
  assert.equal((await db.query(`select count(*)::int as n from public.touchline_heartbeat where at > now() - interval '1 day'`)).rows[0].n, 4);
});
