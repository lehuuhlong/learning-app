import {
  BookOpen,
  BookText,
  Brain,
  ClipboardCheck,
  Flame,
  Footprints,
  Gamepad2,
  Headphones,
  NotebookPen,
  Repeat,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import type { BadgeIcon as Icon } from "@/lib/badges";
import { cn } from "@/lib/utils";

const ICONS: Record<Exclude<Icon, "kanji">, LucideIcon> = {
  footprints: Footprints,
  flame: Flame,
  repeat: Repeat,
  book: BookOpen,
  brain: Brain,
  grammar: NotebookPen,
  reading: BookText,
  listening: Headphones,
  exam: ClipboardCheck,
  trophy: Trophy,
  game: Gamepad2,
  star: Star,
};

/** A badge's symbol; kanji badges use the character 字 rather than a pictogram. */
export function BadgeIcon({ icon, className }: { icon: Icon; className?: string }) {
  if (icon === "kanji") {
    return (
      <span aria-hidden className={cn("jp grid place-items-center leading-none font-bold", className)}>
        字
      </span>
    );
  }
  const Component = ICONS[icon];
  return <Component aria-hidden className={className} />;
}
