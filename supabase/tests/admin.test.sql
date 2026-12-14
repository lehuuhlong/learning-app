-- Admin CMS: the dashboard views keep RLS, and only editors write content and handle reports.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local', '{"name":"A"}'),
  ('00000000-0000-0000-0000-0000000000e1', 'e1@test.local', '{"name":"E"}'),
  ('00000000-0000-0000-0000-0000000000d1', 'd1@test.local', '{"name":"D"}');
update public.user_roles set role = 'editor' where user_id = '00000000-0000-0000-0000-0000000000e1';
update public.user_roles set role = 'admin' where user_id = '00000000-0000-0000-0000-0000000000d1';

insert into public.words (slug, headword, reading, jlpt_level, status)
values ('adm-draft', '下書き', 'したがき', 'N5', 'draft');
insert into public.ai_usage (user_id, day, requests, cost_usd) values
  ('00000000-0000-0000-0000-0000000000a1', '2026-01-01', 3, 0.01),
  ('00000000-0000-0000-0000-0000000000e1', '2026-01-01', 5, 0.02);
insert into public.content_reports (id, user_id, item_type, item_key, message)
overriding system value
values (990001, '00000000-0000-0000-0000-0000000000a1', 'word', 'adm-draft', 'Sai nghĩa');

-- Anonymous visitors cannot read the views at all.
set local role anon;
select throws_ok($$ select * from public.admin_content_counts $$, '42501', null, 'anon cannot read content counts');
select throws_ok($$ select * from public.admin_ai_usage_daily $$, '42501', null, 'anon cannot read AI usage');

-- A learner reads the views through RLS: published counts and their own usage only.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.admin_content_counts where status <> 'published'), 0,
  'learner counts only published content');
select is((select sum(requests)::int from public.admin_ai_usage_daily where day = '2026-01-01'), 3,
  'learner sees only their own AI usage');
update public.content_reports set status = 'resolved' where id = 990001;
select is((select status from public.content_reports where id = 990001), 'open', 'learner cannot resolve reports');

-- The editor counts drafts, edits content and resolves reports, but does not see others' AI usage.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select ok((select total from public.admin_content_counts where content_type = 'words' and status = 'draft') >= 1,
  'editor counts drafts');
select is((select sum(requests)::int from public.admin_ai_usage_daily where day = '2026-01-01'), 5,
  'editor sees only their own AI usage');
update public.words set meaning_vi = 'bản nháp', ai_meta = jsonb_build_object('edited', jsonb_build_object('by', 'e1'))
where slug = 'adm-draft';
select is((select meaning_vi from public.words where slug = 'adm-draft'), 'bản nháp', 'editor edits content');
update public.content_reports set status = 'resolved', resolved_by = '00000000-0000-0000-0000-0000000000e1', resolved_at = now()
where id = 990001;
select is((select status from public.content_reports where id = 990001), 'resolved', 'editor resolves reports');

-- The admin sees everyone's AI usage.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}';
select is((select sum(requests)::int from public.admin_ai_usage_daily where day = '2026-01-01'), 8, 'admin sees all AI usage');
select is((select users from public.admin_ai_usage_daily where day = '2026-01-01'), 2, 'admin sees the user count');

-- The resolution is attributed to the editor.
reset role;
select is((select resolved_by::text from public.content_reports where id = 990001), '00000000-0000-0000-0000-0000000000e1',
  'report records who resolved it');

select * from finish();
rollback;
