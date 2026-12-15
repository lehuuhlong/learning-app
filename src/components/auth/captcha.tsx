"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

import { t } from "@/i18n";
import { CAPTCHA_FIELD } from "@/lib/auth/captcha";
import { publicEnv } from "@/lib/env";

type TurnstileOptions = {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  language?: string;
  size?: "normal" | "flexible" | "compact";
  "response-field-name"?: string;
  "error-callback"?: () => void;
};

type Turnstile = {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error("turnstile"));
    };
    document.head.append(script);
  });
  return scriptPromise;
}

/**
 * Cloudflare Turnstile for the auth forms; renders nothing when no site key is configured. The
 * widget writes its token into a hidden `captchaToken` field of the enclosing form. Tokens work
 * once, so pass the form state as `resetKey`: each submission then gets a fresh token.
 */
export function Captcha({ resetKey }: { resetKey?: unknown }) {
  const siteKey = publicEnv.turnstileSiteKey;
  return siteKey ? <TurnstileWidget siteKey={siteKey} resetKey={resetKey} /> : null;
}

function TurnstileWidget({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [unavailable, setUnavailable] = useState(false);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : resolvedTheme === "light" ? "light" : "auto";

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !container.current) return;
        setUnavailable(false);
        widgetId.current = turnstile.render(container.current, {
          sitekey: siteKey,
          theme,
          language: "vi",
          size: "flexible",
          "response-field-name": CAPTCHA_FIELD,
        });
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [siteKey, theme]);

  // A submitted token has been spent (or rejected): ask for a new one.
  useEffect(() => {
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  return (
    <div>
      <div ref={container} className="min-h-[65px]" data-testid="captcha" />
      {unavailable ? (
        <p role="alert" className="text-xs text-destructive">
          {t.auth.errors.captchaUnavailable}
        </p>
      ) : null}
    </div>
  );
}
