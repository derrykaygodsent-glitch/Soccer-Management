-- The world database, in the repository at last.
--
-- Three objects already live in the hosted project but were created there directly, so a
-- fresh checkout could not rebuild the world: the public ladder every cloud save writes to,
-- the heartbeat the keep-alive jobs write, and the revision history kept beside each slot.
-- Everything below is idempotent. Running it against the hosted project changes nothing;
-- running it against an empty one produces the same tables, policies and save function.

-- ---------- the public ladder ----------
-- One row per career, keyed by the career's own id, so a manager who saves twice moves
-- rather than appears twice. It holds nothing private: a name, a club, a day and a board.
create table if not exists public.touchline_leaderboard (
  career_id text primary key,
  owner_id uuid not null,
  manager text not null,
  club text,
  nation text,
  day integer,
  season integer,
  matches integer,
  board_trust integer,
  seasons integer,
  updated_at timestamp with time zone not null default now()
);
create index if not exists touchline_leaderboard_updated_idx on public.touchline_leaderboard(updated_at desc);

alter table public.touchline_leaderboard enable row level security;
-- The board is public on purpose: any device can read it, signed in or not.
drop policy if exists leaderboard_read on public.touchline_leaderboard;
create policy leaderboard_read on public.touchline_leaderboard for select to anon, authenticated using (true);
-- Writing is the save function's job; these two exist so a signed-in owner can repair a row.
drop policy if exists leaderboard_write on public.touchline_leaderboard;
create policy leaderboard_write on public.touchline_leaderboard for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists leaderboard_update on public.touchline_leaderboard;
create policy leaderboard_update on public.touchline_leaderboard for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Supabase grants the roles table privileges by default; stating them keeps an empty
-- project behaving exactly like the hosted one, where RLS is the actual gate.
grant select on public.touchline_leaderboard to anon, authenticated;
grant insert, update on public.touchline_leaderboard to authenticated;

-- ---------- the heartbeat ----------
-- One row a day from the Vercel cron and one from GitHub Actions. It exists so a free
-- project always has real activity; it carries no career data and nothing reads it in game.
create table if not exists public.touchline_heartbeat (
  id bigint generated always as identity primary key,
  at timestamp with time zone not null default now(),
  source text not null default 'cron',
  note text
);
create index if not exists touchline_heartbeat_at_idx on public.touchline_heartbeat(at desc);

alter table public.touchline_heartbeat enable row level security;
drop policy if exists heartbeat_read on public.touchline_heartbeat;
create policy heartbeat_read on public.touchline_heartbeat for select to anon, authenticated using (true);
-- The allow-list is what keeps this from becoming a public write table.
drop policy if exists heartbeat_write on public.touchline_heartbeat;
create policy heartbeat_write on public.touchline_heartbeat for insert to anon, authenticated
  with check (source = any (array['cron'::text, 'app'::text, 'manual'::text]));

grant select, insert on public.touchline_heartbeat to anon, authenticated;

/* The prune the daily cron runs. A plain `delete` from the browser key matches no rows,
   because there is no delete policy and there should not be one: a visitor must not be able
   to empty the table. This function is the single bounded exception. */
create or replace function public.touchline_prune_heartbeats(keep_days integer default 7)
returns integer
language plpgsql security definer set search_path = '' as $$
declare gone integer;
begin
  if keep_days is null or keep_days < 1 or keep_days > 90 then keep_days := 7; end if;
  delete from public.touchline_heartbeat where at < now() - make_interval(days => keep_days);
  get diagnostics gone = row_count;
  return gone;
end $$;
revoke all on function public.touchline_prune_heartbeats(integer) from public, anon, authenticated;
grant execute on function public.touchline_prune_heartbeats(integer) to anon, authenticated;

-- ---------- the save history ----------
-- The last three revisions of every slot, written by the save function and readable only by
-- the owner. A deleted slot takes its history with it.
create table if not exists public.touchline_career_history (
  slot_id uuid not null references public.touchline_careers(id) on delete cascade,
  revision integer not null,
  owner_id uuid not null,
  saved_at timestamp with time zone not null default now(),
  payload jsonb not null,
  primary key (slot_id, revision)
);

alter table public.touchline_career_history enable row level security;
grant select on public.touchline_career_history to authenticated;
drop policy if exists history_read on public.touchline_career_history;
create policy history_read on public.touchline_career_history for select to authenticated
  using (owner_id = (select auth.uid()));

-- ---------- saving writes the world as well as the slot ----------
-- One call updates the slot, files the revision, drops history older than three saves and
-- moves this career's row on the ladder. The ladder block is wrapped so that a malformed
-- score map can never cost a manager their save.
create or replace function public.touchline_save(slot uuid, expected integer, label text, snapshot jsonb)
returns table(slot_id uuid, saved_revision integer)
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  saved public.touchline_careers;
  cid text := snapshot #>> '{career,id}';
  score_map jsonb := case when jsonb_typeof(snapshot #> '{career,leagueScores}') = 'object' then snapshot #> '{career,leagueScores}' else '{}'::jsonb end;
  season_book jsonb := case when jsonb_typeof(snapshot #> '{career,seasonBook}') = 'array' then snapshot #> '{career,seasonBook}' else '[]'::jsonb end;
  played integer := 0;
begin
  if caller is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtext(caller::text));
  if slot is null and expected = 0 then
    if (select count(*) from public.touchline_careers where owner_id = caller) >= 10 then
      raise exception using errcode = '54000', message = 'Cloud save limit reached (10 slots). Delete a save before uploading another.';
    end if;
    insert into public.touchline_careers(owner_id, name, payload) values (caller, label, snapshot)
      returning * into saved;
  else
    update public.touchline_careers set payload = snapshot, revision = revision + 1, updated_at = now()
      where id = slot and owner_id = caller and revision = expected
      returning * into saved;
    if not found then return; end if;
  end if;

  insert into public.touchline_career_history(slot_id, revision, owner_id, payload)
    values (saved.id, saved.revision, caller, snapshot)
    on conflict on constraint touchline_career_history_pkey do nothing;
  delete from public.touchline_career_history h
    where h.slot_id = saved.id and h.revision <= saved.revision - 3;

  if cid is not null and length(cid) between 1 and 160 then
    begin
      select count(*) into played from jsonb_object_keys(score_map);
      insert into public.touchline_leaderboard
        (career_id, owner_id, manager, club, nation, day, season, matches, board_trust, seasons, updated_at)
      values (
        cid,
        caller,
        left(coalesce(nullif(snapshot #>> '{career,profile,name}', ''), 'Manager'), 64),
        left(snapshot #>> '{career,club,name}', 64),
        left(snapshot #>> '{career,profile,nation}', 48),
        nullif(snapshot #>> '{career,day}', '')::int,
        nullif((snapshot #> '{career,seasonYears}') ->> -1, '')::int,
        played,
        nullif(snapshot #>> '{career,media,boardTrust}', '')::int,
        jsonb_array_length(season_book),
        now())
      on conflict on constraint touchline_leaderboard_pkey do update set
        owner_id = excluded.owner_id, manager = excluded.manager, club = excluded.club,
        nation = excluded.nation, day = excluded.day, season = excluded.season,
        matches = excluded.matches, board_trust = excluded.board_trust,
        seasons = excluded.seasons, updated_at = now();
    exception when others then
      null;
    end;
  end if;

  return query select saved.id, saved.revision;
end $$;
revoke all on function public.touchline_save(uuid, integer, text, jsonb) from public, anon, authenticated;
grant execute on function public.touchline_save(uuid, integer, text, jsonb) to authenticated;
