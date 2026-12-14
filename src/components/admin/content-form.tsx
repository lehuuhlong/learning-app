"use client";

import { CircleAlert, TriangleAlert } from "lucide-react";
import { startTransition, useActionState, useEffect, useId, useState, type FormEvent } from "react";

import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SaveContentState } from "@/lib/admin/actions";
import { CONTENT_STATUSES, STATUS_LABELS, type ContentStatus, type FieldKind } from "@/lib/admin/content-types";
import { cn } from "@/lib/utils";

export type FormField = { name: string; label: string; kind: FieldKind; help?: string; value: string };

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const textareaClass =
  "w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

function rowsFor(value: string, kind: FieldKind) {
  const lines = value.split("\n").length;
  const min = kind === "json" ? 4 : 3;
  return Math.min(Math.max(lines + 1, min), 24);
}

function JsonField({ field, id, hintId }: { field: FormField; id: string; hintId?: string }) {
  const [invalid, setInvalid] = useState(false);
  const errorId = `${id}-error`;
  return (
    <>
      <textarea
        id={id}
        name={field.name}
        defaultValue={field.value}
        rows={rowsFor(field.value, "json")}
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={[hintId, invalid ? errorId : null].filter(Boolean).join(" ") || undefined}
        onBlur={(e) => {
          try {
            JSON.parse(e.currentTarget.value);
            setInvalid(false);
          } catch {
            setInvalid(true);
          }
        }}
        className={cn(textareaClass, "font-mono text-xs")}
      />
      {invalid && (
        <p id={errorId} className="text-xs text-destructive">
          JSON chưa hợp lệ.
        </p>
      )}
    </>
  );
}

function FieldInput({ field }: { field: FormField }) {
  const id = useId();
  const hintId = field.help ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{field.label}</Label>
      {field.kind === "json" ? (
        <JsonField field={field} id={id} hintId={hintId} />
      ) : field.kind === "textarea" || field.kind === "lines" ? (
        <textarea
          id={id}
          name={field.name}
          defaultValue={field.value}
          rows={rowsFor(field.value, field.kind)}
          aria-describedby={hintId}
          className={textareaClass}
        />
      ) : (
        <Input
          id={id}
          name={field.name}
          type={field.kind === "number" ? "number" : "text"}
          defaultValue={field.value}
          aria-describedby={hintId}
        />
      )}
      {field.help && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {field.help}
        </p>
      )}
    </div>
  );
}

function QaList({ errors, warnings }: { errors: string[]; warnings: string[] }) {
  if (errors.length === 0 && warnings.length === 0) {
    return <p className="text-sm text-success">Kiểm tra tự động: không có lỗi.</p>;
  }
  return (
    <div className="grid gap-3 text-sm">
      {errors.length > 0 && (
        <div className="grid gap-1">
          <p className="flex items-center gap-1.5 font-medium text-destructive">
            <CircleAlert className="size-4" aria-hidden /> {errors.length} lỗi (chặn việc đăng)
          </p>
          <ul className="list-disc pl-6 text-destructive">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      {warnings.length > 0 && (
        <div className="grid gap-1">
          <p className="flex items-center gap-1.5 font-medium">
            <TriangleAlert className="size-4 text-warning" aria-hidden /> {warnings.length} cảnh báo
          </p>
          <ul className="list-disc pl-6 text-muted-foreground">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ContentForm({
  action,
  fields,
  status,
  version,
  qa,
}: {
  action: (prev: SaveContentState, formData: FormData) => Promise<SaveContentState>;
  fields: FormField[];
  status: ContentStatus;
  version: string;
  qa: { errors: string[]; warnings: string[] };
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Submitting by hand keeps the fields as typed: a form action would reset them, even on error.
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set("version", state.version ?? version);
    setDirty(false);
    startTransition(() => formAction(data));
  }

  const shown = state.errors || state.warnings ? { errors: state.errors ?? [], warnings: state.warnings ?? [] } : qa;

  return (
    <form onSubmit={onSubmit} onChange={() => setDirty(true)} className="grid grid-cols-1 gap-6" noValidate>
      <section aria-labelledby="qa-title" className="grid gap-2 rounded-2xl border bg-muted/30 p-4">
        <h2 id="qa-title" className="text-sm font-semibold">
          Kiểm tra chất lượng
        </h2>
        <QaList errors={shown.errors} warnings={shown.warnings} />
      </section>

      {fields.map((f) => (
        <FieldInput key={f.name} field={f} />
      ))}

      <div className="sticky bottom-16 z-10 rounded-2xl border bg-background/95 p-4 shadow-sm backdrop-blur sm:bottom-4">
        <div aria-live="polite">
          <FormAlert error={state.error} success={state.success} className="mb-3" />
        </div>
        <div className="grid gap-3 sm:flex sm:items-end">
          <div className="grid gap-1.5 sm:w-56">
            <Label htmlFor="status">Trạng thái</Label>
            <select id="status" name="status" defaultValue={status} className={selectClass}>
              {CONTENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={pending} aria-busy={pending} className="sm:ml-auto">
            {pending ? "Đang lưu…" : "Lưu thay đổi"}
          </Button>
        </div>
      </div>
    </form>
  );
}
