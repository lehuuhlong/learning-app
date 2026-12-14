"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/dal/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  itemType: z.enum(["word", "kanji", "grammar", "passage", "question"]),
  itemKey: z.string().min(1).max(100),
  message: z.string().trim().min(5, "Hãy mô tả lỗi ít nhất 5 ký tự.").max(1000),
});

export async function reportContent(input: z.input<typeof schema>): Promise<{ ok: boolean; error?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập để báo lỗi." };
  const supabase = await createClient();
  const { error } = await supabase.from("content_reports").insert({
    user_id: user.id,
    item_type: parsed.data.itemType,
    item_key: parsed.data.itemKey,
    message: parsed.data.message,
  });
  if (error) return { ok: false, error: "Không gửi được báo lỗi. Vui lòng thử lại." };
  return { ok: true };
}
