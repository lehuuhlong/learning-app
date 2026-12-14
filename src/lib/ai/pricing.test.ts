import { describe, expect, it } from "vitest";

import { estimateCostUsd, messageCostUsd } from "./pricing";

describe("estimateCostUsd", () => {
  it("prices input, cache and output tokens", () => {
    const cost = estimateCostUsd(
      { input_tokens: 1_000_000, output_tokens: 100_000, cache_creation_input_tokens: 0, cache_read_input_tokens: 1_000_000 },
      "claude-opus-5-5",
    );
    expect(cost).toBeCloseTo(4 + 2 + 0.2, 6);
  });

  it("charges cache writes at 1.25x input", () => {
    expect(estimateCostUsd({ input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1_000_000 }, "claude-opus-5-5")).toBeCloseTo(5, 6);
  });

  it("prices unknown models high", () => {
    expect(estimateCostUsd({ input_tokens: 1_000_000, output_tokens: 0 }, "some-new-model")).toBe(10);
  });
});

describe("messageCostUsd", () => {
  it("uses top-level usage when there are no iterations", () => {
    const r = messageCostUsd({ input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 900 }, "claude-opus-5-5", "claude-opus-5-5");
    expect(r.inputTokens).toBe(1000);
    expect(r.outputTokens).toBe(50);
  });

  it("sums every attempt, pricing the fallback on its own model", () => {
    const r = messageCostUsd(
      {
        input_tokens: 1_000_000,
        output_tokens: 0,
        iterations: [
          { type: "message", input_tokens: 1_000_000, output_tokens: 0 },
          { type: "fallback_message", model: "claude-opus-4-8", input_tokens: 1_000_000, output_tokens: 0 },
        ],
      },
      "claude-opus-5-5",
      "claude-opus-4-8",
    );
    expect(r.costUsd).toBeCloseTo(4 + 5, 6);
    expect(r.inputTokens).toBe(2_000_000);
  });
});
