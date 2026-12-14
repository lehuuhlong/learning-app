import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";

import type { Database } from "./database.types";

/**
 * Service-role client. It bypasses RLS and is the only role allowed to run the privileged
 * functions (submit_review, record_activity, ai_reserve_request…). Call it only after the
 * caller's identity has been verified on the server, and always pass that verified id.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error("Thiếu biến môi trường SUPABASE_SECRET_KEY.");
  }
  return createSupabaseClient<Database>(publicEnv.supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
