"use client";

import { LogIn, Send, Sparkles, Square, Trash2 } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";

import { RichText } from "@/components/content/rich-text";
import { Button, buttonVariants } from "@/components/ui/button";
import { clearAiThread } from "@/lib/ai/actions";
import {
  AI_QUESTION_MAX,
  type AiContext,
  type AiContextType,
  type AiTurn,
  type AskErrorCode,
  type AskEvent,
  askErrorMessage,
  REFUSAL_MESSAGE,
} from "@/lib/ai/protocol";
import { cn } from "@/lib/utils";

const SUGGESTIONS: Record<AiContextType, string[]> = {
  grammar: [
    "Cho mình thêm 3 ví dụ đơn giản",
    "Mẫu này khác mẫu dễ nhầm thế nào?",
    "Người học hay mắc lỗi gì với mẫu này?",
  ],
  word: ["Đặt 3 câu ví dụ với từ này", "Từ này khác từ gần nghĩa thế nào?", "Có mẹo nào để nhớ từ này không?"],
  kanji: ["Mẹo nhớ chữ này", "Khi nào đọc âm On, khi nào đọc âm Kun?", "Những từ thông dụng có chữ này"],
  passage: ["Tóm tắt nội dung bài", "Giải thích câu khó nhất trong bài", "Có mẫu ngữ pháp nào đáng chú ý?"],
};

type Pending = { question: string; answer: string };

type Props = {
  context: AiContext;
  itemLabel: string;
  enabled: boolean;
  signedIn: boolean;
  loginHref: Route;
  initialTurns: AiTurn[];
  initialUsed: number;
  limit: number;
};

function TurnView({ question, answer, streaming }: { question: string; answer: string; streaming?: boolean }) {
  return (
    <div className="grid gap-3">
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary/10 px-4 py-2 text-sm whitespace-pre-wrap">
        {question}
      </p>
      <div className="flex gap-3" aria-busy={streaming || undefined}>
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden>
          <Sparkles className="size-4" />
        </span>
        {answer ? (
          <RichText source={answer} className="min-w-0 flex-1 gap-2 text-[0.95rem]" />
        ) : (
          <p className="animate-pulse text-sm text-muted-foreground">Đang suy nghĩ…</p>
        )}
      </div>
    </div>
  );
}

export function AskAiPanel({ context, itemLabel, enabled, signedIn, loginHref, initialTurns, initialUsed, limit }: Props) {
  const inputId = useId();
  const [turns, setTurns] = useState(initialTurns);
  const [used, setUsed] = useState(initialUsed);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [clearing, startClearing] = useTransition();
  const abortRef = useRef<AbortController | null>(null);
  const localId = useRef(0);

  const remaining = Math.max(0, limit - used);
  const canAsk = enabled && signedIn && !pending && remaining > 0;

  function addTurn(question: string, answer: string) {
    localId.current -= 1;
    const id = localId.current;
    setTurns((t) => [...t, { id, question, answer }]);
  }

  function failWith(code: AskErrorCode, question: string) {
    setError(askErrorMessage(code));
    setInput(question);
    if (code === "user_limit") setUsed(limit);
  }

  async function ask(raw: string) {
    const question = raw.trim().slice(0, AI_QUESTION_MAX);
    if (!question || !canAsk) return;
    setError(null);
    setInput("");
    setPending({ question, answer: "" });
    setAnnounce("Đang trả lời…");

    const controller = new AbortController();
    abortRef.current = controller;
    let answer = "";
    let ended = false;

    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context, question }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: AskErrorCode } | null;
        failWith(data?.error ?? "upstream", question);
        return;
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let nl = buffer.indexOf("\n");
        while (nl >= 0) {
          const line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          nl = buffer.indexOf("\n");
          if (!line) continue;
          const event = JSON.parse(line) as AskEvent;
          switch (event.type) {
            case "start":
              setUsed(event.used);
              break;
            case "delta":
              answer += event.text;
              setPending({ question, answer });
              break;
            case "done":
              ended = true;
              addTurn(question, event.truncated ? `${answer}\n\n*(Câu trả lời dài nên đã bị cắt bớt.)*` : answer);
              setAnnounce("Đã có câu trả lời.");
              break;
            case "refusal":
              ended = true;
              setUsed((u) => Math.max(0, u - 1));
              setError(REFUSAL_MESSAGE);
              break;
            case "error":
              ended = true;
              setUsed((u) => Math.max(0, u - 1));
              failWith(event.code, question);
              break;
          }
        }
      }
      if (!ended) failWith("upstream", question);
    } catch {
      if (controller.signal.aborted) {
        if (answer) addTurn(question, `${answer}\n\n*(Đã dừng.)*`);
        setAnnounce("Đã dừng.");
      } else {
        failWith("upstream", question);
      }
    } finally {
      abortRef.current = null;
      setPending(null);
    }
  }

  function clear() {
    startClearing(async () => {
      const { ok } = await clearAiThread(context);
      if (ok) setTurns([]);
      else setError("Chưa xoá được. Vui lòng thử lại.");
    });
  }

  const savedTurns = turns.filter((t) => t.id > 0).length > 0;

  return (
    <section aria-labelledby={`${inputId}-title`} className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id={`${inputId}-title`} className="flex items-center gap-2 text-xl font-semibold">
          <Sparkles className="size-5 text-primary" aria-hidden /> Hỏi AI
        </h2>
        {turns.length > 0 && !pending && (
          <Button variant="ghost" size="sm" onClick={clear} disabled={clearing || !savedTurns}>
            <Trash2 aria-hidden /> Xoá cuộc trò chuyện
          </Button>
        )}
      </div>

      <div className="grid gap-5 rounded-3xl border bg-card p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">
          {enabled
            ? `Thắc mắc về “${itemLabel}”? Hỏi trợ lý AI bằng tiếng Việt. Câu trả lời do AI tạo nên có thể chưa chính xác, hãy đối chiếu với bài học.`
            : "Trợ lý AI chưa được bật trên trang này."}
        </p>

        {turns.map((t) => (
          <TurnView key={t.id} question={t.question} answer={t.answer} />
        ))}
        {pending && <TurnView question={pending.question} answer={pending.answer} streaming />}

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        {enabled && !signedIn && (
          <Link href={loginHref} className={cn(buttonVariants({ size: "lg" }), "justify-self-start")}>
            <LogIn aria-hidden /> Đăng nhập để hỏi AI
          </Link>
        )}

        {enabled && signedIn && (
          <>
            {turns.length === 0 && !pending && remaining > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Gợi ý câu hỏi">
                {SUGGESTIONS[context.type].map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => ask(s)}
                      className="rounded-full border px-3 py-1.5 text-sm hover:border-primary/40 hover:bg-muted"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
            >
              <label htmlFor={inputId} className="sr-only">
                Câu hỏi của bạn
              </label>
              <textarea
                id={inputId}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends; Shift+Enter adds a line. Never send while an IME is composing.
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void ask(input);
                  }
                }}
                rows={2}
                maxLength={AI_QUESTION_MAX}
                disabled={remaining <= 0}
                placeholder={remaining > 0 ? "Nhập câu hỏi…" : "Bạn đã dùng hết lượt hỏi hôm nay."}
                className="w-full resize-y rounded-xl border bg-transparent p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  Còn {remaining}/{limit} lượt hôm nay · Enter để gửi, Shift+Enter để xuống dòng
                </span>
                {pending ? (
                  <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>
                    <Square aria-hidden /> Dừng
                  </Button>
                ) : (
                  <Button type="submit" disabled={!canAsk || !input.trim()}>
                    <Send aria-hidden /> Gửi
                  </Button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
