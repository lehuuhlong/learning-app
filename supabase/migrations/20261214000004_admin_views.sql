-- Read-only summaries for the admin dashboard. security_invoker makes the underlying RLS apply:
-- editors count every row, anyone else would only count published content and their own usage.

create view public.admin_content_counts
with (security_invoker = true) as
  select 'words'::text as content_type, status, count(*)::integer as total from public.words group by status
  union all
  select 'kanji', status, count(*)::integer from public.kanji group by status
  union all
  select 'grammar', status, count(*)::integer from public.grammar_points group by status
  union all
  select 'passages', status, count(*)::integer from public.passages group by status
  union all
  select 'questions', status, count(*)::integer from public.questions group by status
  union all
  select 'mock-tests', status, count(*)::integer from public.mock_tests group by status;

create view public.admin_ai_usage_daily
with (security_invoker = true) as
  select
    day,
    count(distinct user_id)::integer as users,
    sum(requests)::integer as requests,
    sum(input_tokens)::bigint as input_tokens,
    sum(output_tokens)::bigint as output_tokens,
    sum(cost_usd)::numeric(12, 6) as cost_usd
  from public.ai_usage
  group by day;

revoke all on public.admin_content_counts, public.admin_ai_usage_daily from anon, public;
grant select on public.admin_content_counts, public.admin_ai_usage_daily to authenticated;
grant select on public.admin_content_counts, public.admin_ai_usage_daily to service_role;
