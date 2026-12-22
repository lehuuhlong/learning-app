-- Mini-games: best result per game, theme and level, and a daily count for quests.
alter table public.daily_activity
  add column games integer not null default 0,
  add column game_xp integer not null default 0;

create table public.game_records (
  user_id uuid not null references auth.users (id) on delete cascade,
  game text not null check (char_length(game) between 1 and 20),
  theme text not null check (char_length(theme) between 1 and 20),
  jlpt_level public.jlpt_level not null,
  stars smallint not null default 0 check (stars between 0 and 3),
  best_correct smallint not null default 0,
  best_combo smallint not null default 0,
  plays integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, game, theme, jlpt_level)
);
alter table public.game_records enable row level security;
create policy "Users read their own game records" on public.game_records for select to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.game_records from anon, authenticated;
grant select on public.game_records to authenticated;
grant all on public.game_records to service_role;

-- Stores one finished round. A round is graded in the browser, so what it can earn is bounded:
-- 1 XP per correct word, 5 per star not earned before, and at most 100 game XP a day.
create or replace function public.record_game(
  p_user_id uuid,
  p_game text,
  p_theme text,
  p_level public.jlpt_level,
  p_correct integer,
  p_total integer,
  p_combo integer,
  p_seconds integer,
  p_day date
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  n integer := least(greatest(coalesce(p_total, 0), 0), 20);
  c integer := least(greatest(coalesce(p_correct, 0), 0), n);
  combo integer := least(greatest(coalesce(p_combo, 0), 0), c);
  secs integer := least(greatest(coalesce(p_seconds, 0), 0), 1800);
  won integer;
  before integer;
  spent integer;
  gained integer;
begin
  if n < 6 then
    raise exception 'round too short' using errcode = '22023';
  end if;
  if p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then
    raise exception 'invalid day' using errcode = '22023';
  end if;
  won := case when c = n then 3 when c * 10 >= n * 8 then 2 when c * 10 >= n * 6 then 1 else 0 end;

  -- Lock the day first, so parallel rounds of one learner cannot pass the cap or win a star twice.
  insert into public.daily_activity (user_id, day) values (p_user_id, p_day) on conflict (user_id, day) do nothing;
  select game_xp into spent from public.daily_activity where user_id = p_user_id and day = p_day for update;
  select stars into before from public.game_records
   where user_id = p_user_id and game = p_game and theme = p_theme and jlpt_level = p_level;
  before := coalesce(before, 0);

  insert into public.game_records as r (user_id, game, theme, jlpt_level, stars, best_correct, best_combo)
  values (p_user_id, p_game, p_theme, p_level, won, c, combo)
  on conflict (user_id, game, theme, jlpt_level) do update set
    stars = greatest(r.stars, excluded.stars),
    best_correct = greatest(r.best_correct, excluded.best_correct),
    best_combo = greatest(r.best_combo, excluded.best_combo),
    plays = r.plays + 1,
    updated_at = now();

  gained := least(c + 5 * greatest(won - before, 0), greatest(100 - spent, 0));
  update public.daily_activity set
    games = games + 1,
    game_xp = game_xp + gained,
    xp = xp + gained,
    study_seconds = least(study_seconds + secs, 24 * 3600)
  where user_id = p_user_id and day = p_day;

  return jsonb_build_object('xp', gained, 'stars', won, 'best_stars', greatest(won, before), 'capped', spent + gained >= 100);
end;
$$;
revoke execute on function public.record_game(uuid, text, text, public.jlpt_level, integer, integer, integer, integer, date) from public, anon, authenticated;
grant execute on function public.record_game(uuid, text, text, public.jlpt_level, integer, integer, integer, integer, date) to service_role;

-- badge_stats, now with game totals.
create or replace function public.badge_stats(p_user_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'reviews', (select coalesce(sum(reviews + new_cards), 0) from public.daily_activity where user_id = p_user_id),
    'xp', (select coalesce(sum(xp), 0) from public.daily_activity where user_id = p_user_id),
    -- Longest run of consecutive days with XP: days minus their rank are equal within a run.
    'longest_streak', (
      select coalesce(max(n), 0) from (
        select count(*) as n
          from (select day - (row_number() over (order by day))::integer as run
                  from public.daily_activity where user_id = p_user_id and xp > 0) d
         group by run
      ) runs
    ),
    'words', (select count(*) from public.srs_cards where user_id = p_user_id and word_id is not null and state <> 0),
    'kanji', (select count(*) from public.srs_cards where user_id = p_user_id and kanji is not null and state <> 0),
    'mature', (select count(*) from public.srs_cards where user_id = p_user_id and state = 2 and stability >= 21),
    'grammar', (select count(*) from public.lesson_progress
                 where user_id = p_user_id and grammar_id is not null and completed_at is not null),
    'reading', (select count(*) from public.lesson_progress lp join public.passages p on p.id = lp.passage_id
                 where lp.user_id = p_user_id and lp.completed_at is not null and p.kind = 'reading'),
    'listening', (select count(*) from public.lesson_progress lp join public.passages p on p.id = lp.passage_id
                   where lp.user_id = p_user_id and lp.completed_at is not null and p.kind = 'listening'),
    'mock_tests', (select count(*) from public.mock_test_attempts where user_id = p_user_id and status = 'submitted'),
    'mock_passed', (select count(*) from public.mock_test_attempts
                     where user_id = p_user_id and status = 'submitted' and (result ->> 'passed')::boolean),
    'games', (select coalesce(sum(games), 0) from public.daily_activity where user_id = p_user_id),
    'stars', (select coalesce(sum(stars), 0) from public.game_records where user_id = p_user_id)
  );
$$;

revoke execute on function public.badge_stats(uuid) from public, anon;
grant execute on function public.badge_stats(uuid) to authenticated, service_role;
