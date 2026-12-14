/**
 * Open data from @johnmorrisdotca/jisho: KANJIDIC2 kanji, Jonathan Waller's JLPT kanji lists,
 * KanjiVG stroke paths and JMdict common words. See /sources for licences.
 */
import { JLPT } from "@johnmorrisdotca/jisho/jlpt";
import { KANJI } from "@johnmorrisdotca/jisho/kanji";
import { loadAllStrokes, strokesOf } from "@johnmorrisdotca/jisho/strokes";
import { allWords, loadCommonWords } from "@johnmorrisdotca/jisho/words";

export type Level = "N5" | "N4" | "N3" | "N2" | "N1";

export type OpenKanji = {
  character: string;
  level: Level;
  grade: number | null;
  strokeCount: number;
  frequency: number | null;
  onyomi: string[];
  kunyomi: string[];
  meaningsEn: string[];
  strokes: string[];
  position: number;
};

export async function loadOpenKanji(): Promise<Map<string, OpenKanji>> {
  const byChar = new Map(KANJI.rows.map((row) => [row[0] as string, row]));
  const strokes = await loadAllStrokes();
  const out = new Map<string, OpenKanji>();
  for (const [level, chars] of Object.entries(JLPT.levels) as [Level, string][]) {
    [...chars].forEach((ch, i) => {
      const row = byChar.get(ch);
      if (!row) return;
      const [, strokeCount, grade, , freq, on, kun, en] = row as [
        string, number, number, string, number, string[], string[], string[], string[],
      ];
      out.set(ch, {
        character: ch,
        level,
        grade: grade || null,
        strokeCount,
        frequency: freq || null,
        onyomi: on,
        kunyomi: kun,
        meaningsEn: en,
        strokes: [...strokesOf(strokes, ch)],
        position: i,
      });
    });
  }
  return out;
}

export type OpenWord = {
  id: number | undefined;
  written: string;
  reading: string;
  forms: readonly string[];
  meaningEn: string;
  rank: number;
  common: boolean;
};

/** JMdict common words indexed by "written|reading" and by reading alone. */
export async function loadCommonWordIndex() {
  const words = allWords(await loadCommonWords());
  const byKey = new Map<string, OpenWord>();
  for (const w of words) {
    const entry: OpenWord = {
      id: w.id,
      written: w.written,
      reading: w.reading,
      forms: w.forms,
      meaningEn: w.senses[0]?.glosses.slice(0, 3).join("; ") ?? w.meaning,
      rank: w.rank,
      common: w.common,
    };
    for (const form of new Set([w.written, ...w.forms])) {
      const key = `${form}|${w.reading}`;
      if (!byKey.has(key)) byKey.set(key, entry);
    }
  }
  return {
    find(headword: string, reading: string): OpenWord | undefined {
      return byKey.get(`${headword}|${reading}`);
    },
  };
}
