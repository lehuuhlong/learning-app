// Catches a mistyped mail provider ("gmai.com", "gmail.con") before a confirmation email goes
// to an address nobody reads. Only one-keystroke slips are suggested: anything further away is
// more likely a real domain (hotmail.it, yahoo.co.in) than a typo.

// Providers we suggest. Most Vietnamese learners use one of these.
const SUGGESTED = [
  "gmail.com",
  "yahoo.com",
  "yahoo.com.vn",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "icloud.com",
];

// Real domains one keystroke from a suggested one: never "correct" these.
const ALSO_REAL = new Set(["mail.com", "email.com", "ymail.com", "googlemail.com"]);

/** The address with its domain corrected, or null when the domain looks fine. */
export function suggestEmailFix(email: string): string | null {
  const trimmed = email.trim();
  const at = trimmed.lastIndexOf("@");
  if (at <= 0 || at !== trimmed.indexOf("@")) return null;

  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1).toLowerCase();
  if (!domain || SUGGESTED.includes(domain) || ALSO_REAL.has(domain)) return null;

  const match = SUGGESTED.find((known) => editDistance(domain, known) === 1);
  return match ? `${local}@${match}` : null;
}

// Optimal string alignment distance: insertions, deletions, substitutions and swaps of two
// neighbouring letters ("gmial") each cost one.
function editDistance(a: string, b: string): number {
  const width = b.length + 1;
  const d = new Uint8Array((a.length + 1) * width);
  const at = (i: number, j: number) => d[i * width + j] ?? 0;
  for (let i = 0; i <= a.length; i++) d[i * width] = i;
  for (let j = 0; j <= b.length; j++) d[j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1);
      }
      d[i * width + j] = best;
    }
  }
  return at(a.length, b.length);
}
