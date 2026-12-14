import Link from "next/link";

import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Brand mark: 長 ("long") in a vermilion seal, followed by the wordmark. */
export function Logo({ className, href = "/" }: { className?: string; href?: "/" | "/today" }) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}
      aria-label={`${site.name}, về trang chủ`}
    >
      <span
        aria-hidden
        lang="ja"
        className="grid size-8 place-items-center rounded-md bg-shu text-lg leading-none text-white shadow-sm"
      >
        長
      </span>
      <span className="text-lg">{site.name}</span>
    </Link>
  );
}
