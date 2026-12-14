-- Mock test questions carry their answers. Keep them out of the public API so a test cannot be
-- read ahead: the server loads them with the service role and strips the answers before they
-- reach the browser, and shows them only on a submitted attempt's result page.
alter table public.questions
  add column is_mock boolean generated always as (coalesce(key like 'mock:%', false)) stored;

drop policy "Published content is public" on public.questions;
create policy "Published practice questions are public" on public.questions
  for select to anon, authenticated
  using ((status = 'published' and not is_mock) or (select public.is_editor()));
