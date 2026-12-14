"use server";

import { z } from "zod";

import { getSessionUser } from "@/lib/dal/auth";
import { createClient } from "@/lib/supabase/server";

import { AI_CONTEXT_TYPES } from "./protocol";

const contextSchema = z.object({ type: z.enum(AI_CONTEXT_TYPES), key: z.string().min(1).max(100) });

/** Deletes the user's "Hỏi AI" conversation about one item. Usage counts are kept. */
export async function clearAiThread(input: z.input<typeof contextSchema>): Promise<{ ok: boolean }> {
  const parsed = contextSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const user = await getSessionUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase
    .from("ai_messages")
    .delete()
    .eq("user_id", user.id)
    .eq("context_type", parsed.data.type)
    .eq("context_key", parsed.data.key);
  return { ok: !error };
}
