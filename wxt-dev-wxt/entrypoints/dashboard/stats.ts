import type { ClaimRecord } from "../utils/claimHistory";

export function activity(
  history: ClaimRecord[],
  days: number,
  today = new Date(),
) {
  const buckets = Array.from({ length: days }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - days + i + 1);
    return { date, count: 0 };
  });
  const byDay = new Map(buckets.map((b) => [b.date.toDateString(), b]));
  for (const row of history) {
    const bucket = byDay.get(new Date(row.claimedAt).toDateString());
    if (bucket) bucket.count++;
  }
  return buckets;
}

export function median(values: number[]) {
  if (!values.length) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const mid = Math.floor(ordered.length / 2);
  return (ordered[mid] + ordered[Math.floor((ordered.length - 1) / 2)]) / 2;
}
