import "server-only";

import { localDay } from "@/lib/dates";

import { DEFAULT_AI_MODEL } from "./models";

export { DEFAULT_AI_MODEL };

/**
 * Quotas use one calendar for everyone (Vietnam time), so the site-wide daily budget is a single
 * sum and every learner's allowance resets at local midnight for the main audience.
 */
export const AI_DAY_TIMEZONE = "Asia/Ho_Chi_Minh";

function positiveNumber(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function aiConfig() {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() || null;
  return {
    enabled: apiKey !== null,
    apiKey,
    model: process.env.AI_MODEL?.trim() || DEFAULT_AI_MODEL,
    userLimit: Math.floor(positiveNumber(process.env.AI_DAILY_REQUESTS_PER_USER, 5)),
    budgetUsd: positiveNumber(process.env.AI_DAILY_BUDGET_USD, 5),
  };
}

export function aiDay(date: Date = new Date()) {
  return localDay(AI_DAY_TIMEZONE, date);
}
