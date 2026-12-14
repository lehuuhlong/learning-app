/**
 * FSRS scheduling shared by the server (authoritative) and the client (interval previews).
 * Fuzz is off so both sides agree on the intervals shown on the rating buttons.
 */
import { fsrs, generatorParameters, Rating, State, type Card, type Grade } from "ts-fsrs";

export { Rating, State };
export type { Grade };

export const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    maximum_interval: 3650,
    enable_fuzz: false,
    enable_short_term: true,
  }),
);

/** The FSRS columns of an `srs_cards` row (timestamps as ISO strings). */
export type CardState = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
};

export const GRADES: Grade[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

export function isGrade(value: unknown): value is Grade {
  return typeof value === "number" && (GRADES as number[]).includes(value);
}

export function toCard(row: CardState): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as State,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

export function fromCard(card: Card): CardState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

/** Milliseconds until the card would be due again, for each grade. */
export function previewIntervals(row: CardState, now = new Date()): Record<Grade, number> {
  const preview = scheduler.repeat(toCard(row), now);
  const out = {} as Record<Grade, number>;
  for (const grade of GRADES) out[grade] = preview[grade].card.due.getTime() - now.getTime();
  return out;
}

export function review(row: CardState, grade: Grade, now = new Date()) {
  const { card, log } = scheduler.next(toCard(row), now, grade);
  return {
    card: fromCard(card),
    log: {
      rating: log.rating,
      state: log.state,
      due: log.due.toISOString(),
      stability: log.stability,
      difficulty: log.difficulty,
      elapsed_days: log.elapsed_days,
      last_elapsed_days: log.last_elapsed_days,
      scheduled_days: log.scheduled_days,
      learning_steps: log.learning_steps,
    },
  };
}

export function newCardState(now = new Date()): CardState {
  return {
    due: now.toISOString(),
    stability: 0,
    difficulty: 0,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 0,
    lapses: 0,
    state: State.New,
    last_review: null,
  };
}
