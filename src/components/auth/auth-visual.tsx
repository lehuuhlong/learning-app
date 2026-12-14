import Image from "next/image";

import kyoto from "@/assets/auth/kyoto-yasaka.jpg";

/**
 * Photo panel of the auth pages: the Yasaka pagoda at dusk with the brand proverb set vertically
 * in the sky. Decorative, so hidden from assistive tech; the credit is repeated on /sources.
 */
export function AuthVisual() {
  return (
    <div
      aria-hidden
      className="relative isolate h-44 overflow-hidden rounded-3xl bg-[oklch(0.3_0.05_265)] sm:h-64 lg:h-full lg:rounded-[2rem]"
    >
      <Image
        src={kyoto}
        alt=""
        fill
        preload
        sizes="(min-width: 1280px) 54vw, (min-width: 1024px) 50vw, 100vw"
        className="-z-10 object-cover object-[50%_42%] motion-safe:animate-[auth-photo_2.4s_cubic-bezier(0.16,1,0.3,1)] lg:object-[50%_30%]"
      />
      {/* Indigo dusk from the top for the vertical proverb, deep ink at the foot for the caption. */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,oklch(0.22_0.06_265/0.55),transparent_38%,transparent_55%,oklch(0.16_0.04_265/0.9))]" />
      {/* Keeps the whole vertical proverb on indigo, including where it crosses the bright sunset band. */}
      <div className="absolute inset-y-0 left-0 -z-10 hidden w-56 bg-[linear-gradient(to_right,oklch(0.2_0.06_265/0.6),transparent)] [mask-image:linear-gradient(to_bottom,black_55%,transparent_70%)] lg:block" />

      <p
        lang="ja"
        className="absolute top-10 left-9 hidden text-[2.75rem] leading-none font-medium tracking-[0.18em] text-white [text-shadow:0_2px_18px_oklch(0.2_0.05_265/0.5)] [writing-mode:vertical-rl] motion-safe:animate-[auth-ink_1.6s_cubic-bezier(0.16,1,0.3,1)_0.35s_both] lg:block xl:text-5xl [&_rt]:text-[0.32em] [&_rt]:tracking-[0.1em] [&_rt]:text-white/80"
      >
        <ruby>
          継続<rt>けいぞく</rt>
        </ruby>
        は
        <ruby>
          力<rt>ちから</rt>
        </ruby>
        なり
      </p>

      <div className="absolute inset-x-0 bottom-0 grid gap-1 p-5 text-white sm:p-7 lg:gap-3 lg:p-10">
        <p className="flex items-baseline gap-3 text-base font-semibold sm:text-lg lg:text-3xl lg:tracking-tight">
          <span lang="ja" className="lg:hidden">
            継続は力なり
          </span>
          <span>Kiên trì là sức mạnh.</span>
        </p>
        <p className="hidden max-w-md text-pretty text-white/85 lg:block">
          Mỗi ngày một ít. Longtime nhắc bạn ôn đúng lúc, để những gì đã học ở lại thật lâu.
        </p>
        <p className="mt-1 hidden items-center gap-2 text-xs text-white/70 lg:mt-4 lg:flex">
          <span>Tháp Yasaka, Kyoto</span>
          <span className="size-1 rounded-full bg-white/50" />
          <span>Ảnh: Roméo A. trên Unsplash</span>
        </p>
      </div>
    </div>
  );
}
