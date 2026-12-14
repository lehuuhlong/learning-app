import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point for email confirmation, password recovery and OAuth. Exchanges the PKCE code
 * for a session cookie and sends the user on to a same-site `next` path.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const base = publicEnv.siteUrl;

  if (searchParams.get("error")) {
    const target = next === "/reset-password" ? "/forgot-password" : "/login";
    return NextResponse.redirect(new URL(`${target}?error=link`, base));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, base));
  }

  const target = next === "/reset-password" ? "/forgot-password" : "/login";
  return NextResponse.redirect(new URL(`${target}?error=link`, base));
}
