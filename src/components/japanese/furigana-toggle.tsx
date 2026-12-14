"use client";

import { useEffect } from "react";

import { Label } from "@/components/ui/label";
import { useLocalStorage } from "@/lib/hooks/browser";

const KEY = "longtime:furigana";

/** Shows or hides furigana inside the element with id `targetId`. Remembered per browser. */
export function FuriganaToggle({ targetId }: { targetId: string }) {
  const [stored, setStored] = useLocalStorage(KEY, "on");
  const show = stored !== "off";

  useEffect(() => {
    document.getElementById(targetId)?.classList.toggle("hide-furigana", !show);
  }, [show, targetId]);

  return (
    <Label className="cursor-pointer gap-2 text-sm font-normal">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={show}
        onChange={(e) => setStored(e.target.checked ? "on" : "off")}
      />
      Hiện furigana
    </Label>
  );
}
