/** Paths that need a signed-in user. The proxy redirects anonymous visitors to /login. */
export const PROTECTED_PREFIXES = [
  "/today",
  "/review",
  "/onboarding",
  "/profile",
  "/settings",
  "/admin",
  "/mock-test/result",
] as const;

/** Paths a signed-in user does not need (they are sent to /today instead). */
export const AUTH_PAGES = ["/login", "/register"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((p) => pathname === p);
}

/**
 * Only allow same-site relative redirects such as "/vocab/taberu?x=1". Rejects
 * protocol-relative ("//evil.com"), backslash tricks and absolute URLs.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/today"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
