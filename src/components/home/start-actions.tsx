import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { getCurrentUser } from "@/lib/dal/auth";
import { cn } from "@/lib/utils";

const heroButton =
  "inline-flex h-12 items-center gap-2 rounded-md px-6 font-semibold outline-none focus-visible:ring-4 [&_svg]:size-5";
const heroPrimary = cn(heroButton, "bg-glow text-ink hover:bg-[#ffd27a] focus-visible:ring-paper");
const heroSecondary = cn(heroButton, "border-2 border-paper/70 text-paper hover:bg-paper/10 focus-visible:ring-glow");

/**
 * Hero actions, on the festival sky. The guest version is the prerendered fallback; a signed-in
 * learner gets a way back to today's study instead of a sign-up button. Both keep the same shape
 * so nothing shifts.
 */
export function GuestHeroActions() {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <Link href="/games" className={heroPrimary}>
          Vào phố trò chơi
        </Link>
        <Link href="/register" className={heroSecondary}>
          Tạo tài khoản miễn phí
        </Link>
      </div>
      {/* The header hides its sign-in link on phones, so returning learners find it here. */}
      <p className="text-sm text-paper/90 sm:hidden">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-medium text-glow underline underline-offset-4">
          {t.common.signIn}
        </Link>
      </p>
    </div>
  );
}

export async function HeroActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestHeroActions />;
  const name = user.profile.display_name ?? user.email?.split("@")[0] ?? "bạn";
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <Link href="/today" className={heroPrimary}>
          Vào học hôm nay <ArrowRight aria-hidden />
        </Link>
        <Link href="/games" className={heroSecondary}>
          Vào phố trò chơi
        </Link>
      </div>
      <p className="text-sm text-paper/90 sm:hidden">Chào {name}, hôm nay mình học tiếp nhé.</p>
    </div>
  );
}

const bandButton = "dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80";

export function GuestBandAction({ className }: { className?: string }) {
  return (
    <Button asChild size="xl" variant="secondary" className={cn(bandButton, className)}>
      <Link href="/register">
        {t.common.startFree} <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}

/** Call to action on the closing band. */
export async function BandAction({ className }: { className?: string }) {
  const user = await getCurrentUser();
  if (!user) return <GuestBandAction className={className} />;
  return (
    <Button asChild size="xl" variant="secondary" className={cn(bandButton, className)}>
      <Link href="/today">
        Vào học hôm nay <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}
