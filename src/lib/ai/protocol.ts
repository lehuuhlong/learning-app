/**
 * Shared between the "Hỏi AI" route handler and the browser panel. The route answers with
 * newline-delimited JSON: one `AskEvent` per line.
 */
export const AI_CONTEXT_TYPES = ["grammar", "word", "kanji", "passage"] as const;
export type AiContextType = (typeof AI_CONTEXT_TYPES)[number];
export type AiContext = { type: AiContextType; key: string };

export const AI_QUESTION_MAX = 500;

export type AskErrorCode =
  | "disabled"
  | "unauthorized"
  | "forbidden"
  | "invalid"
  | "not_found"
  | "user_limit"
  | "budget"
  | "busy"
  | "upstream";

export type AskEvent =
  /** Sent first, once the request has been counted. */
  | { type: "start"; used: number; limit: number }
  | { type: "delta"; text: string }
  /** The answer is complete and saved. `truncated` when it hit the length cap. */
  | { type: "done"; truncated: boolean }
  /** The model declined; drop any partial text. The request is not counted. */
  | { type: "refusal" }
  /** The call failed. The request is not counted. */
  | { type: "error"; code: AskErrorCode };

export type AiTurn = { id: number; question: string; answer: string };

/** Pairs stored rows (question, answer, question, answer…) into turns, oldest first. */
export function pairTurns(rows: { id: number; role: string; content: string }[]): AiTurn[] {
  const turns: AiTurn[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const q = rows[i];
    const a = rows[i + 1];
    if (q?.role === "user" && a?.role === "assistant") {
      turns.push({ id: q.id, question: q.content, answer: a.content });
      i++;
    }
  }
  return turns;
}

const MESSAGES: Record<AskErrorCode, string> = {
  disabled: "Trợ lý AI chưa được bật trên trang này.",
  unauthorized: "Bạn cần đăng nhập để hỏi AI.",
  forbidden: "Yêu cầu không hợp lệ.",
  invalid: "Câu hỏi trống hoặc quá dài.",
  not_found: "Không tìm thấy nội dung để hỏi.",
  user_limit: "Bạn đã dùng hết lượt hỏi hôm nay. Lượt mới có từ 0 giờ (giờ Việt Nam).",
  budget: "Hôm nay trợ lý AI đã dùng hết hạn mức chung của hệ thống. Bạn quay lại vào ngày mai nhé.",
  busy: "Trợ lý AI đang quá tải. Bạn thử lại sau ít phút nhé. Lượt này không bị tính.",
  upstream: "Có lỗi khi gọi trợ lý AI. Lượt này không bị tính, bạn thử lại nhé.",
};

export function askErrorMessage(code: AskErrorCode): string {
  return MESSAGES[code] ?? MESSAGES.upstream;
}

export const REFUSAL_MESSAGE =
  "Mình không trả lời được câu hỏi này. Bạn hãy hỏi về tiếng Nhật, chẳng hạn cách dùng hoặc ví dụ của mục đang học nhé. Lượt này không bị tính.";
