-- Per-user SRS progress, grouped in the database so the profile page does not page through cards.
-- Buckets: new (never reviewed), learning (learning or relearning), young (review, stability < 21
-- days) and mature (review, stability >= 21 days).
create or replace function public.srs_progress()
returns table (item_type text, jlpt_level public.jlpt_level, bucket text, cards bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    case when c.word_id is not null then 'word' when c.kanji is not null then 'kanji' else 'grammar' end,
    coalesce(w.jlpt_level, k.jlpt_level, g.jlpt_level),
    case
      when c.state = 0 then 'new'
      when c.state in (1, 3) then 'learning'
      when c.stability >= 21 then 'mature'
      else 'young'
    end,
    count(*)
  from public.srs_cards c
  left join public.words w on w.id = c.word_id
  left join public.kanji k on k.character = c.kanji
  left join public.grammar_points g on g.id = c.grammar_id
  where c.user_id = (select auth.uid())
  group by 1, 2, 3;
$$;

revoke execute on function public.srs_progress() from public, anon;
grant execute on function public.srs_progress() to authenticated;
