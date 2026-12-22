-- Badges: badge_stats counts a learner's totals, finds the longest streak, and never reveals
-- another learner's; badges are stored by the server only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', 'b1@test.local', '{"name":"B1"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'b2@test.local', '{"name":"B2"}');

-- Runs of 3 and 2 days, plus a day with no XP that breaks nothing and counts nothing.
insert into public.daily_activity (user_id, day, reviews, new_cards, xp) values
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-01', 10, 2, 30),
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-02', 5, 0, 12),
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-03', 1, 0, 2),
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-05', 0, 0, 0),
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-10', 2, 0, 4),
  ('00000000-0000-0000-0000-0000000000b1', '2026-03-11', 2, 0, 4);

insert into public.words (slug, headword, reading, jlpt_level, status)
values ('bdg-1', '一', 'いち', 'N5', 'published'), ('bdg-2', '二', 'に', 'N5', 'published');
insert into public.srs_cards (user_id, word_id, state, stability)
select '00000000-0000-0000-0000-0000000000b1', id, case slug when 'bdg-1' then 2 else 0 end,
       case slug when 'bdg-1' then 30 else 0 end
  from public.words where slug in ('bdg-1', 'bdg-2');

update public.daily_activity set games = 4 where user_id = '00000000-0000-0000-0000-0000000000b1' and day = '2026-03-01';
insert into public.game_records (user_id, game, theme, jlpt_level, stars) values
  ('00000000-0000-0000-0000-0000000000b1', 'taiko', 'food', 'N5', 3),
  ('00000000-0000-0000-0000-0000000000b1', 'cards', 'food', 'N5', 2);

reset role;
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'games')::int, 4, 'counts games played');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'stars')::int, 5, 'adds up stars');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'reviews')::int, 22, 'counts reviews and new cards');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'longest_streak')::int, 3, 'finds the longest run of days');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'words')::int, 1, 'counts only studied words');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'mature')::int, 1, 'counts mature cards');
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b2') ->> 'longest_streak')::int, 0, 'no activity means no streak');

-- A learner reads their own totals, and zeros for anyone else.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select is((public.badge_stats('00000000-0000-0000-0000-0000000000b1') ->> 'reviews')::int, 0, 'cannot read another learner''s totals');
select throws_ok($$ insert into public.user_badges (user_id, badge) values ('00000000-0000-0000-0000-0000000000b2', 'streak-100') $$,
  '42501', null, 'learners cannot grant themselves badges');

set local role anon;
select throws_ok($$ select public.badge_stats('00000000-0000-0000-0000-0000000000b1') $$, '42501', null, 'anon cannot call badge_stats');

reset role;
insert into public.user_badges (user_id, badge) values ('00000000-0000-0000-0000-0000000000b1', 'first-step');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select is((select count(*)::int from public.user_badges), 0, 'learners see only their own badges');

select * from finish();
