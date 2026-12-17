"use client";

import { useActionState } from "react";

import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useBrowserValue } from "@/lib/hooks/browser";
import type { JlptLevel } from "@/lib/levels";
import { completeOnboarding, type ProfileFormState } from "@/lib/profile/actions";

import { LevelPicker } from "./level-picker";

const PACES = [
  { value: 5, label: "Nhẹ nhàng", hint: "5 thẻ mới/ngày · khoảng 10 phút" },
  { value: 10, label: "Đều đặn", hint: "10 thẻ mới/ngày · khoảng 15 phút" },
  { value: 20, label: "Tăng tốc", hint: "20 thẻ mới/ngày · khoảng 30 phút" },
];

export function OnboardingForm({ displayName, level }: { displayName: string; level: JlptLevel }) {
  const [state, action] = useActionState<ProfileFormState, FormData>(completeOnboarding, {});
  const timezone = useBrowserValue(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh",
    "Asia/Ho_Chi_Minh",
  );

  return (
    <form action={action} className="grid gap-6">
      <FormAlert error={state.error} />
      <input type="hidden" name="timezone" value={timezone} />
      <Field id="displayName" name="displayName" label="Bạn muốn được gọi là gì?" defaultValue={displayName} maxLength={40} required />
      <LevelPicker name="targetLevel" defaultValue={level} />
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Nhịp học mỗi ngày</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {PACES.map((p) => (
            <label
              key={p.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-3 transition-colors hover:bg-accent/40 has-checked:border-primary has-checked:bg-secondary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" name="dailyNewCards" value={p.value} defaultChecked={p.value === 10} className="mt-1 accent-primary" />
              <span className="grid">
                <span className="font-semibold">{p.label}</span>
                <span className="text-xs text-muted-foreground">{p.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <SubmitButton size="xl" pendingText="Đang lưu…">
        Bắt đầu học
      </SubmitButton>
    </form>
  );
}
