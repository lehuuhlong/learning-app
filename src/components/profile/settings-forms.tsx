"use client";

import { Volume2 } from "lucide-react";
import { useActionState, useState } from "react";

import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { speak, useSpeechSupported } from "@/components/japanese/speak-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { JlptLevel } from "@/lib/levels";
import { changePassword, deleteAccount, updateSettings, type ProfileFormState } from "@/lib/profile/actions";
import { COMMON_TIMEZONES, DAILY_GOALS, DELETE_CONFIRMATION, SPEECH_RATES } from "@/lib/profile/constants";

import { LevelPicker } from "./level-picker";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export type SettingsValues = {
  displayName: string;
  targetLevel: JlptLevel;
  dailyNewCards: number;
  dailyGoalMinutes: number;
  speechRate: number;
  timezone: string;
  showFurigana: boolean;
};

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t pt-6 first:border-t-0 first:pt-0">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, action] = useActionState<ProfileFormState, FormData>(updateSettings, {});
  const [rate, setRate] = useState(values.speechRate);
  const speechSupported = useSpeechSupported();
  const zones = COMMON_TIMEZONES.some((z) => z.value === values.timezone)
    ? COMMON_TIMEZONES
    : [{ value: values.timezone, label: values.timezone }, ...COMMON_TIMEZONES];
  const goals: readonly number[] = DAILY_GOALS.includes(values.dailyGoalMinutes as (typeof DAILY_GOALS)[number])
    ? DAILY_GOALS
    : [...DAILY_GOALS, values.dailyGoalMinutes].sort((a, b) => a - b);

  return (
    <form action={action} className="grid gap-6">
      <Section title="Hồ sơ">
        <Field id="displayName" name="displayName" label="Tên hiển thị" defaultValue={values.displayName} maxLength={40} required />
      </Section>

      <Section title="Mục tiêu học" description="Lộ trình học từ mới và kanji đi theo cấp độ mục tiêu.">
        <LevelPicker name="targetLevel" defaultValue={values.targetLevel} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="dailyNewCards"
            name="dailyNewCards"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            label="Thẻ mới mỗi ngày"
            hint="Mỗi thẻ mới thêm khoảng 10 lần ôn trong tháng đầu. 5–20 là vừa sức."
            defaultValue={values.dailyNewCards}
            required
          />
          <div className="grid content-start gap-1.5">
            <Label htmlFor="dailyGoalMinutes">Mục tiêu thời gian mỗi ngày</Label>
            <select id="dailyGoalMinutes" name="dailyGoalMinutes" defaultValue={values.dailyGoalMinutes} className={selectClass}>
              {goals.map((m) => (
                <option key={m} value={m}>
                  {m} phút
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title="Hiển thị và âm thanh">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="showFurigana" defaultChecked={values.showFurigana} className="mt-1 size-4 accent-primary" />
          <span className="grid">
            <span className="text-sm font-medium">Hiện furigana</span>
            <span className="text-xs text-muted-foreground">Cách đọc nhỏ phía trên chữ kanji trong bài đọc và ví dụ.</span>
          </span>
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Tốc độ đọc phát âm</legend>
          <div className="flex flex-wrap items-center gap-2">
            {SPEECH_RATES.map((r) => (
              <label
                key={r.value}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border bg-card px-4 text-sm transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:hover:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="speechRate"
                  value={r.value}
                  checked={rate === r.value}
                  onChange={() => setRate(r.value)}
                  className="sr-only"
                />
                {r.label}
              </label>
            ))}
            {speechSupported && (
              <Button type="button" variant="ghost" size="sm" onClick={() => speak("{日本語|にほんご}を{勉強|べんきょう}しています。", rate)}>
                <Volume2 aria-hidden /> Nghe thử
              </Button>
            )}
          </div>
        </fieldset>
      </Section>

      <Section title="Múi giờ" description="Dùng để tính ngày học, chuỗi ngày liên tiếp và giới hạn thẻ mới.">
        <select id="timezone" name="timezone" defaultValue={values.timezone} aria-label="Múi giờ" className={selectClass}>
          {zones.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label}
            </option>
          ))}
        </select>
      </Section>

      <div className="grid gap-3 border-t pt-6">
        <FormAlert error={state.error} success={state.success} />
        <SubmitButton size="xl" pendingText="Đang lưu…" className="justify-self-start">
          Lưu cài đặt
        </SubmitButton>
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState<ProfileFormState, FormData>(changePassword, {});
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="password" name="password" type="password" label="Mật khẩu mới" autoComplete="new-password" minLength={8} required />
        <Field id="confirm" name="confirm" type="password" label="Nhập lại mật khẩu" autoComplete="new-password" minLength={8} required />
      </div>
      <FormAlert error={state.error} success={state.success} />
      <SubmitButton size="xl" variant="outline" pendingText="Đang đổi…" className="justify-self-start">
        Đổi mật khẩu
      </SubmitButton>
    </form>
  );
}

export function DeleteAccountDialog() {
  const [state, action] = useActionState<ProfileFormState, FormData>(deleteAccount, {});
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive" size="lg" className="justify-self-start">
          Xóa tài khoản
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form action={action} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Xóa vĩnh viễn tài khoản?</DialogTitle>
            <DialogDescription>
              Toàn bộ thẻ ôn tập, lịch sử học, điểm thi thử và XP sẽ bị xóa và không khôi phục được.
            </DialogDescription>
          </DialogHeader>
          <Field
            id="delete-confirm"
            name="confirm"
            label={`Gõ "${DELETE_CONFIRMATION}" để xác nhận`}
            autoComplete="off"
            required
          />
          <FormAlert error={state.error} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Hủy
              </Button>
            </DialogClose>
            <SubmitButton variant="destructive" pendingText="Đang xóa…">
              Xóa tài khoản
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
