"use client";

import Link from "next/link";
import { useState } from "react";

import type { GameWord } from "@/lib/games/round";
import { useMediaQuery } from "@/lib/hooks/browser";

import { Goldfish } from "./play/goldfish";

const word = (id: number, headword: string, reading: string, meaning: string, hanViet: string | null): GameWord => ({
  id,
  slug: "",
  headword,
  reading,
  meaning,
  hanViet,
});

const SUMMER = word(2, "夏", "なつ", "mùa hè", "HẠ");
const FLOWER = word(3, "花", "はな", "bông hoa", "HOA");
const WATER = word(4, "水", "みず", "nước", "THỦY");
const FRIEND = word(5, "友達", "ともだち", "bạn bè", "HỮU ĐẠT");
const NIGHT = word(6, "夜", "よる", "buổi tối", "DẠ");

/** Fixed words and order, so the pond is on the page before any script runs. */
const QUESTIONS = [
  { word: FLOWER, options: [NIGHT, FLOWER, SUMMER, WATER, FRIEND] },
  { word: FRIEND, options: [WATER, NIGHT, FLOWER, FRIEND, SUMMER] },
  { word: SUMMER, options: [SUMMER, WATER, NIGHT, FLOWER, FRIEND] },
];

/** Three questions of the goldfish stall, playable on the home page. */
export function GoldfishDemo() {
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="grid min-h-[34rem] place-content-center gap-5 rounded-md border-6 border-wood bg-paper p-6 text-center text-ink" role="status">
        <p className="text-2xl" style={{ fontFamily: "var(--font-festival)" }}>
          Bạn vớt được {correct}/3 con cá
        </p>
        <p className="max-w-xs text-pretty">Còn năm gian hàng nữa và hàng nghìn từ theo chủ đề đang chờ trên phố.</p>
        <Link
          href="/games"
          className="inline-flex h-12 items-center justify-center rounded-md bg-lantern px-6 font-semibold text-white outline-none hover:bg-[#c02f19] focus-visible:ring-4 focus-visible:ring-glow"
        >
          Dạo tiếp phố trò chơi
        </Link>
      </div>
    );
  }
  return (
    <Goldfish
      questions={QUESTIONS}
      relaxed={calm}
      sound={false}
      speechRate={1}
      onAnswer={(_, ok) => ok && setCorrect((n) => n + 1)}
      onFinish={() => setDone(true)}
    />
  );
}
