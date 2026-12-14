import { Furigana } from "@/components/japanese/furigana";
import { cn } from "@/lib/utils";

const TOKEN = /(（　）|＿＿＿|★)/;

/**
 * A question prompt with its blanks drawn as boxes: "（　）" is a fill-in blank, "＿＿＿" a
 * sentence-order slot and "★" the slot being asked. `fill` puts text into the slots in order
 * (to show the solved sentence) and `blank` fills the "（　）" blank.
 */
export function QuestionStem({
  stem,
  fill,
  blank,
  className,
}: {
  stem: string;
  fill?: string[];
  /** Text shown in the "（　）" blank once the question is answered. */
  blank?: string;
  className?: string;
}) {
  const parts = stem.split(TOKEN).filter(Boolean);
  // Index of each slot among the slots, so `fill` lines up with them.
  const slotIndex = parts.map((_, i) => parts.slice(0, i).filter((p) => p === "＿＿＿" || p === "★").length);
  return (
    <p className={cn("text-lg leading-[2.4]", className)}>
      {parts.map((part, i) => {
        if (part === "（　）") {
          if (blank) {
            return (
              <span key={i} className="mx-1 rounded-md bg-success/15 px-1.5 py-0.5 font-medium text-success">
                <Furigana text={blank} />
              </span>
            );
          }
          return (
            <span key={i} role="img" aria-label="chỗ trống" className="mx-1 inline-block h-7 w-16 translate-y-1 rounded-md border-2 border-dashed border-primary/40 align-baseline" />
          );
        }
        if (part === "＿＿＿" || part === "★") {
          const text = fill?.[slotIndex[i]!];
          const star = part === "★";
          return (
            <span
              key={i}
              {...(text ? {} : { role: "img", "aria-label": star ? "ô ngôi sao" : "ô trống" })}
              className={cn(
                "mx-1 inline-flex min-w-14 translate-y-0.5 items-end justify-center border-b-2 px-1 align-baseline leading-normal",
                star ? "border-shu text-shu" : "border-foreground/40",
              )}
            >
              {text ? <Furigana text={text} /> : star ? "★" : " "}
            </span>
          );
        }
        return <Furigana key={i} text={part} />;
      })}
    </p>
  );
}
