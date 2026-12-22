-- Games: record_game grades stars, keeps the best result, caps XP, and only the server calls it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@test.local', '{"name":"C1"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@test.local', '{"name":"C2"}');

create function pg_temp.play(p_correct int, p_total int, p_theme text default 'food', p_day date default (now() at time zone 'utc')::date)
returns jsonb language sql as $$
  select public.record_game('00000000-0000-0000-0000-0000000000c1', 'taiko', p_theme, 'N5', p_correct, p_total, p_correct, 60, p_day);
$$;

select is(pg_temp.play(5, 10), '{"xp": 5, "stars": 0, "best_stars": 0, "capped": false}'::jsonb, 'below 60% wins no star, 1 XP a word');
select is(pg_temp.play(8, 10), '{"xp": 18, "stars": 2, "best_stars": 2, "capped": false}'::jsonb, '80% wins two stars, 5 XP each');
select is(pg_temp.play(6, 10), '{"xp": 6, "stars": 1, "best_stars": 2, "capped": false}'::jsonb, 'a worse round pays for words only and keeps the best');
select is(pg_temp.play(10, 10), '{"xp": 15, "stars": 3, "best_stars": 3, "capped": false}'::jsonb, 'only the new star is paid');
select is((select row(stars, best_correct, plays)::text from public.game_records where user_id = '00000000-0000-0000-0000-0000000000c1'), '(3,10,4)', 'one row keeps the best result and the plays');
select is((select row(games, game_xp, xp, study_seconds)::text from public.daily_activity where user_id = '00000000-0000-0000-0000-0000000000c1'), '(4,44,44,240)', 'the day counts games, XP and time');

select pg_temp.play(10, 10, 'home');
select pg_temp.play(10, 10, 'city');
select is(pg_temp.play(10, 10, 'time') ->> 'xp', '6', 'XP stops at 100 a day');
select is(pg_temp.play(10, 10, 'body'), '{"xp": 0, "stars": 3, "best_stars": 3, "capped": true}'::jsonb, 'after the cap stars still count');
select is((select xp from public.daily_activity where user_id = '00000000-0000-0000-0000-0000000000c1'), 100, 'the day holds exactly the cap');
select is(pg_temp.play(99, 10, 'work') ->> 'stars', '3', 'more right than asked is bounded');

select throws_ok($$ select pg_temp.play(3, 3) $$, '22023', 'round too short', 'a round has at least six words');
select throws_ok($$ select pg_temp.play(8, 10, 'food', '2020-01-01') $$, '22023', 'invalid day', 'only around today');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is((select count(*)::int from public.game_records), 0, 'learners do not see each other''s records');
select throws_ok($$ insert into public.game_records (user_id, game, theme, jlpt_level, stars) values ('00000000-0000-0000-0000-0000000000c2', 'taiko', 'food', 'N5', 3) $$,
  '42501', null, 'learners cannot write records');
select throws_ok($$ select public.record_game('00000000-0000-0000-0000-0000000000c2', 'taiko', 'food', 'N5', 10, 10, 10, 60, current_date) $$,
  '42501', null, 'learners cannot call record_game');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is((select count(*)::int from public.game_records), 6, 'a learner reads their own');

select * from finish();
rollback;
