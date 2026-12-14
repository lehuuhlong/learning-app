export const site = {
  name: "Longtime",
  tagline: "Học tiếng Nhật bền bỉ, từ N5 đến N1",
  description:
    "Longtime giúp người Việt học tiếng Nhật và luyện thi JLPT từ N5 đến N1: từ vựng và kanji ôn tập ngắt quãng, ngữ pháp, đọc hiểu, nghe hiểu và đề thi thử. Miễn phí.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "vi_VN",
  /** Shown on the privacy and terms pages when set. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
} as const;
