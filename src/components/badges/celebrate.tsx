"use client";

import { Award } from "lucide-react";
import { toast } from "sonner";

import type { EarnedBadge } from "@/lib/badges";

/** One toast per badge a server action reports as just earned. */
export function celebrateBadges(badges: readonly EarnedBadge[] | undefined) {
  for (const badge of badges ?? []) {
    toast.success(`Huy hiệu mới: ${badge.name}`, {
      id: `badge-${badge.key}`,
      description: badge.description,
      icon: <Award className="size-4 text-shu" aria-hidden />,
      duration: 6000,
    });
  }
}
