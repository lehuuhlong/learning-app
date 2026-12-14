-- Totals that badges are earned from, in one round trip. The thresholds live in the app
-- (src/lib/badges.ts); this only counts. Runs as the caller: a learner reading someone else's
-- id gets zeros through RLS, and the server awards with the service role.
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
                     where user_id = p_user_id and status = 'submitted' and (result ->> 'passed')::boolean)
  );
$$;

revoke execute on function public.badge_stats(uuid) from public, anon;
grant execute on function public.badge_stats(uuid) to authenticated, service_role;
