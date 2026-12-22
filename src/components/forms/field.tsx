import type { ComponentProps, ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { PasswordInput } from "./password-input";

export function Field({
  label,
  hint,
  id,
  aside,
  type,
  ...props
}: ComponentProps<typeof Input> & { label: string; hint?: string; id: string; aside?: ReactNode }) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      {type === "password" ? (
        <PasswordInput id={id} aria-describedby={hintId} {...props} />
      ) : (
        <Input id={id} type={type} aria-describedby={hintId} {...props} />
      )}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
