-- Mock tests: scoring by the server, and who can touch an attempt. Run with `npm run test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'ma@test.local', '{"name":"A"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'mb@test.local', '{"name":"B"}');

-- A tiny test: 4 language questions (scaled to 120, minimum 38) and 2 listening (60, minimum 19).
insert into public.mock_tests (slug, jlpt_level, title, sections, scoring, status) values (
  'mt-test', 'N5', 'T',
  '[{"key":"lang","title":"L","minutes":20,"scoring_section":"language_reading","groups":[]},
    {"key":"listen","title":"C","minutes":30,"scoring_section":"listening","groups":[]}]',
  '{"sections":{"language_reading":120,"listening":60},"pass_total":80,"pass_section":19,"pass_section_by":{"language_reading":38}}',
  'published');
insert into public.questions (key, jlpt_level, section, mondai_type, stem, options, answer, status)
select 'mock:mt-test:' || n, 'N5', case when n <= 4 then 'grammar' else 'listening' end::public.question_section,
       'grammar_form', 'q', '["a","b","c"]', 1, 'published'
from generate_series(1, 6) n;
insert into public.mock_test_items (mock_test_id, section_key, position, question_id)
select t.id, case when q.key <= 'mock:mt-test:4' then 'lang' else 'listen' end, row_number() over (order by q.key), q.id
from public.mock_tests t, public.questions q where t.slug = 'mt-test' and q.key like 'mock:mt-test:%';

create temp table ids as
select (select id from public.mock_tests where slug = 'mt-test') as test_id,
       (select array_agg(id order by key) from public.questions where key like 'mock:mt-test:%') as q;
grant select on ids to authenticated;

-- ── Learner A works through an attempt ─────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select lives_ok($$ insert into public.mock_test_attempts (id, user_id, mock_test_id, current_section)
  values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', (select test_id from ids), 'lang') $$,
  'A starts an attempt');
select throws_ok($$ insert into public.mock_test_attempts (user_id, mock_test_id, status)
  values ('00000000-0000-0000-0000-0000000000a1', (select test_id from ids), 'submitted') $$,
  '42501', null, 'A cannot create a submitted attempt');
select throws_ok($$ insert into public.mock_test_attempts (user_id, mock_test_id)
  values ('00000000-0000-0000-0000-0000000000b1', (select test_id from ids)) $$,
  '42501', null, 'A cannot start an attempt for B');

-- 3 of 4 language answers right, 1 of 2 listening right.
update public.mock_test_attempts
   set answers = jsonb_build_object((select q[1] from ids)::text, 1, (select q[2] from ids)::text, 1,
                                    (select q[3] from ids)::text, 1, (select q[4] from ids)::text, 0,
                                    (select q[5] from ids)::text, 1, (select q[6] from ids)::text, 2)
 where id = '10000000-0000-0000-0000-000000000001';
select is((select jsonb_typeof(answers) from public.mock_test_attempts), 'object', 'A saves answers while in progress');

select throws_ok($$ update public.mock_test_attempts set result = '{"total":180,"passed":true}' $$,
  '42501', null, 'A cannot write a result');
select throws_ok($$ select public.submit_mock_test('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', current_date) $$,
  '42501', null, 'A cannot call the scoring function');

-- ── The server scores it ───────────────────────────────────────────────────
reset role;
select is(
  public.submit_mock_test('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', current_date)
    -> 'sections' -> 'language_reading' ->> 'score',
  '90', 'language: 3/4 scaled to 120');
select is((select result -> 'sections' -> 'listening' ->> 'score' from public.mock_test_attempts where id = '10000000-0000-0000-0000-000000000001'), '30', 'listening: 1/2 scaled to 60');
select is((select (result ->> 'total')::int from public.mock_test_attempts where id = '10000000-0000-0000-0000-000000000001'), 120, 'total is the sum of sections');
select is((select (result ->> 'passed')::boolean from public.mock_test_attempts where id = '10000000-0000-0000-0000-000000000001'), true, '120 >= 80 and every section above its minimum passes');
select is((select xp from public.daily_activity where user_id = '00000000-0000-0000-0000-0000000000a1'), 100, 'a submitted test earns XP');
select is(
  public.submit_mock_test('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', current_date) ->> 'total',
  '120', 'submitting again returns the same result');
select is((select xp from public.daily_activity where user_id = '00000000-0000-0000-0000-0000000000a1'), 100, 'and earns no more XP');

-- ── After submission ───────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is((select count(*)::int from public.mock_test_attempts), 0, 'B cannot see A''s attempt');

select * from finish();
rollback;
