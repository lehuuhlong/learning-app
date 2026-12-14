"use client";

import { Flag } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { reportContent } from "@/lib/content/report-action";

export function ReportButton({
  itemType,
  itemKey,
  label,
}: {
  itemType: "word" | "kanji" | "grammar" | "passage" | "question";
  itemKey: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await reportContent({ itemType, itemKey, message });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cảm ơn bạn! Chúng tôi sẽ kiểm tra và sửa sớm.");
      setMessage("");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Flag aria-hidden /> Báo lỗi
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Báo lỗi nội dung</DialogTitle>
          <DialogDescription>Bạn thấy sai sót ở “{label}”? Mô tả ngắn giúp chúng tôi sửa nhé.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="report-message">Nội dung</Label>
          <textarea
            id="report-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={1000}
            placeholder="Ví dụ: nghĩa tiếng Việt chưa đúng, câu ví dụ thiếu furigana…"
            className="w-full rounded-lg border bg-transparent p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={pending || message.trim().length < 5}>
            Gửi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
