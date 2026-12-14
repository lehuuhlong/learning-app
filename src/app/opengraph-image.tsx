import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { BRAND, BrandMark } from "@/lib/brand";
import { site } from "@/lib/site";

export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Vendored (SIL OFL, see assets/fonts/OFL.txt): the renderer's built-in font has no Vietnamese
// diacritics, and fetching one at build time would make the build depend on the network.
const fonts = Promise.all(
  (["Regular", "Bold"] as const).map(async (w) => ({
    name: "Be Vietnam Pro",
    data: await readFile(join(process.cwd(), "assets/fonts", `BeVietnamPro-${w}.ttf`)),
    weight: w === "Bold" ? (700 as const) : (400 as const),
    style: "normal" as const,
  })),
);

const TOPICS = ["Từ vựng", "Kanji", "Ngữ pháp", "Đọc hiểu", "Nghe hiểu", "Thi thử JLPT"];

/** The link preview for every page that does not set its own. */
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: BRAND.paper,
          color: BRAND.ink,
          fontFamily: "Be Vietnam Pro",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <BrandMark size={112} />
          <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: -1.5 }}>{site.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 700, lineHeight: 1.15, letterSpacing: -1.5 }}>
            <span>Học tiếng Nhật bền bỉ,</span>
            <span>
              từ <span style={{ color: BRAND.shu, margin: "0 16px" }}>N5</span> đến
              <span style={{ color: BRAND.shu, marginLeft: 16 }}>N1</span>
            </span>
          </div>
          <div style={{ fontSize: 30, color: "#4a4d5c", maxWidth: 960, lineHeight: 1.4 }}>
            Ôn tập ngắt quãng, giải thích bằng tiếng Việt. Miễn phí.
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {TOPICS.map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                fontSize: 26,
                padding: "10px 22px",
                borderRadius: 999,
                border: `2px solid ${t === "Thi thử JLPT" ? BRAND.shu : "#d9d3c4"}`,
                color: t === "Thi thử JLPT" ? BRAND.shu : BRAND.ink,
                background: "#ffffff",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: await fonts },
  );
}
