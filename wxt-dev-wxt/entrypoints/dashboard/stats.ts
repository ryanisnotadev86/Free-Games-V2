import type { ClaimRecord } from "../utils/claimHistory";

// Legacy snapshots used claimedAt for first sync. Only local claims can use it.
export function acquisitionDate(row: ClaimRecord) {
  const value = row.acquiredAt ?? (row.libraryId ? undefined : row.claimedAt);
  return value && Number.isFinite(Date.parse(value))
    ? new Date(value)
    : undefined;
}

export function addedThisMonth(rows: ClaimRecord[], now: Date) {
  return rows.filter((row) => {
    const date = acquisitionDate(row);
    return (
      date &&
      date <= now &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }).length;
}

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
    const date = acquisitionDate(row);
    if (!date) continue;
    const bucket = byDay.get(date.toDateString());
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
