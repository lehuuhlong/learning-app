import type { Route } from "next";
import { connection } from "next/server";

import { aiConfig } from "@/lib/ai/config";
import type { AiContext } from "@/lib/ai/protocol";
import { getAiRequestsToday, getAiThread } from "@/lib/dal/ai";
import { getSessionUser } from "@/lib/dal/auth";

import { AskAiPanel } from "./ask-ai-panel";

/**
 * "Hỏi AI" for one item. Reads the session and the server's AI settings at request time, so
 * render it inside <Suspense>.
 */
export async function AskAiSlot({ context, itemLabel, next }: { context: AiContext; itemLabel: string; next: string }) {
  // The API key can be added without a rebuild: never bake the "disabled" state into a prerender.
  await connection();
  const config = aiConfig();
  const user = config.enabled ? await getSessionUser() : null;
  const [turns, used] = user
    ? await Promise.all([getAiThread(user.id, context), getAiRequestsToday(user.id)])
    : [[], 0];

  return (
    <AskAiPanel
      context={context}
      itemLabel={itemLabel}
      enabled={config.enabled}
      signedIn={Boolean(user)}
      loginHref={`/login?next=${encodeURIComponent(next)}` as Route}
      initialTurns={turns}
      initialUsed={used}
      limit={config.userLimit}
    />
  );
}

export function AskAiSkeleton() {
  return <div className="h-48 animate-pulse rounded-3xl bg-muted" aria-hidden />;
}
