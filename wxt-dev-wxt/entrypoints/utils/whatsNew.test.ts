// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { fakeBrowser } from 'wxt/testing';
import { getStorageItem } from '@/entrypoints/hooks/useStorage';
import {
  markWhatsNewSeen,
  shouldShowWhatsNew,
  WHATS_NEW_SEEN_KEY,
  WHATS_NEW_VERSION,
  whatsNewLines,
  whatsNewTitle,
} from './whatsNew';

describe('shouldShowWhatsNew', () => {
  it('shows the notes to a user whose storage predates them (updated, never saw any)', () => {
    expect(shouldShowWhatsNew(null)).toBe(true);
    expect(shouldShowWhatsNew(undefined)).toBe(true);
  });

  it('shows them again once a later release changes the notes', () => {
    expect(shouldShowWhatsNew('3.9')).toBe(true);
  });

  it('hides them once these notes were dismissed', () => {
    expect(shouldShowWhatsNew(WHATS_NEW_VERSION)).toBe(false);
  });

  it('counts anything unexpected in storage as not seen', () => {
    expect(shouldShowWhatsNew(4)).toBe(true);
    expect(shouldShowWhatsNew(true)).toBe(true);
  });
});

describe('markWhatsNewSeen', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('stores these notes as seen, which hides the card for good', async () => {
    await markWhatsNewSeen();

    const seen = await getStorageItem(WHATS_NEW_SEEN_KEY);
    expect(seen).toBe(WHATS_NEW_VERSION);
    expect(shouldShowWhatsNew(seen)).toBe(false);
  });
});

describe("what's new text", () => {
  it('names the release in the title', () => {
    expect(whatsNewTitle()).toBe(`What's new in ${WHATS_NEW_VERSION}`);
  });

  it('has one line per change, none of them empty', () => {
    const lines = whatsNewLines();
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => line.trim().length > 0)).toBe(true);
  });
  it('keeps the newest release aligned with the browser package and lockfile', async () => {
    const {default: pkg} = await import('../../package.json');
    const {default: lock} = await import('../../package-lock.json');
    expect(WHATS_NEW_VERSION).toBe(pkg.version);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[''].version).toBe(pkg.version);
  });
});
