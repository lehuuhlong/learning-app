-- Row level security: who can read and write what. Run with `npm run test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Two learners and one editor. The auth trigger creates their profiles and roles.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"name":"B"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"name":"E"}');
update public.user_roles set role = 'editor' where user_id = '00000000-0000-0000-0000-00000000000e';

-- Content: one published and one draft word, a practice and a mock question.
insert into public.words (slug, headword, reading, jlpt_level, status)
values ('rls-pub', '公開', 'こうかい', 'N5', 'published'),
       ('rls-draft', '下書き', 'したがき', 'N5', 'draft');
insert into public.questions (key, jlpt_level, section, mondai_type, stem, options, answer, status) values
  ('rls:practice', 'N5', 'grammar', 'grammar_form', 'q', '["a","b"]', 0, 'published'),
  ('mock:rls:language:0:0', 'N5', 'grammar', 'grammar_form', 'q', '["a","b"]', 1, 'published');

-- Cards and activity for A and B (written as the service role, as the app does).
insert into public.srs_cards (user_id, word_id)
select u, (select id from public.words where slug = 'rls-pub')
from unnest(array['00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b']::uuid[]) u;
select public.record_activity('00000000-0000-0000-0000-00000000000b', current_date, 'review', 10, 1, 0);

-- ── Anonymous visitors ──────────────────────────────────────────────────────
set local role anon;
select is((select count(*)::int from public.words where slug like 'rls-%'), 1, 'anon sees published words only');
select is((select count(*)::int from public.questions where key = 'rls:practice'), 1, 'anon sees practice questions');
select is((select count(*)::int from public.questions where key like 'mock:rls:%'), 0, 'anon cannot read mock questions (answers)');
select is((select count(*)::int from public.profiles), 0, 'anon sees no profiles');
select is((select count(*)::int from public.srs_cards), 0, 'anon sees no cards');
select throws_ok($$ insert into public.content_reports (item_type, item_key, message) values ('word', 'x', 'y') $$,
  '42501', null, 'anon cannot file reports');

-- ── Learner A ───────────────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*)::int from public.profiles), 1, 'A sees only their profile');
select is((select count(*)::int from public.srs_cards), 1, 'A sees only their cards');
select is((select count(*)::int from public.daily_activity), 0, 'A does not see B''s activity');
select is((select count(*)::int from public.user_roles), 1, 'A sees only their role');
select is((select count(*)::int from public.words where slug = 'rls-draft'), 0, 'A cannot read drafts');
select is((select count(*)::int from public.questions where key like 'mock:rls:%'), 0, 'A cannot read mock questions');

update public.profiles set display_name = 'hacked' where id = '00000000-0000-0000-0000-00000000000b';
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 'A',
  'A can only update their own profile');
update public.user_roles set role = 'admin';
select is((select role::text from public.user_roles), 'user', 'A cannot change their role');
select throws_ok(
  $$ insert into public.srs_cards (user_id, word_id) values ('00000000-0000-0000-0000-00000000000b', (select id from public.words where slug = 'rls-pub')) $$,
  '42501', null, 'A cannot create cards for B');
select throws_ok($$ insert into public.daily_activity (user_id, day, xp) values ('00000000-0000-0000-0000-00000000000a', current_date, 9999) $$,
  '42501', null, 'A cannot write XP directly');
select throws_ok($$ select public.record_activity('00000000-0000-0000-0000-00000000000a', current_date, 'review', 9999, 1, 0) $$,
  '42501', null, 'A cannot call privileged functions');
select throws_ok($$ insert into public.words (slug, headword, reading) values ('x', 'x', 'x') $$,
  '42501', null, 'A cannot write content');
select lives_ok($$ insert into public.content_reports (user_id, item_type, item_key, message) values ('00000000-0000-0000-0000-00000000000a', 'word', 'rls-pub', 'sai nghĩa') $$,
  'A can file a report');
select is((select count(*)::int from public.srs_progress()), 1, 'srs_progress only counts A''s cards');

-- ── Editor ──────────────────────────────────────────────────────────────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select is((select count(*)::int from public.words where slug like 'rls-%'), 2, 'editor sees drafts');
select is((select count(*)::int from public.questions where key like 'mock:rls:%'), 1, 'editor sees mock questions');
select is((select count(*)::int from public.content_reports where item_key = 'rls-pub'), 1, 'editor sees all reports');
select is((select count(*)::int from public.srs_cards), 0, 'editor cannot see learners'' cards');

select * from finish();
rollback;
