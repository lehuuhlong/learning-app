import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env";

import type { Database } from "./database.types";

/**
 * Supabase client bound to the current request's cookies. Use it in Server Components,
 * Server Actions and Route Handlers. Queries run as the signed-in user, so RLS applies.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // supabase-js compares token expiry with the clock on every call. Keep that read out of
  // prerenders (with Partial Prefetching, cookies() can resolve during a runtime prerender).
  await io();

  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}
