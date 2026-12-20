import { updateStorageItem } from './storageQueue';
import type { Platforms } from '../enums/platforms';

export const CLAIM_TIMINGS_KEY = 'claimTimings';
type Mark = 'created' | 'loaded' | 'dispatched' | 'checkout' | 'confirmed' | 'timeout';
export type ClaimSample = {
  at: number;
  platform: Platforms;
  spacingMs: number;
  elapsedMs: number;
  marks: Partial<Record<Mark, number>>;
};

// Offsets from the start of tab creation. Never retain tab IDs, URLs or game data.
export class ClaimTiming {
  private readonly start = performance.now();
  private readonly at = Date.now();
  private readonly marks: ClaimSample['marks'] = {};
  constructor(private platform: Platforms, private spacingMs: number) {}

  mark(stage: Mark) {
    this.marks[stage] ??= Math.round(performance.now() - this.start);
  }

  save() {
    const sample: ClaimSample = {
      at: this.at, platform: this.platform, spacingMs: this.spacingMs,
      elapsedMs: Math.round(performance.now() - this.start), marks: {...this.marks},
    };
    return updateStorageItem<ClaimSample[]>(CLAIM_TIMINGS_KEY, rows =>
      [...(Array.isArray(rows) ? rows : []), sample].slice(-100)
    ).catch(() => undefined);
  }
}
