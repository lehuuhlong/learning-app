"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Confirms on the landing page that the account was deleted (after `deleteAccount`). */
export function AccountDeletedNotice() {
  const deleted = useSearchParams().get("account") === "deleted";
  useEffect(() => {
    if (!deleted) return;
    toast.success("Tài khoản của bạn đã được xóa. Cảm ơn bạn đã học cùng Longtime.");
    window.history.replaceState(null, "", window.location.pathname);
  }, [deleted]);
  return null;
}
