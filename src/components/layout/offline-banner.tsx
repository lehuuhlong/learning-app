"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

/** Shown while the connection is lost; Next retries navigations and saves once it is back. */
export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-foreground px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-sm text-background"
    >
      <WifiOff className="size-4" aria-hidden />
      Mất kết nối mạng. Thao tác của bạn sẽ được gửi khi có mạng lại.
    </div>
  );
}
