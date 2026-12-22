import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readWordTopics } from "./extras";

describe("readWordTopics", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "topics-"));
  });
  afterEach(() => rmSync(dir, { recursive: true }));
  const write = (text: string) => writeFileSync(path.join(dir, "N4.topics.txt"), text);

  it("reads topics by word and reading, skipping comments and blank lines", () => {
    write("# note\n\n林|はやし ;; nature\n森|もり ;; nature, places\n");
    expect([...readWordTopics("N4", dir)]).toEqual([
      ["林|はやし", ["nature"]],
      ["森|もり", ["nature", "places"]],
    ]);
  });

  it("is empty when the level has no file", () => {
    expect(readWordTopics("N4", dir).size).toBe(0);
  });

  it("names the line of an unknown topic or a missing reading", () => {
    write("林|はやし ;; forest\n");
    expect(() => readWordTopics("N4", dir)).toThrow('N4.topics.txt:1: chủ đề lạ "forest"');
    write("林 ;; nature\n");
    expect(() => readWordTopics("N4", dir)).toThrow("thiếu headword|reading");
  });
});
