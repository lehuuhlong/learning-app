"use client";

import { BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ItemRef } from "@/lib/dal/srs";
import { addToReview, removeFromReview } from "@/lib/srs/actions";

export function AddToReviewButton({
  item,
  initialAdded,
  signedIn,
  next,
}: {
  item: ItemRef;
  initialAdded: boolean;
  signedIn: boolean;
  next: string;
}) {
  const [added, setAdded] = useState(initialAdded);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Button asChild variant="outline" size="xl">
        <Link href={`/login?next=${encodeURIComponent(next)}`}>
          <BookmarkPlus aria-hidden /> Đăng nhập để lưu thẻ ôn tập
        </Link>
      </Button>
    );
  }

  function toggle() {
    startTransition(async () => {
      const result = added ? await removeFromReview(item) : await addToReview(item);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setAdded(!added);
      toast.success(added ? "Đã bỏ khỏi thẻ ôn tập." : "Đã thêm vào thẻ ôn tập. Thẻ sẽ xuất hiện trong phần Ôn tập.");
    });
  }

  return (
    <Button variant={added ? "secondary" : "default"} size="xl" onClick={toggle} disabled={pending} aria-pressed={added}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : added ? <BookmarkCheck aria-hidden /> : <BookmarkPlus aria-hidden />}
      {added ? "Đã có trong thẻ ôn tập" : "Thêm vào thẻ ôn tập"}
    </Button>
  );
}
