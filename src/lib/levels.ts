import type { Database } from "@/lib/supabase/database.types";

export type JlptLevel = Database["public"]["Enums"]["jlpt_level"];

export const LEVELS: readonly JlptLevel[] = ["N5", "N4", "N3", "N2", "N1"] as const;

export const LEVEL_INFO: Record<JlptLevel, { label: string; summary: string; color: string }> = {
  N5: { label: "N5", summary: "Nhập môn: chữ kana, câu cơ bản, khoảng 800 từ", color: "bg-level-n5" },
  N4: { label: "N4", summary: "Sơ cấp: hội thoại hằng ngày, khoảng 1.500 từ", color: "bg-level-n4" },
  N3: { label: "N3", summary: "Trung cấp: đọc báo đơn giản, khoảng 3.700 từ", color: "bg-level-n3" },
  N2: { label: "N2", summary: "Trung cao cấp: công việc, báo chí, khoảng 6.000 từ", color: "bg-level-n2" },
  N1: { label: "N1", summary: "Cao cấp: văn bản trừu tượng, khoảng 10.000 từ", color: "bg-level-n1" },
};

export function isLevel(value: unknown): value is JlptLevel {
  return typeof value === "string" && (LEVELS as readonly string[]).includes(value);
}

export function parseLevel(value: string | string[] | undefined): JlptLevel | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const upper = raw?.toUpperCase();
  return isLevel(upper) ? upper : undefined;
}
