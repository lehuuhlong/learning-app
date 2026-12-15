import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { scrubBreadcrumb, scrubEvent, stripQuery } from "./sentry";

describe("stripQuery", () => {
  it("drops the query string and fragment", () => {
    expect(stripQuery("https://a.vn/auth/callback?code=secret&next=%2F")).toBe("https://a.vn/auth/callback");
    expect(stripQuery("/reset-password#access_token=x")).toBe("/reset-password");
    expect(stripQuery("/vocab/taberu")).toBe("/vocab/taberu");
  });
});

describe("scrubEvent", () => {
  it("removes what could identify a learner or replay a login link", () => {
    const event = {
      type: undefined,
      request: {
        url: "https://a.vn/auth/callback?code=secret",
        query_string: "code=secret",
        cookies: { "sb-auth": "token" },
        data: { password: "hunter22" },
        headers: { Cookie: "sb=1", "User-Agent": "Firefox", "X-Forwarded-For": "1.2.3.4" },
      },
      user: { id: "u1", email: "a@b.vn", ip_address: "1.2.3.4" },
      breadcrumbs: [{ category: "navigation", data: { from: "/login?next=%2Freview", to: "/review" } }],
    } as unknown as ErrorEvent;

    const out = scrubEvent(event);
    expect(out.request).toEqual({ url: "https://a.vn/auth/callback", headers: { "User-Agent": "Firefox" } });
    expect(out.user).toEqual({ id: "u1" });
    expect(out.breadcrumbs?.[0]?.data).toEqual({ from: "/login", to: "/review" });
  });

  it("drops a user without an id", () => {
    const out = scrubEvent({ type: undefined, user: { ip_address: "1.2.3.4" } } as unknown as ErrorEvent);
    expect(out.user).toBeUndefined();
  });
});

describe("scrubBreadcrumb", () => {
  it("strips fetch URLs", () => {
    expect(scrubBreadcrumb({ category: "fetch", data: { url: "/api/ai?q=1", method: "POST" } }).data).toEqual({
      url: "/api/ai",
      method: "POST",
    });
  });
});
