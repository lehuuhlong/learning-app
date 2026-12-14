import { Furigana, WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import type { ReviewCard } from "@/lib/dal/srs";

export function CardFront({ card }: { card: ReviewCard }) {
  const { item } = card;
  if (item.type === "word") {
    return <p lang="ja" className="jp text-5xl font-medium sm:text-6xl">{item.headword}</p>;
  }
  if (item.type === "kanji") {
    return <p lang="ja" className="jp text-8xl">{item.character}</p>;
  }
  return <Furigana text={item.pattern} className="text-4xl font-medium" />;
}

export function CardBack({ card, speechRate }: { card: ReviewCard; speechRate: number }) {
  const { item } = card;
  if (item.type === "word") {
    return (
      <div className="grid justify-items-center gap-3 text-center">
        <div className="flex items-center gap-2">
          <WordRuby headword={item.headword} reading={item.reading} className="text-5xl font-medium sm:text-6xl" />
          <SpeakButton text={item.headword} rate={speechRate} size="icon-lg" />
        </div>
        {item.han_viet && <p className="text-sm font-semibold tracking-wide text-shu">{item.han_viet}</p>}
        <p className="text-2xl">{item.meaning_vi}</p>
        {item.example && (
          <div className="mt-2 grid max-w-xl gap-1 rounded-xl bg-muted px-4 py-3 text-left">
            <Furigana text={item.example.ja} className="text-lg leading-loose" />
            <p className="text-sm text-muted-foreground">{item.example.vi}</p>
          </div>
        )}
      </div>
    );
  }
  if (item.type === "kanji") {
    return (
      <div className="grid justify-items-center gap-3 text-center">
        <p lang="ja" className="jp text-8xl">{item.character}</p>
        <p className="text-lg font-semibold tracking-wide text-shu">{item.han_viet.join(" · ")}</p>
        <p className="text-2xl">{item.meaning_vi}</p>
        <dl lang="ja" className="jp grid gap-1 text-sm text-muted-foreground">
          {item.onyomi.length > 0 && (
            <div>
              <dt className="sr-only">Âm On</dt>
              <dd>音: {item.onyomi.join("、")}</dd>
            </div>
          )}
          {item.kunyomi.length > 0 && (
            <div>
              <dt className="sr-only">Âm Kun</dt>
              <dd>訓: {item.kunyomi.join("、")}</dd>
            </div>
          )}
        </dl>
        {item.mnemonic_vi && <p className="max-w-md text-sm text-muted-foreground">{item.mnemonic_vi}</p>}
      </div>
    );
  }
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <Furigana text={item.pattern} className="text-4xl font-medium" />
      <p className="text-2xl">{item.meaning_vi}</p>
      {item.formation && <p className="font-mono text-sm text-muted-foreground">{item.formation}</p>}
      {item.example && (
        <div className="mt-2 grid max-w-xl gap-1 rounded-xl bg-muted px-4 py-3 text-left">
          <Furigana text={item.example.ja} className="text-lg leading-loose" />
          <p className="text-sm text-muted-foreground">{item.example.vi}</p>
        </div>
      )}
    </div>
  );
}

export function promptFor(card: ReviewCard): string {
  if (card.item.type === "word") return "Từ này nghĩa là gì, đọc thế nào?";
  if (card.item.type === "kanji") return "Âm Hán Việt và nghĩa của chữ này?";
  return "Mẫu ngữ pháp này có nghĩa gì?";
}
