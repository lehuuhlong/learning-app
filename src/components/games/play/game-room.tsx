"use client";

import { Volume2, VolumeX, X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { celebrateBadges } from "@/components/badges/celebrate";
import { stopSpeaking } from "@/components/japanese/speech";
import { finishGame, type FinishResult } from "@/lib/games/actions";
import { playHref, type Game, type Theme } from "@/lib/games/catalog";
import { choiceQuestions, deal, hanVietQuestions, spellQuestions, taikoQuestions } from "@/lib/games/questions";
import { parseMemory, pickRound, remember, type GameWord } from "@/lib/games/round";
import { useLocalStorage, useMediaQuery } from "@/lib/hooks/browser";
import type { JlptLevel } from "@/lib/levels";
import { cn } from "@/lib/utils";

import { GameArt } from "../art";
import { Cards } from "./cards";
import { Daruma } from "./daruma";
import { Fireworks } from "./fireworks";
import { Goldfish } from "./goldfish";
import { lanternButton, Results, type Answer } from "./results";
import { Shooting } from "./shooting";
import { playEffect } from "./sound";
import type { StageProps } from "./stage";
import { Taiko } from "./taiko";

type Round =
  | { game: "goldfish" | "shooting" | "daruma"; questions: ReturnType<typeof choiceQuestions> }
  | { game: "taiko"; questions: ReturnType<typeof taikoQuestions> }
  | { game: "fireworks"; questions: ReturnType<typeof spellQuestions> }
  | { game: "cards"; deck: ReturnType<typeof deal> };

function drawRound(game: Game["key"], words: GameWord[], pool: GameWord[]): Round {
  switch (game) {
    case "goldfish":
      return { game, questions: choiceQuestions(words, pool, 5) };
    case "shooting":
      return { game, questions: choiceQuestions(words, pool, 4) };
    case "daruma":
      return { game, questions: hanVietQuestions(words, pool, 4) };
    case "taiko":
      return { game, questions: taikoQuestions(words, pool) };
    case "fireworks":
      return { game, questions: spellQuestions(words) };
    case "cards":
      return { game, deck: deal(words) };
  }
}

function Stage({ round, ...props }: StageProps & { round: Round }) {
  switch (round.game) {
    case "goldfish":
      return <Goldfish questions={round.questions} {...props} />;
    case "shooting":
      return <Shooting questions={round.questions} {...props} />;
    case "daruma":
      return <Daruma questions={round.questions} {...props} />;
    case "taiko":
      return <Taiko questions={round.questions} {...props} />;
    case "fireworks":
      return <Fireworks questions={round.questions} {...props} />;
    case "cards":
      return <Cards deck={round.deck} {...props} />;
  }
}

type Phase = "intro" | "playing" | "done";

export function GameRoom({
  game,
  theme,
  level,
  words,
  pool,
  speechRate,
}: {
  game: Game;
  theme: Theme;
  level: JlptLevel;
  words: GameWord[];
  /** Where wrong answers come from; larger than `words` when the learner's own deck is small. */
  pool: GameWord[];
  speechRate: number;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState<{ no: number; size: number; draw: Round } | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [saved, setSaved] = useState<FinishResult | null>(null);
  const [saving, startSaving] = useTransition();
  /** Words missed in this visit. Saving a round refreshes the page, and `words` may then be another part of a big theme. */
  const [missed, setMissed] = useState<GameWord[]>([]);
  const startedAt = useRef(0);
  const seconds = useRef(0);

  const [memory, setMemory] = useLocalStorage("longtime:game-words", "{}");
  const [soundSetting, setSoundSetting] = useLocalStorage("longtime:game-sound", "on");
  const [paceSetting, setPaceSetting] = useLocalStorage("longtime:game-pace", "");
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const sound = soundSetting === "on";
  const relaxed = paceSetting ? paceSetting === "relaxed" : calm;

  const streetHref: Route = `/games?level=${level}&theme=${theme.key}`;
  const loginHref: Route = `/login?next=${encodeURIComponent(playHref(game.key, theme.key, level))}`;

  function start() {
    const inTheme = new Set(words.map((w) => w.id));
    const choice = [...words, ...missed.filter((w) => !inTheme.has(w.id))];
    const chosen = pickRound(choice, parseMemory(memory), Math.min(game.size, choice.length));
    setRound({ no: (round?.no ?? 0) + 1, size: chosen.length, draw: drawRound(game.key, chosen, pool) });
    setAnswers([]);
    setSaved(null);
    setPhase("playing");
    startedAt.current = Date.now();
    if (sound) playEffect("tap");
  }

  function save() {
    startSaving(async () => {
      const result = await finishGame({
        game: game.key,
        theme: theme.key,
        level,
        results: answers.map((a) => ({ id: a.word.id, ok: a.ok })),
        seconds: seconds.current,
      }).catch((): FinishResult => ({ ok: false, error: "Chưa lưu được kết quả. Kiểm tra kết nối mạng rồi thử lại." }));
      setSaved(result);
      if (result.ok && result.signedIn) celebrateBadges(result.badges);
    });
  }

  function finish() {
    seconds.current = Math.min(3600, Math.max(0, (Date.now() - startedAt.current) / 1000));
    const wrong = answers.filter((a) => !a.ok).map((a) => a.word);
    setMissed((prev) => [...prev.filter((w) => !wrong.some((x) => x.id === w.id)), ...wrong]);
    setMemory(JSON.stringify(remember(parseMemory(memory), answers.map((a) => ({ id: a.word.id, ok: a.ok })))));
    setPhase("done");
    if (sound) playEffect("finish");
    save();
  }

  let combo = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i]!.ok; i--) combo++;
  const iconButton =
    "grid size-11 place-items-center rounded-md text-paper outline-none hover:bg-paper/15 focus-visible:ring-4 focus-visible:ring-glow";

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-5">
      <div className="flex items-center gap-3 text-paper">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl leading-tight sm:text-2xl" style={{ fontFamily: "var(--font-festival)" }}>
            {game.name}
          </h1>
          <p className="text-sm text-paper/85">
            {theme.name}, cấp {level}
          </p>
        </div>
        {phase === "playing" && combo >= 3 && <p className="text-sm font-semibold text-glow">{combo} từ liền</p>}
        <button
          type="button"
          onClick={() => {
            if (sound) stopSpeaking();
            setSoundSetting(sound ? "off" : "on");
          }}
          aria-pressed={sound}
          aria-label="Âm thanh"
          title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
          className={iconButton}
        >
          {sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
        </button>
        <Link href={streetHref} aria-label="Về phố trò chơi" title="Về phố trò chơi" className={iconButton}>
          <X aria-hidden />
        </Link>
      </div>

      {phase === "playing" && round && (
        <>
          <div
            role="progressbar"
            aria-label="Tiến độ ván chơi"
            aria-valuemin={0}
            aria-valuemax={round.size}
            aria-valuenow={answers.length}
            className="flex gap-1.5"
          >
            {Array.from({ length: round.size }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2.5 flex-1 rounded-full",
                  !answers[i] ? "bg-paper/20" : answers[i].ok ? "bg-glow" : "bg-lantern",
                )}
              />
            ))}
          </div>
          <Stage
            key={round.no}
            round={round.draw}
            onAnswer={(word, ok) => setAnswers((prev) => [...prev, { word, ok }])}
            onFinish={finish}
            sound={sound}
            relaxed={relaxed}
            speechRate={speechRate}
          />
        </>
      )}

      {phase === "intro" && (
        <div className="grid justify-items-center gap-5 rounded-md border-6 border-wood bg-paper px-5 py-8 text-center text-ink">
          <GameArt game={game.key} className="h-28 w-36" />
          <p lang="ja" aria-hidden className="jp text-xl font-bold">
            {game.sign}
          </p>
          <p className="max-w-md text-pretty">{game.how}</p>
          {(game.key === "taiko" || game.key === "goldfish") && (
            <label className="flex max-w-md cursor-pointer items-start gap-3 text-left text-sm">
              <input
                type="checkbox"
                checked={relaxed}
                onChange={(e) => setPaceSetting(e.target.checked ? "relaxed" : "lively")}
                className="mt-0.5 size-5 shrink-0 accent-lantern"
              />
              <span>
                <span className="font-semibold">Thong thả.</span>{" "}
                {game.key === "taiko" ? "Không giới hạn thời gian cho mỗi nhịp." : "Cá đứng yên một chỗ, không bơi qua bơi lại."}
              </span>
            </label>
          )}
          <button
            type="button"
            onClick={start}
            className={cn(lanternButton, "h-14 bg-lantern px-10 text-lg text-white hover:bg-[#c02f19] focus-visible:ring-glow")}
          >
            Bắt đầu chơi
          </button>
        </div>
      )}

      {phase === "done" && (
        <Results
          answers={answers}
          saved={saved}
          saving={saving}
          onAgain={start}
          onRetrySave={save}
          streetHref={streetHref}
          loginHref={loginHref}
        />
      )}
    </div>
  );
}
