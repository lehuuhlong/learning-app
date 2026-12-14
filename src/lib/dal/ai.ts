import "server-only";

import { aiDay } from "@/lib/ai/config";
import { type AiContext, type AiTurn, pairTurns } from "@/lib/ai/protocol";
import { createClient } from "@/lib/supabase/server";

const THREAD_LIMIT = 20;

/** The signed-in user's recent questions about one item, oldest first (RLS scopes the rows). */
export async function getAiThread(userId: string, ctx: AiContext, limitTurns = THREAD_LIMIT): Promise<AiTurn[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_messages")
    .select("id, role, content")
    .eq("user_id", userId)
    .eq("context_type", ctx.type)
    .eq("context_key", ctx.key)
    .order("id", { ascending: false })
    .limit(limitTurns * 2);
  if (error) throw error;
  return pairTurns((data ?? []).reverse());
}

/** Questions the user has asked today (the quota day). */
export async function getAiRequestsToday(userId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_usage")
    .select("requests")
    .eq("user_id", userId)
    .eq("day", aiDay())
    .maybeSingle();
  if (error) throw error;
  return data?.requests ?? 0;
}
