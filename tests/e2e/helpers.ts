import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

nextEnv.loadEnvConfig(process.cwd());

/** Service-role client for test setup (roles, fixtures). Local database only. */
export function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("E2E needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local");
  if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("E2E writes test data: point it at a local Supabase only");
  return createClient<Database>(url, key, { auth: { persistSession: false } });
}

/** Collects uncaught errors and console errors for a test to assert on. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // A 404 page logs the failed document request; that is the expected outcome there.
    if (m.type() === "error" && !m.text().includes("404")) errors.push(`console: ${m.text().slice(0, 300)}`);
  });
  return errors;
}

/** Registers a fresh learner through the UI and finishes onboarding. */
export async function signUp(page: Page, name = "Người học"): Promise<{ email: string; userId: string }> {
  const email = `e2e-${Date.now()}-${Math.round(Math.random() * 1e6)}@example.com`;
  await page.goto("/register");
  await page.fill("#displayName", name);
  await page.fill("#email", email);
  await page.fill("#password", "matkhau123");
  await page.click("button[type=submit]");
  await page.waitForURL("**/onboarding");
  await page.getByRole("button", { name: "Bắt đầu học" }).click();
  await page.waitForURL("**/today");
  const { data, error } = await adminDb().auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const user = data.users.find((u) => u.email === email);
  if (!user) throw new Error(`user ${email} not found`);
  return { email, userId: user.id };
}

/**
 * WCAG 2.1 A/AA violations that axe can detect, as readable lines.
 *
 * After a client-side navigation the URL changes before the new page's metadata streams in, and
 * for that moment the document has no <title>. Waiting for a title audits the settled page; a page
 * that never gets one still fails here. A Server Action that refreshes the page swaps the title the
 * same way, possibly mid-audit: then the settled page is audited again in full.
 */
export async function a11yViolations(page: Page): Promise<string[]> {
  await expect(page, "the page has a <title>").toHaveTitle(/\S/);
  const audit = () => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  let result = await audit();
  if (result.violations.some((v) => v.id === "document-title")) {
    await expect(page, "the page has a <title>").toHaveTitle(/\S/);
    result = await audit();
  }
  return result.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
}
