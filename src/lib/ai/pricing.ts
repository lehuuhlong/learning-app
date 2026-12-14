/**
 * Cost estimate for the site-wide daily budget. Prices are USD per million tokens from the
 * Claude API price list; update them when prices change. An unknown model is priced high on
 * purpose so a misconfigured AI_MODEL cannot run past the budget unnoticed.
 */
type Price = { input: number; output: number; cacheRead: number };

const PRICES: Record<string, Price> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2 },
};
const UNKNOWN: Price = { input: 10, output: 50, cacheRead: 1 };
/** Writing a 5-minute cache entry costs 1.25× the input price. */
const CACHE_WRITE_FACTOR = 1.25;

export type TokenUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

export function priceFor(model: string): Price {
  return PRICES[model] ?? UNKNOWN;
}

export function estimateCostUsd(usage: TokenUsage, model: string): number {
  const p = priceFor(model);
  const write = usage.cache_creation_input_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  const dollars =
    usage.input_tokens * p.input +
    write * p.input * CACHE_WRITE_FACTOR +
    read * p.cacheRead +
    usage.output_tokens * p.output;
  return dollars / 1_000_000;
}

type Attempt = TokenUsage & { type: string; model?: string | null };

/**
 * Total over every attempt of one request. With server-side fallbacks, `usage.iterations` lists
 * each attempt (the declined one on the requested model, then the fallback model's); the top-level
 * usage covers only the attempt that produced the message.
 */
export function messageCostUsd(
  usage: TokenUsage & { iterations?: Attempt[] | null },
  requestedModel: string,
  servedModel: string,
): { costUsd: number; inputTokens: number; outputTokens: number } {
  const attempts = usage.iterations?.filter((a) => a.type === "message" || a.type === "fallback_message");
  if (!attempts?.length) {
    return {
      costUsd: estimateCostUsd(usage, servedModel),
      inputTokens: totalInput(usage),
      outputTokens: usage.output_tokens,
    };
  }
  let costUsd = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  for (const a of attempts) {
    costUsd += estimateCostUsd(a, a.model ?? (a.type === "fallback_message" ? servedModel : requestedModel));
    inputTokens += totalInput(a);
    outputTokens += a.output_tokens;
  }
  return { costUsd, inputTokens, outputTokens };
}

function totalInput(u: TokenUsage) {
  return u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
}
