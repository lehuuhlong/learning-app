import { describe, expect, it } from "vitest";

import { suggestEmailFix } from "./email-typo";

describe("suggestEmailFix", () => {
  it.each([
    ["an@gmai.com", "an@gmail.com"],
    ["an@gmial.com", "an@gmail.com"],
    ["an@gnail.com", "an@gmail.com"],
    ["an@gmaill.com", "an@gmail.com"],
    ["an@gmail.con", "an@gmail.com"],
    ["an@gmail.co", "an@gmail.com"],
    ["an@gmailcom", "an@gmail.com"],
    ["an@yahooo.com", "an@yahoo.com"],
    ["an@yahoo.com.v", "an@yahoo.com.vn"],
    ["an@hotmial.com", "an@hotmail.com"],
    ["an@outlok.com", "an@outlook.com"],
    ["an@icloud.co", "an@icloud.com"],
  ])("suggests a fix for %s", (input, expected) => {
    expect(suggestEmailFix(input)).toBe(expected);
  });

  it("keeps the local part as typed and ignores case and spaces in the domain", () => {
    expect(suggestEmailFix("  Minh.Anh+jp@GMAI.COM ")).toBe("Minh.Anh+jp@gmail.com");
  });

  it.each([
    "an@gmail.com",
    "an@yahoo.com.vn",
    "an@mail.com",
    "an@ymail.com",
    "an@live.com",
    "an@email.com",
    "an@hotmail.it",
    "an@yahoo.co.in",
    "an@company.vn",
    "an@student.hust.edu.vn",
    "an@gmail",
    "not-an-email",
    "",
    "@gmai.com",
    "an@",
  ])("leaves %s alone", (input) => {
    expect(suggestEmailFix(input)).toBeNull();
  });
});
