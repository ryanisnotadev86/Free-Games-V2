// A checkout can take minutes. Refresh old snapshots before acting on them.
// Attach both handlers immediately so early failures reach the normal store
// error path even while a previous store is still checking out.
export function prefetch<T>(load: () => Promise<T>) {
  const started = Date.now();
  const pending = load().then(
    value => ({ value } as const),
    error => ({ error } as const),
  );
  return async () => {
    const result = await pending;
    if ("error" in result) throw result.error;
    if (Date.now() - started > 60_000) return load();
    return result.value;
  };
}
