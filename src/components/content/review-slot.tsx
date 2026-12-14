import { getCurrentUser } from "@/lib/dal/auth";
import { hasCard, type ItemRef } from "@/lib/dal/srs";

import { AddToReviewButton } from "./add-to-review";

/** Reads the session, so render it inside <Suspense>. */
export async function ReviewSlot({ item, next }: { item: ItemRef; next: string }) {
  const user = await getCurrentUser();
  const added = user ? await hasCard(user.id, item) : false;
  return <AddToReviewButton item={item} initialAdded={added} signedIn={Boolean(user)} next={next} />;
}
