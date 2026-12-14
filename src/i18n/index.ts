import { vi, type Messages } from "./vi";

export type Locale = "vi";
export const DEFAULT_LOCALE: Locale = "vi";

const dictionaries: Record<Locale, Messages> = { vi };

/** Messages for the active locale. Only Vietnamese ships in v1. */
export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return dictionaries[locale];
}

export const t = getMessages();
export type { Messages };
