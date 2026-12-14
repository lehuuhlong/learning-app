import { describe, expect, it } from "vitest";

import { ADMIN_TYPES, adminPath, editableFields, fieldValue, parseField, publicPath, type FieldDef } from "./content-types";
import { checkEditedRow } from "./qa";

const field = (kind: FieldDef["kind"]): FieldDef => ({ name: "x", label: "Trường", kind });

describe("form values", () => {
  it("round-trips lines and JSON", () => {
    expect(parseField(field("lines"), fieldValue("lines", ["noun", "verb-1"]))).toEqual(["noun", "verb-1"]);
    const examples = [{ ja: "{食|た}べる", vi: "ăn" }];
    expect(parseField(field("json"), fieldValue("json", examples))).toEqual(examples);
    expect(fieldValue("json", null)).toBe("null");
    expect(parseField(field("json"), "null")).toBeNull();
  });

  it("cleans text and rejects bad input", () => {
    expect(parseField(field("text"), "  ăn ")).toBe("ăn");
    expect(parseField(field("textarea"), "a\r\nb\n")).toBe("a\nb");
    expect(parseField(field("lines"), " a \n\n b ")).toEqual(["a", "b"]);
    expect(() => parseField(field("json"), "[{oops")).toThrow("Trường: JSON không hợp lệ.");
    expect(() => parseField(field("number"), "1.5")).toThrow("phải là số nguyên");
    expect(parseField(field("number"), "2")).toBe(2);
  });
});

describe("paths and fields", () => {
  it("builds CMS and public paths", () => {
    expect(adminPath("questions", "mock:n5:1")).toBe("/admin/content/questions/mock%3An5%3A1");
    expect(publicPath("kanji", { character: "食" })).toBe("/kanji/%E9%A3%9F");
    expect(publicPath("passages", { slug: "a", kind: "listening", format: "task" })).toBe("/listening/a");
    expect(publicPath("questions", { key: "x" })).toBeNull();
  });

  it("keeps a reading passage's tokenized body out of the form", () => {
    const names = (kind: string) => editableFields("passages", { kind }).map((f) => f.name);
    expect(names("reading")).not.toContain("body");
    expect(names("listening")).toContain("body");
    expect(editableFields("words", {})).toBe(ADMIN_TYPES.words.fields);
  });
});

describe("checkEditedRow", () => {
  const word = {
    slug: "taberu",
    headword: "食べる",
    reading: "たべる",
    pos: ["verb-2"],
    meaning_vi: "ăn",
    han_viet: "THỰC",
    senses: [],
    examples: [{ ja: "パンを{食|た}べます。", vi: "Tôi ăn bánh mì." }],
    topics: [],
  };

  it("passes a good word and catches a bad reading", () => {
    expect(checkEditedRow("words", word).errors).toEqual([]);
    expect(checkEditedRow("words", { ...word, reading: "taberu" }).errors.join()).toContain("không phải kana");
  });

  it("reports schema problems instead of throwing", () => {
    const r = checkEditedRow("words", { ...word, examples: [{ ja: "x" }] });
    expect(r.errors[0]).toMatch(/^examples\.0\.vi/);
  });

  it("checks listening lines and question answers", () => {
    const passage = { kind: "listening", title: "T", translation_vi: "Bản dịch đầy đủ của bài nghe.", body: [{ speaker: "女", voice: "female", text: "{食|た}べます" }] };
    expect(checkEditedRow("passages", passage).errors).toEqual([]);
    expect(checkEditedRow("passages", { ...passage, body: [{ speaker: "女", voice: "robot", text: "x" }] }).errors.length).toBeGreaterThan(0);
    const q = { key: "k", mondai_type: "grammar_form", stem: "これ（　）ペンです。", options: ["は", "を"], answer: 3, explanation_vi: "Dùng は để nêu chủ đề." };
    expect(checkEditedRow("questions", q).errors.length).toBeGreaterThan(0);
    expect(checkEditedRow("questions", { ...q, answer: 0 }).errors).toEqual([]);
  });
});
