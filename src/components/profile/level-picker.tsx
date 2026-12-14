import { LEVEL_INFO, LEVELS, type JlptLevel } from "@/lib/levels";

/** Radio cards for choosing a JLPT target level (works without JavaScript). */
export function LevelPicker({ name, defaultValue }: { name: string; defaultValue: JlptLevel }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Mục tiêu JLPT</legend>
      <div className="grid gap-2 sm:grid-cols-5">
        {LEVELS.map((level) => (
          <label
            key={level}
            className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-3 has-checked:border-primary has-checked:bg-primary/5 sm:flex-col"
          >
            <input type="radio" name={name} value={level} defaultChecked={level === defaultValue} className="mt-1 accent-primary sm:sr-only" />
            <span className="grid gap-1">
              <span className="font-semibold">{level}</span>
              <span className="text-xs text-muted-foreground">{LEVEL_INFO[level].summary}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
