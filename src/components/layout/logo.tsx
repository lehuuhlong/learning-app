import Link from "next/link";

import { CHO_STROKES } from "@/lib/brand";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Brand mark: 長 ("long") drawn from its strokes on a vermilion seal, then the wordmark. */
export function Logo({ className, href = "/" }: { className?: string; href?: "/" | "/today" }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span aria-hidden className="grid size-8 place-items-center rounded-md bg-shu shadow-sm">
        <svg viewBox="0 0 109 109" className="size-6" fill="none">
          {CHO_STROKES.map((d) => (
            <path key={d} d={d} stroke="white" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
      </span>
      <span className="text-lg">{site.name}</span>
    </Link>
  );
}
