import "server-only";

import { asAnswers, asResult, asSectionTimes, type MockAnswers, type MockResult, type SectionTimes } from "@/lib/mock-tests/shared";
import { createClient } from "@/lib/supabase/server";

export type Attempt = {
  id: string;
  mock_test_id: number;
  status: "in_progress" | "submitted";
  current_section: string | null;
  answers: MockAnswers;
  section_times: SectionTimes;
  result: MockResult | null;
  started_at: string;
  submitted_at: string | null;
};

const COLUMNS = "id, mock_test_id, status, current_section, answers, section_times, result, started_at, submitted_at";

type Row = {
  id: string;
  mock_test_id: number;
  status: string;
  current_section: string | null;
  answers: unknown;
  section_times: unknown;
  result: unknown;
  started_at: string;
  submitted_at: string | null;
};

function toAttempt(row: Row): Attempt {
  return {
    id: row.id,
    mock_test_id: row.mock_test_id,
    status: row.status === "submitted" ? "submitted" : "in_progress",
    current_section: row.current_section,
    answers: asAnswers(row.answers),
    section_times: asSectionTimes(row.section_times),
    result: asResult(row.result),
    started_at: row.started_at,
    submitted_at: row.submitted_at,
  };
}

/** The user's attempts, newest first; all tests, or one. RLS limits rows to the user's own. */
export async function getAttempts(userId: string, testId?: number): Promise<Attempt[]> {
  const supabase = await createClient();
  let query = supabase.from("mock_test_attempts").select(COLUMNS).eq("user_id", userId);
  if (testId) query = query.eq("mock_test_id", testId);
  const { data, error } = await query.order("started_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data.map(toAttempt);
}

export async function getOpenAttempt(userId: string, testId: number): Promise<Attempt | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mock_test_attempts")
    .select(COLUMNS)
    .eq("user_id", userId)
    .eq("mock_test_id", testId)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? toAttempt(data) : null;
}

export async function getAttempt(userId: string, attemptId: string): Promise<Attempt | null> {
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mock_test_attempts")
    .select(COLUMNS)
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? toAttempt(data) : null;
}
