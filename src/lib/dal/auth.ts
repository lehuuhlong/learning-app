import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export type SessionUser = {
  id: string;
  email: string | null;
};

export type CurrentUser = SessionUser & {
  profile: Profile;
  role: AppRole;
};

/**
 * Verified identity of the request, or null. `getClaims` checks the JWT signature, so the id
 * can be trusted (unlike `getSession`). Deduplicated per request with React `cache`.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const email = typeof data.claims.email === "string" ? data.claims.email : null;
  return { id: data.claims.sub, email };
});

/** The signed-in user with profile and role, or null. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSessionUser();
  if (!session) return null;

  const supabase = await createClient();
  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", session.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", session.id).maybeSingle(),
  ]);
  if (!profile) return null;

  return { ...session, profile, role: roleRow?.role ?? "user" };
});

/** Redirects to /login (then back to `next`) when there is no user. */
export async function requireUser(next = "/today"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

const RANK: Record<AppRole, number> = { user: 0, editor: 1, admin: 2 };

export function hasRole(user: Pick<CurrentUser, "role"> | null, role: AppRole): boolean {
  return Boolean(user && RANK[user.role] >= RANK[role]);
}

/** For admin pages and actions: 404s for anyone below `role`, so the area is not discoverable. */
export async function requireRole(role: AppRole, next = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (!hasRole(user, role)) notFound();
  return user;
}
