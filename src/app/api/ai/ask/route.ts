import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import { aiConfig, aiDay } from "@/lib/ai/config";
import { messageCostUsd } from "@/lib/ai/pricing";
import { buildItemContext, TUTOR_SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { AI_CONTEXT_TYPES, AI_QUESTION_MAX, type AskErrorCode, type AskEvent } from "@/lib/ai/protocol";
import { getAiThread } from "@/lib/dal/ai";
import { getSessionUser } from "@/lib/dal/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

/** Answers are short; the cap bounds the cost of one question (thinking counts toward it). */
const MAX_OUTPUT_TOKENS = 8000;
/** Earlier questions about the same item sent along, so follow-ups make sense. */
const HISTORY_TURNS = 3;

const bodySchema = z.object({
  context: z.object({ type: z.enum(AI_CONTEXT_TYPES), key: z.string().min(1).max(100) }),
  question: z.string().trim().min(1).max(AI_QUESTION_MAX),
});

function fail(code: AskErrorCode, status: number) {
  return Response.json({ error: code }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Only the site's own pages may spend a learner's quota (the session cookie rides along). */
function isSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

function errorCode(err: unknown): AskErrorCode {
  if (err instanceof Anthropic.RateLimitError) return "busy";
  if (err instanceof Anthropic.APIError && (err.status === 529 || err.status === 503)) return "busy";
  return "upstream";
}

export async function POST(request: Request) {
  const config = aiConfig();
  if (!config.apiKey) return fail("disabled", 503);
  if (!isSameOrigin(request)) return fail("forbidden", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("invalid", 415);

  const user = await getSessionUser();
  if (!user) return fail("unauthorized", 401);

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail("invalid", 400);
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return fail("invalid", 400);
  const { context, question } = parsed.data;

  const item = await buildItemContext(context);
  if (!item) return fail("not_found", 404);

  // Count the question before calling the model; give it back if no answer comes.
  const day = aiDay();
  const admin = createAdminClient();
  const { data: reserved, error: reserveError } = await admin.rpc("ai_reserve_request", {
    p_user_id: user.id,
    p_day: day,
    p_user_limit: config.userLimit,
    p_daily_budget_usd: config.budgetUsd,
  });
  if (reserveError) return fail("upstream", 500);
  if (reserved === "user_limit") return fail("user_limit", 429);
  if (reserved === "budget") return fail("budget", 429);
  const release = async () => {
    await admin.rpc("ai_release_request", { p_user_id: user.id, p_day: day });
  };

  const [history, usage] = await Promise.all([
    getAiThread(user.id, context, HISTORY_TURNS).catch(() => []),
    admin.from("ai_usage").select("requests").eq("user_id", user.id).eq("day", day).maybeSingle(),
  ]);
  const used = usage.data?.requests ?? 1;

  const messages: Anthropic.Beta.BetaMessageParam[] = history.flatMap((t) => [
    { role: "user" as const, content: t.question },
    { role: "assistant" as const, content: t.answer },
  ]);
  messages.push({ role: "user", content: question });

  const client = new Anthropic({ apiKey: config.apiKey });
  const stream = client.beta.messages.stream(
    {
      model: config.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      thinking: { type: "adaptive" },
      // Short tutoring answers: enough reasoning to be accurate without long waits.
      output_config: { effort: "medium" },
      // If the model declines for policy reasons, the API retries on its default fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        // Same for every request: cached across all items and learners.
        { type: "text", text: TUTOR_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
        // Same for every question about this item: follow-ups reuse it.
        { type: "text", text: item.text, cache_control: { type: "ephemeral" } },
      ],
      messages,
    },
    { signal: request.signal },
  );

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AskEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The reader has gone away.
        }
      };
      send({ type: "start", used, limit: config.userLimit });

      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ type: "delta", text: event.delta.text });
          }
        }
        const message = await stream.finalMessage();

        if (message.stop_reason === "refusal") {
          // Declined (by the requested model and any fallback). Partial text must be discarded.
          await release();
          send({ type: "refusal" });
          return;
        }

        const answer = message.content
          .flatMap((block) => (block.type === "text" ? [block.text] : []))
          .join("")
          .trim();
        if (!answer) {
          await release();
          send({ type: "error", code: "upstream" });
          return;
        }

        const cost = messageCostUsd(message.usage, config.model, message.model);
        const { error: recordError } = await admin.rpc("ai_record_answer", {
          p_user_id: user.id,
          p_day: day,
          p_context_type: context.type,
          p_context_key: context.key,
          p_question: question,
          p_answer: answer,
          p_input_tokens: cost.inputTokens,
          p_output_tokens: cost.outputTokens,
          p_cost_usd: Number(cost.costUsd.toFixed(6)),
        });
        if (recordError) console.error("[ai/ask] could not record answer:", recordError.code);
        send({ type: "done", truncated: message.stop_reason === "max_tokens" });
      } catch (err) {
        // A learner who stops the answer or leaves the page keeps the question counted; tokens
        // were spent. Anything else is our failure, so the question is given back.
        if (!request.signal.aborted) {
          console.error("[ai/ask] model call failed:", err instanceof Anthropic.APIError ? err.status : err);
          await release();
          send({ type: "error", code: errorCode(err) });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed by a cancelled reader.
        }
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
