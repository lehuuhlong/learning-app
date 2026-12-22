import type { GameKey } from "@/lib/games/catalog";
import { cn } from "@/lib/utils";

/** Drawings for the stalls. All decorative: names and answers are always text next to them. */

type ArtProps = { className?: string };

const FISH = [
  { body: "#f0532d", fin: "#ff9a6b", patch: "#fff1dc" },
  { body: "#fff1dc", fin: "#ffd0b0", patch: "#e5432a" },
  { body: "#ffb02e", fin: "#ffd98a", patch: "#fff1dc" },
  { body: "#3a2f3f", fin: "#6b5a75", patch: "#ffb02e" },
  { body: "#e5432a", fin: "#ff8d74", patch: "#ffb02e" },
] as const;

/** A goldfish facing right. */
export function Fish({ tone = 0, className }: ArtProps & { tone?: number }) {
  const c = FISH[tone % FISH.length]!;
  return (
    <svg viewBox="0 0 64 40" aria-hidden className={className}>
      <path d="M24 20C14 6 4 4 1 7c4 5 6 9 6 13s-2 8-6 13c3 3 13 1 23-13Z" fill={c.fin} />
      <path d="M30 9c4-7 12-8 16-6-1 4-3 6-6 8Z" fill={c.fin} />
      <ellipse cx="40" cy="20" rx="21" ry="12.5" fill={c.body} />
      <path d="M29 10c6-3 13-2 16 1-3 5-11 7-17 4Z" fill={c.patch} />
      <path d="M37 24c-2 6-7 9-11 9 0-4 3-9 7-11Z" fill={c.fin} />
      <circle cx="52" cy="17" r="3.2" fill="#fff" />
      <circle cx="53" cy="17" r="1.7" fill="#1c1430" />
    </svg>
  );
}

/** The paper scoop; every miss tears it a little more. */
export function Scoop({ tears = 0, className }: ArtProps & { tears?: number }) {
  const holes = [
    "M26 18l7 3-2 7-7-1Z",
    "M14 24l6 4-4 6-5-4Z",
    "M22 34l8-2 1 7-7 2Z",
    "M18 13l6-3 1 5-5 3Z",
  ].slice(0, tears);
  return (
    <svg viewBox="0 0 44 72" aria-hidden className={className}>
      <rect x="19" y="44" width="6" height="27" rx="3" fill="#d63a22" />
      <circle cx="22" cy="25" r="20" fill="#fff6e0" stroke="#d63a22" strokeWidth="4" />
      {holes.map((d) => (
        <path key={d} d={d} fill="#17607b" stroke="#cdbf9d" strokeWidth="1" />
      ))}
    </svg>
  );
}

export function Drum({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className={className}>
      <path d="M28 104l-8 14h16l6-12ZM132 104l8 14h-16l-6-12Z" fill="#6b4027" />
      <rect x="10" y="14" width="140" height="92" rx="44" fill="#a52a1a" />
      <ellipse cx="80" cy="60" rx="58" ry="50" fill="#7c1d11" />
      <ellipse cx="80" cy="60" rx="52" ry="45" fill="#fff1d2" />
      {[0, 120, 240].map((turn) => (
        <path key={turn} transform={`rotate(${turn} 80 60)`} fill="#2b1a14" d="M80 36a7 7 0 1 0 0 14.500c7-.5 13 2 17 7 1-11-6-20.500-17-21.500Z" />
      ))}
      {[18, 34, 126, 142].map((x) => (
        <circle key={x} cx={x} cy={x < 80 ? 60 + (34 - x) : 60 + (x - 126)} r="3" fill="#ffc247" />
      ))}
    </svg>
  );
}

export function Daruma({ sad = false, className }: ArtProps & { sad?: boolean }) {
  return (
    <svg viewBox="0 0 80 78" aria-hidden className={className}>
      <path d="M40 3c22 0 36 17 36 40 0 21-14 33-36 33S4 64 4 43C4 20 18 3 40 3Z" fill="#d63a22" />
      <path d="M40 17c17 0 25 8 25 21S55 58 40 58 15 51 15 38s8-21 25-21Z" fill="#fff1dc" />
      <g fill="none" stroke="#2b1a14" strokeWidth="4" strokeLinecap="round">
        <path d={sad ? "M22 31l11-4M58 31l-11-4" : "M22 27l11 3M58 27l-11 3"} />
        <path d={sad ? "M33 51c4-4 10-4 14 0" : "M32 48c4 5 12 5 16 0"} />
      </g>
      <circle cx="29" cy="38" r="5.5" fill="#fff" stroke="#2b1a14" strokeWidth="2" />
      <circle cx="51" cy="38" r="5.5" fill="#fff" stroke="#2b1a14" strokeWidth="2" />
      <circle cx="29" cy="38" r="2.4" fill="#2b1a14" />
      <circle cx="51" cy="38" r="2.4" fill="#2b1a14" />
      <path d="M22 66c5-3 9-3 12 0M46 66c5-3 9-3 12 0" stroke="#ffc247" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Four toys for the shooting stall's shelves. */
export function Prize({ kind = 0, className }: ArtProps & { kind?: number }) {
  return (
    <svg viewBox="0 0 48 60" aria-hidden className={className}>
      {kind % 4 === 0 && (
        <>
          <path d="M12 34c0-8 24-8 24 0l3 24H9Z" fill="#2f7a4f" />
          <circle cx="24" cy="19" r="14" fill="#ffe2bd" />
          <path d="M10 18c0-12 28-12 28 0-6-4-22-4-28 0Z" fill="#2b1a14" />
          <circle cx="19" cy="21" r="1.6" fill="#2b1a14" />
          <circle cx="29" cy="21" r="1.6" fill="#2b1a14" />
          <path d="M20 44h8M24 40v8" stroke="#ffc247" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind % 4 === 1 && (
        <>
          <path d="M18 4h12v10l6 8v32a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V22l6-8Z" fill="#7fc7dc" />
          <rect x="17" y="2" width="14" height="6" rx="2" fill="#17607b" />
          <rect x="12" y="30" width="24" height="14" fill="#fff6e0" />
          <circle cx="24" cy="37" r="4" fill="#d63a22" />
        </>
      )}
      {kind % 4 === 2 && (
        <>
          <circle cx="12" cy="12" r="7" fill="#a86b3c" />
          <circle cx="36" cy="12" r="7" fill="#a86b3c" />
          <circle cx="24" cy="20" r="15" fill="#c58550" />
          <ellipse cx="24" cy="46" rx="16" ry="13" fill="#c58550" />
          <ellipse cx="24" cy="47" rx="9" ry="8" fill="#ffe2bd" />
          <ellipse cx="24" cy="25" rx="6" ry="5" fill="#ffe2bd" />
          <circle cx="18" cy="17" r="1.8" fill="#2b1a14" />
          <circle cx="30" cy="17" r="1.8" fill="#2b1a14" />
          <circle cx="24" cy="23" r="2" fill="#2b1a14" />
        </>
      )}
      {kind % 4 === 3 && (
        <>
          <rect x="6" y="16" width="36" height="42" rx="3" fill="#c2487e" />
          <rect x="20" y="16" width="8" height="42" fill="#ffc247" />
          <rect x="6" y="30" width="36" height="7" fill="#ffc247" />
          <path d="M24 16C16 2 6 6 11 14c3 3 9 2 13 2 4 0 10 1 13-2 5-8-5-12-13 2Z" fill="#ffc247" />
        </>
      )}
    </svg>
  );
}

function CardsArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 80 64" aria-hidden className={className}>
      <g transform="rotate(-10 26 34)">
        <rect x="8" y="8" width="34" height="48" rx="4" fill="#5b3a94" />
        <path d="M14 20h22M14 32h22M14 44h22" stroke="#b79be0" strokeWidth="4" strokeDasharray="4 4" />
      </g>
      <g transform="rotate(8 54 34)">
        <rect x="38" y="8" width="34" height="48" rx="4" fill="#fff" stroke="#5b3a94" strokeWidth="3" />
        <text x="55" y="40" textAnchor="middle" fontSize="20" fontWeight="700" fill="#2b1a14" lang="ja">
          花
        </text>
      </g>
    </svg>
  );
}

function FireworkArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 80 64" aria-hidden className={className}>
      <rect width="80" height="64" rx="8" fill="#171c42" />
      {[
        { x: 28, y: 26, r: 19, c: "#ff7d5c" },
        { x: 58, y: 38, r: 13, c: "#ffc247" },
      ].map(({ x, y, r, c }) => (
        <g key={c} stroke={c} strokeWidth="2.6" strokeLinecap="round">
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            // Rounded, so the server and the browser print the same numbers.
            const at = (d: number) => [(x + Math.cos(a) * d).toFixed(1), (y + Math.sin(a) * d).toFixed(1)] as const;
            const [x1, y1] = at(r * 0.4);
            const [x2, y2] = at(r);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
      ))}
    </svg>
  );
}

function PondArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 80 64" aria-hidden className={className}>
      <rect x="2" y="10" width="76" height="50" rx="10" fill="#17607b" />
      <rect x="2" y="10" width="76" height="8" rx="4" fill="#7fc7dc" />
      <svg x="8" y="22" width="36" height="23" viewBox="0 0 64 40">
        <Fish tone={0} />
      </svg>
      <svg x="40" y="36" width="32" height="20" viewBox="0 0 64 40">
        <Fish tone={1} />
      </svg>
    </svg>
  );
}

export function GameArt({ game, className }: ArtProps & { game: GameKey }) {
  const cls = cn("h-16 w-20", className);
  switch (game) {
    case "goldfish":
      return <PondArt className={cls} />;
    case "taiko":
      return <Drum className={cls} />;
    case "shooting":
      return <Prize kind={2} className={cls} />;
    case "daruma":
      return <Daruma className={cls} />;
    case "cards":
      return <CardsArt className={cls} />;
    case "fireworks":
      return <FireworkArt className={cls} />;
  }
}

/** Awning colour of each stall, also used for its accents inside the game. */
export const STALL_COLOR: Record<GameKey, string> = {
  goldfish: "#17607b",
  taiko: "#d63a22",
  shooting: "#2f7a4f",
  daruma: "#a3231a",
  cards: "#5b3a94",
  fireworks: "#b03a70",
};
