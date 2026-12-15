import { describe, expect, it } from "vitest";

import { CAPTCHA_FIELD, readCaptcha } from "./captcha";

function form(token?: string): FormData {
  const data = new FormData();
  data.set("email", "a@b.vn");
  if (token !== undefined) data.set(CAPTCHA_FIELD, token);
  return data;
}

describe("readCaptcha", () => {
  it("ignores the field when captcha is off", () => {
    expect(readCaptcha(form(), false)).toEqual({ ok: true });
    expect(readCaptcha(form("abc"), false)).toEqual({ ok: true });
  });

  it("passes the token on when captcha is on", () => {
    expect(readCaptcha(form(" abc "), true)).toEqual({ ok: true, token: "abc" });
  });

  it("fails when captcha is on and the widget sent nothing", () => {
    expect(readCaptcha(form(), true)).toEqual({ ok: false });
    expect(readCaptcha(form("  "), true)).toEqual({ ok: false });
  });
});
