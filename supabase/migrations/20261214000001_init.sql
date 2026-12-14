-- Longtime: initial schema.
-- Content tables are readable by everyone once published; only editors/admins write them.
-- User tables are private to their owner (RLS on auth.uid()).
-- Counters that must not be forged (AI usage) are written only through SECURITY DEFINER functions.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ─── Types ──────────────────────────────────────────────────────────────────
create type public.jlpt_level as enum ('N5', 'N4', 'N3', 'N2', 'N1');
create type public.content_status as enum ('draft', 'ai_generated', 'flagged', 'reviewed', 'published', 'archived');
create type public.app_role as enum ('user', 'editor', 'admin');
create type public.passage_kind as enum ('reading', 'listening');
create type public.question_section as enum ('vocabulary', 'grammar', 'reading', 'listening');
create type public.card_kind as enum ('recognition', 'recall');

-- ─── Helpers ────────────────────────────────────────────────────────────────
-- Lower-cased, accent-free text for search ("hoc" finds "học", "Đi" finds "di").
create or replace function public.search_normalize(input text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, input))
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── Roles ──────────────────────────────────────────────────────────────────
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;
create policy "Users read their own role" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));
-- No write policies: roles change only through the service role (admin scripts / dashboard).

create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid()) and r.role in ('editor', 'admin')
  )
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid()) and r.role = 'admin'
  )
$$;

-- ─── Profiles ───────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 60),
  avatar_url text,
  target_level public.jlpt_level,
  daily_new_cards smallint not null default 10 check (daily_new_cards between 0 and 100),
  daily_goal_minutes smallint not null default 15 check (daily_goal_minutes between 5 and 240),
  timezone text not null default 'Asia/Ho_Chi_Minh' check (char_length(timezone) <= 64),
  show_furigana boolean not null default true,
  speech_rate real not null default 1 check (speech_rate between 0.5 and 1.5),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Create the profile and role rows when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := nullif(trim(coalesce(meta ->> 'full_name', meta ->> 'name', split_part(new.email, '@', 1))), '');
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, left(v_name, 60), meta ->> 'avatar_url');
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Content: words ─────────────────────────────────────────────────────────
create table public.words (
  id bigint generated always as identity primary key,
  slug text not null unique,
  jmdict_id integer,
  headword text not null,
  reading text not null,
  romaji text,
  jlpt_level public.jlpt_level,
  -- Order of introduction within a level (curriculum order), then frequency.
  position integer not null default 0,
  frequency_rank integer,
  is_common boolean not null default false,
  pos text[] not null default '{}',
  -- Short gloss shown on cards and lists.
  meaning_vi text,
  meaning_en text,
  han_viet text,
  -- [{ "pos": ["noun"], "vi": "…", "en": "…", "note": "…" }]
  senses jsonb not null default '[]'::jsonb,
  -- [{ "ja": "{勉強|べんきょう}します。", "vi": "…", "en": "…", "source": "ai" | "tatoeba", "credit": "…" }]
  examples jsonb not null default '[]'::jsonb,
  topics text[] not null default '{}',
  status public.content_status not null default 'draft',
  source text not null default 'JMdict',
  license text not null default 'CC BY-SA 4.0',
  ai_meta jsonb not null default '{}'::jsonb,
  search_text text generated always as (
    public.search_normalize(headword || ' ' || reading || ' ' || coalesce(romaji, '') || ' ' || coalesce(meaning_vi, '') || ' ' || coalesce(han_viet, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index words_level_idx on public.words (jlpt_level, position) where status = 'published';
create index words_search_idx on public.words using gin (search_text extensions.gin_trgm_ops);
create index words_headword_idx on public.words (headword);
create index words_reading_idx on public.words (reading);
create trigger words_touch before update on public.words
  for each row execute function public.touch_updated_at();

-- ─── Content: kanji ─────────────────────────────────────────────────────────
create table public.kanji (
  character text primary key check (char_length(character) = 1),
  jlpt_level public.jlpt_level,
  position integer not null default 0,
  grade smallint,
  stroke_count smallint,
  frequency_rank integer,
  onyomi text[] not null default '{}',
  kunyomi text[] not null default '{}',
  han_viet text[] not null default '{}',
  meaning_vi text,
  meaning_en text[] not null default '{}',
  mnemonic_vi text,
  -- SVG path data in writing order, from KanjiVG (109×109 viewBox).
  strokes text[] not null default '{}',
  status public.content_status not null default 'draft',
  source text not null default 'KANJIDIC2',
  license text not null default 'CC BY-SA 4.0',
  ai_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index kanji_level_idx on public.kanji (jlpt_level, position) where status = 'published';
create trigger kanji_touch before update on public.kanji
  for each row execute function public.touch_updated_at();

create table public.word_kanji (
  word_id bigint not null references public.words (id) on delete cascade,
  character text not null references public.kanji (character) on delete cascade,
  primary key (word_id, character)
);
create index word_kanji_character_idx on public.word_kanji (character);

-- ─── Content: grammar ───────────────────────────────────────────────────────
create table public.grammar_points (
  id bigint generated always as identity primary key,
  slug text not null unique,
  pattern text not null,
  reading text,
  jlpt_level public.jlpt_level not null,
  position integer not null default 0,
  meaning_vi text not null,
  formation text not null default '',
  explanation_md text not null default '',
  nuance_md text not null default '',
  -- [{ "ja": "…", "vi": "…" }]
  examples jsonb not null default '[]'::jsonb,
  -- [{ "slug": "…", "pattern": "…", "note_vi": "…" }]
  confusables jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  source text not null default 'ai',
  license text not null default 'Longtime',
  ai_meta jsonb not null default '{}'::jsonb,
  search_text text generated always as (
    public.search_normalize(pattern || ' ' || coalesce(reading, '') || ' ' || meaning_vi)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index grammar_level_idx on public.grammar_points (jlpt_level, position) where status = 'published';
create index grammar_search_idx on public.grammar_points using gin (search_text extensions.gin_trgm_ops);
create trigger grammar_touch before update on public.grammar_points
  for each row execute function public.touch_updated_at();

-- ─── Content: reading & listening passages ──────────────────────────────────
create table public.passages (
  id bigint generated always as identity primary key,
  slug text not null unique,
  kind public.passage_kind not null,
  jlpt_level public.jlpt_level not null,
  -- JLPT task type, e.g. "short", "medium", "long", "info", "integrated" (reading) or
  -- "task", "point", "summary", "quick", "integrated" (listening).
  format text not null default 'short',
  title text not null,
  topic text,
  position integer not null default 0,
  -- Reading: [{ "t": "paragraph", "tokens": [{ "s": "勉強", "r": "べんきょう", "w": 123 }] }]
  -- Listening: [{ "speaker": "女", "voice": "female", "text": "{勉強|べんきょう}…" }]
  body jsonb not null default '[]'::jsonb,
  translation_vi text not null default '',
  audio_path text,
  estimated_minutes smallint not null default 3,
  status public.content_status not null default 'draft',
  source text not null default 'ai',
  license text not null default 'Longtime',
  ai_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index passages_level_idx on public.passages (kind, jlpt_level, position) where status = 'published';
create trigger passages_touch before update on public.passages
  for each row execute function public.touch_updated_at();

-- ─── Content: questions & mock tests ────────────────────────────────────────
create table public.questions (
  id bigint generated always as identity primary key,
  -- Stable key from the content files, e.g. "grammar:n5-masu:1" or "mock:n5-01:vocabulary:3".
  key text unique,
  jlpt_level public.jlpt_level not null,
  section public.question_section not null,
  -- JLPT mondai type, e.g. "kanji_reading", "orthography", "context", "paraphrase", "usage",
  -- "grammar_form", "sentence_order", "text_grammar", "comprehension", "listening_task"…
  mondai_type text not null,
  passage_id bigint references public.passages (id) on delete cascade,
  grammar_id bigint references public.grammar_points (id) on delete set null,
  word_id bigint references public.words (id) on delete set null,
  position integer not null default 0,
  -- Prompt with furigana markup "{漢字|かんじ}". Blanks are "（　）", the starred slot "★".
  stem text not null,
  -- Listening questions whose prompt is spoken: [{ "speaker": "男", "voice": "male", "text": "…" }]
  audio_script jsonb,
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  answer smallint not null check (answer >= 0),
  explanation_vi text not null default '',
  -- Extra data, e.g. sentence_order: { "order": [2, 0, 3, 1] }.
  meta jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  source text not null default 'ai',
  license text not null default 'Longtime',
  ai_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index questions_grammar_idx on public.questions (grammar_id, position) where grammar_id is not null;
create index questions_passage_idx on public.questions (passage_id, position) where passage_id is not null;
create index questions_level_idx on public.questions (jlpt_level, section, mondai_type);
create trigger questions_touch before update on public.questions
  for each row execute function public.touch_updated_at();

create table public.mock_tests (
  id bigint generated always as identity primary key,
  slug text not null unique,
  jlpt_level public.jlpt_level not null,
  title text not null,
  description text not null default '',
  -- [{ "key": "language", "title": "…", "minutes": 30, "scoring_section": "…" }]
  sections jsonb not null default '[]'::jsonb,
  -- { "sections": { "<scoring section>": 60, … }, "pass_total": 90, "pass_section": 19 }
  scoring jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  ai_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create trigger mock_tests_touch before update on public.mock_tests
  for each row execute function public.touch_updated_at();

create table public.mock_test_items (
  mock_test_id bigint not null references public.mock_tests (id) on delete cascade,
  section_key text not null,
  position integer not null,
  question_id bigint not null references public.questions (id) on delete cascade,
  points real not null default 1,
  primary key (mock_test_id, section_key, position)
);

-- Content policies: published rows are public; editors see and write everything.
do $$
declare
  t text;
begin
  foreach t in array array['words', 'kanji', 'grammar_points', 'passages', 'questions', 'mock_tests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Published content is public" on public.%I for select to anon, authenticated using (status = %L or (select public.is_editor()))', t, 'published');
    execute format('create policy "Editors insert content" on public.%I for insert to authenticated with check ((select public.is_editor()))', t);
    execute format('create policy "Editors update content" on public.%I for update to authenticated using ((select public.is_editor())) with check ((select public.is_editor()))', t);
    execute format('create policy "Editors delete content" on public.%I for delete to authenticated using ((select public.is_editor()))', t);
  end loop;
end;
$$;

alter table public.word_kanji enable row level security;
create policy "Word kanji links are public" on public.word_kanji for select to anon, authenticated using (true);
create policy "Editors write word kanji links" on public.word_kanji for all to authenticated
  using ((select public.is_editor())) with check ((select public.is_editor()));

alter table public.mock_test_items enable row level security;
create policy "Mock test items follow their test" on public.mock_test_items for select to anon, authenticated
  using (exists (select 1 from public.mock_tests t where t.id = mock_test_id and (t.status = 'published' or (select public.is_editor()))));
create policy "Editors write mock test items" on public.mock_test_items for all to authenticated
  using ((select public.is_editor())) with check ((select public.is_editor()));

-- ─── User data: spaced repetition ───────────────────────────────────────────
create table public.srs_cards (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id bigint references public.words (id) on delete cascade,
  kanji text references public.kanji (character) on delete cascade,
  grammar_id bigint references public.grammar_points (id) on delete cascade,
  kind public.card_kind not null default 'recognition',
  -- FSRS state (ts-fsrs Card).
  due timestamptz not null default now(),
  stability real not null default 0,
  difficulty real not null default 0,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  learning_steps integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0 check (state between 0 and 3),
  last_review timestamptz,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(word_id, kanji, grammar_id) = 1)
);
create unique index srs_cards_word_uidx on public.srs_cards (user_id, word_id, kind) where word_id is not null;
create unique index srs_cards_kanji_uidx on public.srs_cards (user_id, kanji, kind) where kanji is not null;
create unique index srs_cards_grammar_uidx on public.srs_cards (user_id, grammar_id, kind) where grammar_id is not null;
create index srs_cards_due_idx on public.srs_cards (user_id, due) where not suspended;
alter table public.srs_cards enable row level security;
create policy "Users manage their own cards" on public.srs_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.review_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id bigint not null references public.srs_cards (id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),
  state smallint not null,
  due timestamptz not null,
  stability real not null,
  difficulty real not null,
  elapsed_days integer not null,
  last_elapsed_days integer not null,
  scheduled_days integer not null,
  learning_steps integer not null default 0,
  reviewed_at timestamptz not null default now(),
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 3600000)
);
create index review_logs_user_idx on public.review_logs (user_id, reviewed_at desc);
alter table public.review_logs enable row level security;
create policy "Users read their own review logs" on public.review_logs for select to authenticated
  using (user_id = (select auth.uid()));
-- Logs are written only by submit_review() through the server.

-- ─── User data: activity, lessons, attempts ─────────────────────────────────
create table public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  reviews integer not null default 0,
  new_cards integer not null default 0,
  correct integer not null default 0,
  lessons integer not null default 0,
  study_seconds integer not null default 0,
  xp integer not null default 0,
  primary key (user_id, day)
);
alter table public.daily_activity enable row level security;
create policy "Users read their own activity" on public.daily_activity for select to authenticated
  using (user_id = (select auth.uid()));
-- Writes go through record_activity() so XP cannot be set directly.

create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  grammar_id bigint references public.grammar_points (id) on delete cascade,
  passage_id bigint references public.passages (id) on delete cascade,
  best_score real,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  check (num_nonnulls(grammar_id, passage_id) = 1)
);
create unique index lesson_progress_grammar_uidx on public.lesson_progress (user_id, grammar_id) where grammar_id is not null;
create unique index lesson_progress_passage_uidx on public.lesson_progress (user_id, passage_id) where passage_id is not null;
alter table public.lesson_progress enable row level security;
create policy "Users read their own lesson progress" on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()));
-- Written only by complete_lesson() through the server.

create table public.mock_test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mock_test_id bigint not null references public.mock_tests (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  current_section text,
  -- { "<question_id>": <chosen index> }
  answers jsonb not null default '{}'::jsonb,
  -- { "<section_key>": { "started_at": "…", "finished_at": "…" } }
  section_times jsonb not null default '{}'::jsonb,
  -- { "sections": { "<scoring section>": { "score": 42, "max": 60 } }, "total": 120, "passed": true }
  result jsonb,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);
create index mock_test_attempts_user_idx on public.mock_test_attempts (user_id, started_at desc);
alter table public.mock_test_attempts enable row level security;
create policy "Users read their own attempts" on public.mock_test_attempts for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users start their own attempts" on public.mock_test_attempts for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'in_progress' and result is null);
create policy "Users save answers while in progress" on public.mock_test_attempts for update to authenticated
  using (user_id = (select auth.uid()) and status = 'in_progress')
  with check (user_id = (select auth.uid()) and status = 'in_progress' and result is null);
create trigger mock_test_attempts_touch before update on public.mock_test_attempts
  for each row execute function public.touch_updated_at();

create table public.user_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge)
);
alter table public.user_badges enable row level security;
create policy "Users read their own badges" on public.user_badges for select to authenticated
  using (user_id = (select auth.uid()));

-- ─── Content reports ────────────────────────────────────────────────────────
create table public.content_reports (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  item_type text not null check (item_type in ('word', 'kanji', 'grammar', 'passage', 'question')),
  item_key text not null check (char_length(item_key) <= 100),
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);
create index content_reports_status_idx on public.content_reports (status, created_at desc);
alter table public.content_reports enable row level security;
create policy "Users file reports" on public.content_reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');
create policy "Users read their reports; editors read all" on public.content_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_editor()));
create policy "Editors resolve reports" on public.content_reports for update to authenticated
  using ((select public.is_editor())) with check ((select public.is_editor()));

-- ─── AI usage & "Hỏi AI" history ────────────────────────────────────────────
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  requests integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create policy "Users read their own AI usage" on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create table public.ai_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  context_type text not null check (context_type in ('word', 'kanji', 'grammar', 'passage', 'question', 'general')),
  context_key text not null default '' check (char_length(context_key) <= 100),
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 20000),
  created_at timestamptz not null default now()
);
create index ai_messages_user_idx on public.ai_messages (user_id, context_type, context_key, created_at);
alter table public.ai_messages enable row level security;
create policy "Users read their own AI messages" on public.ai_messages for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users delete their own AI messages" on public.ai_messages for delete to authenticated
  using (user_id = (select auth.uid()));

-- ─── Privileged functions ───────────────────────────────────────────────────
-- Everything below awards XP, counts AI spend or records results. These functions are executable
-- only by the service role: the app's server code verifies the session first, then calls them with
-- the user's id. Users cannot call them through the Data API, so they cannot forge XP or usage.

-- Reserve one "Hỏi AI" request if under both the per-user and the site-wide daily limit.
-- Returns 'ok', 'user_limit' or 'budget'.
create or replace function public.ai_reserve_request(p_user_id uuid, p_day date, p_user_limit integer, p_daily_budget_usd numeric)
returns text
language plpgsql
set search_path = ''
as $$
declare
  used integer;
  spent numeric;
begin
  perform pg_advisory_xact_lock(hashtextextended('ai:' || p_day::text, 0));
  select coalesce(sum(cost_usd), 0) into spent from public.ai_usage where day = p_day;
  if spent >= p_daily_budget_usd then
    return 'budget';
  end if;
  select requests into used from public.ai_usage where user_id = p_user_id and day = p_day;
  if coalesce(used, 0) >= p_user_limit then
    return 'user_limit';
  end if;
  insert into public.ai_usage (user_id, day, requests) values (p_user_id, p_day, 1)
  on conflict (user_id, day) do update set requests = public.ai_usage.requests + 1;
  return 'ok';
end;
$$;

-- Record the tokens and cost of a finished answer, and keep the conversation.
create or replace function public.ai_record_answer(
  p_user_id uuid,
  p_day date,
  p_context_type text,
  p_context_key text,
  p_question text,
  p_answer text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_usd numeric
)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.ai_usage
     set input_tokens = input_tokens + greatest(p_input_tokens, 0),
         output_tokens = output_tokens + greatest(p_output_tokens, 0),
         cost_usd = cost_usd + greatest(p_cost_usd, 0)
   where user_id = p_user_id and day = p_day;
  insert into public.ai_messages (user_id, context_type, context_key, role, content)
  values (p_user_id, p_context_type, left(p_context_key, 100), 'user', left(p_question, 20000)),
         (p_user_id, p_context_type, left(p_context_key, 100), 'assistant', left(p_answer, 20000));
end;
$$;

-- Give back a reserved request when the model call failed before producing an answer.
create or replace function public.ai_release_request(p_user_id uuid, p_day date)
returns void
language sql
set search_path = ''
as $$
  update public.ai_usage set requests = greatest(requests - 1, 0)
   where user_id = p_user_id and day = p_day;
$$;

-- Count activity and award XP. XP per action is fixed here.
create or replace function public.record_activity(
  p_user_id uuid,
  p_day date,
  p_kind text,
  p_count integer default 1,
  p_correct integer default 0,
  p_seconds integer default 0
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  n integer := least(greatest(coalesce(p_count, 1), 0), 500);
  c integer := least(greatest(coalesce(p_correct, 0), 0), n);
  secs integer := least(greatest(coalesce(p_seconds, 0), 0), 3 * 3600);
  gained integer;
begin
  if p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then
    raise exception 'invalid day' using errcode = '22023';
  end if;
  gained := case p_kind
    when 'review' then n * 2 + c
    when 'new_card' then n * 3
    when 'lesson' then n * 20 + c
    when 'passage' then n * 25 + c
    when 'mock_test' then n * 100
    else 0
  end;
  insert into public.daily_activity as a (user_id, day, reviews, new_cards, correct, lessons, study_seconds, xp)
  values (
    p_user_id, p_day,
    case when p_kind = 'review' then n else 0 end,
    case when p_kind = 'new_card' then n else 0 end,
    c,
    case when p_kind in ('lesson', 'passage', 'mock_test') then n else 0 end,
    secs,
    gained
  )
  on conflict (user_id, day) do update set
    reviews = a.reviews + excluded.reviews,
    new_cards = a.new_cards + excluded.new_cards,
    correct = a.correct + excluded.correct,
    lessons = a.lessons + excluded.lessons,
    study_seconds = least(a.study_seconds + excluded.study_seconds, 24 * 3600),
    xp = a.xp + excluded.xp;
  return gained;
end;
$$;

-- Save a review atomically: update the card, log it, count the activity.
-- p_card / p_log are the ts-fsrs Card and ReviewLog computed on the server from the stored card.
create or replace function public.submit_review(
  p_user_id uuid,
  p_card_id bigint,
  p_rating smallint,
  p_card jsonb,
  p_log jsonb,
  p_day date,
  p_duration_ms integer
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  was_new boolean;
begin
  select state = 0 into was_new from public.srs_cards where id = p_card_id and user_id = p_user_id for update;
  if not found then
    raise exception 'card not found' using errcode = 'P0002';
  end if;
  update public.srs_cards set
    due = (p_card ->> 'due')::timestamptz,
    stability = (p_card ->> 'stability')::real,
    difficulty = (p_card ->> 'difficulty')::real,
    elapsed_days = (p_card ->> 'elapsed_days')::integer,
    scheduled_days = (p_card ->> 'scheduled_days')::integer,
    learning_steps = coalesce((p_card ->> 'learning_steps')::integer, 0),
    reps = (p_card ->> 'reps')::integer,
    lapses = (p_card ->> 'lapses')::integer,
    state = (p_card ->> 'state')::smallint,
    last_review = (p_card ->> 'last_review')::timestamptz
  where id = p_card_id and user_id = p_user_id;
  insert into public.review_logs (user_id, card_id, rating, state, due, stability, difficulty, elapsed_days,
    last_elapsed_days, scheduled_days, learning_steps, reviewed_at, duration_ms)
  values (p_user_id, p_card_id, p_rating,
    (p_log ->> 'state')::smallint,
    (p_log ->> 'due')::timestamptz,
    (p_log ->> 'stability')::real,
    (p_log ->> 'difficulty')::real,
    (p_log ->> 'elapsed_days')::integer,
    (p_log ->> 'last_elapsed_days')::integer,
    (p_log ->> 'scheduled_days')::integer,
    coalesce((p_log ->> 'learning_steps')::integer, 0),
    now(),
    p_duration_ms);
  return public.record_activity(p_user_id, p_day, case when was_new then 'new_card' else 'review' end, 1,
    case when p_rating >= 3 then 1 else 0 end, least(coalesce(p_duration_ms, 0) / 1000, 120));
end;
$$;

-- Mark a grammar lesson or passage as done. XP only for the first completion.
create or replace function public.complete_lesson(
  p_user_id uuid,
  p_grammar_id bigint,
  p_passage_id bigint,
  p_score real,
  p_correct integer,
  p_day date
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  first_time boolean;
  score real := least(greatest(coalesce(p_score, 0), 0), 1);
begin
  if num_nonnulls(p_grammar_id, p_passage_id) <> 1 then
    raise exception 'exactly one of grammar or passage' using errcode = '22023';
  end if;
  if p_grammar_id is not null then
    select completed_at is null into first_time from public.lesson_progress where user_id = p_user_id and grammar_id = p_grammar_id;
    insert into public.lesson_progress (user_id, grammar_id, best_score, completed_at)
    values (p_user_id, p_grammar_id, score, now())
    on conflict (user_id, grammar_id) where grammar_id is not null do update set
      best_score = greatest(coalesce(public.lesson_progress.best_score, 0), excluded.best_score),
      completed_at = coalesce(public.lesson_progress.completed_at, excluded.completed_at),
      updated_at = now();
  else
    select completed_at is null into first_time from public.lesson_progress where user_id = p_user_id and passage_id = p_passage_id;
    insert into public.lesson_progress (user_id, passage_id, best_score, completed_at)
    values (p_user_id, p_passage_id, score, now())
    on conflict (user_id, passage_id) where passage_id is not null do update set
      best_score = greatest(coalesce(public.lesson_progress.best_score, 0), excluded.best_score),
      completed_at = coalesce(public.lesson_progress.completed_at, excluded.completed_at),
      updated_at = now();
  end if;
  if coalesce(first_time, true) then
    return public.record_activity(p_user_id, p_day, case when p_grammar_id is not null then 'lesson' else 'passage' end,
      1, least(greatest(coalesce(p_correct, 0), 0), 50), 0);
  end if;
  return 0;
end;
$$;

-- Score and close a mock test attempt. XP for the first submitted attempt of a test per day.
create or replace function public.submit_mock_test(p_user_id uuid, p_attempt_id uuid, p_day date)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  att public.mock_test_attempts;
  test public.mock_tests;
  scores jsonb := '{}'::jsonb;
  total real := 0;
  max_total real := 0;
  passed boolean := true;
  pass_total real;
  min_section real;
  res jsonb;
  s_key text;
  s_scale real;
  s_raw real;
  s_raw_max real;
  s_score real;
  already_today boolean;
begin
  select * into att from public.mock_test_attempts where id = p_attempt_id and user_id = p_user_id for update;
  if not found then
    raise exception 'attempt not found' using errcode = 'P0002';
  end if;
  if att.status = 'submitted' then
    return att.result;
  end if;
  select * into test from public.mock_tests where id = att.mock_test_id;

  for s_key, s_scale in
    select key, value::real from jsonb_each_text(coalesce(test.scoring -> 'sections', '{}'::jsonb))
  loop
    select coalesce(sum(case when (att.answers ->> i.question_id::text)::smallint = q.answer then i.points else 0 end), 0),
           coalesce(sum(i.points), 0)
      into s_raw, s_raw_max
      from public.mock_test_items i
      join public.questions q on q.id = i.question_id
      join lateral jsonb_array_elements(test.sections) as ts(v) on ts.v ->> 'key' = i.section_key
     where i.mock_test_id = test.id and ts.v ->> 'scoring_section' = s_key;
    s_score := case when s_raw_max > 0 then round(s_raw / s_raw_max * s_scale) else 0 end;
    scores := scores || jsonb_build_object(s_key, jsonb_build_object('score', s_score, 'max', s_scale, 'raw', s_raw, 'raw_max', s_raw_max));
    total := total + s_score;
    max_total := max_total + s_scale;
    min_section := coalesce((test.scoring -> 'pass_section_by' ->> s_key)::real, (test.scoring ->> 'pass_section')::real, 0);
    if s_score < min_section then
      passed := false;
    end if;
  end loop;

  pass_total := coalesce((test.scoring ->> 'pass_total')::real, max_total * 0.5);
  if total < pass_total then
    passed := false;
  end if;

  res := jsonb_build_object('sections', scores, 'total', total, 'max', max_total, 'pass_total', pass_total, 'passed', passed);
  select exists (
    select 1 from public.mock_test_attempts
     where user_id = p_user_id and mock_test_id = att.mock_test_id and status = 'submitted'
       and submitted_at >= now() - interval '1 day'
  ) into already_today;
  update public.mock_test_attempts set status = 'submitted', submitted_at = now(), result = res where id = att.id;
  if not already_today then
    perform public.record_activity(p_user_id, p_day, 'mock_test', 1, 0, 0);
  end if;
  return res;
end;
$$;

-- ─── Grants ─────────────────────────────────────────────────────────────────
grant usage on schema public to anon, authenticated, service_role;
grant select on public.words, public.kanji, public.word_kanji, public.grammar_points, public.passages,
  public.questions, public.mock_tests, public.mock_test_items to anon, authenticated;
grant insert, update, delete on public.words, public.kanji, public.word_kanji, public.grammar_points,
  public.passages, public.questions, public.mock_tests, public.mock_test_items to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles, public.daily_activity, public.user_badges, public.ai_usage,
  public.review_logs, public.lesson_progress to authenticated;
grant select, insert, update, delete on public.srs_cards to authenticated;
grant select, insert, update on public.mock_test_attempts, public.content_reports to authenticated;
grant select, delete on public.ai_messages to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.ai_reserve_request(uuid, date, integer, numeric)',
    'public.ai_record_answer(uuid, date, text, text, text, text, integer, integer, numeric)',
    'public.ai_release_request(uuid, date)',
    'public.record_activity(uuid, date, text, integer, integer, integer)',
    'public.submit_review(uuid, bigint, smallint, jsonb, jsonb, date, integer)',
    'public.complete_lesson(uuid, bigint, bigint, real, integer, date)',
    'public.submit_mock_test(uuid, uuid, date)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
