import { describe, it, expect } from 'vitest';
import { runDraw, computeSortedEntryListHash } from '../src/draw.js';
import { hexToSeed } from '../src/seed.js';
import type { Entry } from '../src/types.js';

const mkEntries = (n: number): Entry[] =>
  Array.from({ length: n }, (_, i) => ({
    personhoodId: `pid-${String(i).padStart(4, '0')}`,
    enteredAt: `2026-05-15T18:00:${String(i % 60).padStart(2, '0')}Z`,
  }));

describe('computeSortedEntryListHash', () => {
  it('is order-independent', () => {
    const a = mkEntries(10);
    const b = [...a].reverse();
    expect(computeSortedEntryListHash(a)).toBe(computeSortedEntryListHash(b));
  });

  it('changes when an entry changes', () => {
    const a = mkEntries(10);
    const b = mkEntries(10);
    b[0] = { personhoodId: 'pid-XXXX', enteredAt: b[0]!.enteredAt };
    expect(computeSortedEntryListHash(a)).not.toBe(computeSortedEntryListHash(b));
  });
});

describe('runDraw', () => {
  const seed = hexToSeed('aa'.repeat(32));

  it('returns exactly numWinners winners and numWaitlist waitlist entries', () => {
    const entries = mkEntries(100);
    const result = runDraw({
      dropId: 'drop-1',
      secretSeed: seed,
      entries,
      numWinners: 10,
      numWaitlist: 5,
    });
    expect(result.winners.length).toBe(10);
    expect(result.waitlist.length).toBe(5);
  });

  it('winners and waitlist are disjoint subsets of entries', () => {
    const entries = mkEntries(100);
    const result = runDraw({
      dropId: 'drop-1',
      secretSeed: seed,
      entries,
      numWinners: 10,
      numWaitlist: 5,
    });
    const winnerIds = new Set(result.winners.map((e) => e.personhoodId));
    const waitlistIds = new Set(result.waitlist.map((e) => e.personhoodId));
    expect([...winnerIds].some((id) => waitlistIds.has(id))).toBe(false);
    const allIds = new Set(entries.map((e) => e.personhoodId));
    for (const w of result.winners) expect(allIds.has(w.personhoodId)).toBe(true);
    for (const w of result.waitlist) expect(allIds.has(w.personhoodId)).toBe(true);
  });

  it('is deterministic for the same input', () => {
    const entries = mkEntries(50);
    const a = runDraw({ dropId: 'd', secretSeed: seed, entries, numWinners: 5, numWaitlist: 3 });
    const b = runDraw({ dropId: 'd', secretSeed: seed, entries, numWinners: 5, numWaitlist: 3 });
    expect(a.winners).toEqual(b.winners);
    expect(a.waitlist).toEqual(b.waitlist);
  });

  it('is order-independent (same entries in different order → same draw)', () => {
    const entries = mkEntries(50);
    const reversed = [...entries].reverse();
    const a = runDraw({ dropId: 'd', secretSeed: seed, entries, numWinners: 5, numWaitlist: 3 });
    const b = runDraw({
      dropId: 'd',
      secretSeed: seed,
      entries: reversed,
      numWinners: 5,
      numWaitlist: 3,
    });
    expect(a.winners).toEqual(b.winners);
  });

  it('different dropIds produce different draws even with same entries and seed', () => {
    const entries = mkEntries(50);
    const a = runDraw({
      dropId: 'drop-A',
      secretSeed: seed,
      entries,
      numWinners: 5,
      numWaitlist: 3,
    });
    const b = runDraw({
      dropId: 'drop-B',
      secretSeed: seed,
      entries,
      numWinners: 5,
      numWaitlist: 3,
    });
    expect(a.winners).not.toEqual(b.winners);
  });

  it('throws when numWinners > entries.length', () => {
    expect(() =>
      runDraw({
        dropId: 'd',
        secretSeed: seed,
        entries: mkEntries(5),
        numWinners: 10,
        numWaitlist: 0,
      }),
    ).toThrow(/numWinners/);
  });

  it('throws when numWinners + numWaitlist > entries.length', () => {
    expect(() =>
      runDraw({
        dropId: 'd',
        secretSeed: seed,
        entries: mkEntries(8),
        numWinners: 5,
        numWaitlist: 5,
      }),
    ).toThrow(/numWaitlist/);
  });

  it('throws on duplicate personhoodId in entries', () => {
    const entries: Entry[] = [
      { personhoodId: 'x', enteredAt: '2026-01-01T00:00:00Z' },
      { personhoodId: 'x', enteredAt: '2026-01-01T00:00:01Z' },
    ];
    expect(() =>
      runDraw({ dropId: 'd', secretSeed: seed, entries, numWinners: 1, numWaitlist: 0 }),
    ).toThrow(/duplicate/);
  });

  it('handles numWaitlist = 0', () => {
    const result = runDraw({
      dropId: 'd',
      secretSeed: seed,
      entries: mkEntries(10),
      numWinners: 3,
      numWaitlist: 0,
    });
    expect(result.waitlist.length).toBe(0);
    expect(result.winners.length).toBe(3);
  });

  it('result includes commitHash, revealedSeedHex, sortedEntryListHash, prngSeedHex', () => {
    const result = runDraw({
      dropId: 'd',
      secretSeed: seed,
      entries: mkEntries(10),
      numWinners: 3,
      numWaitlist: 2,
    });
    expect(result.commitHash).toMatch(/^[0-9a-f]{64}$/);
    expect(result.revealedSeedHex).toBe('aa'.repeat(32));
    expect(result.sortedEntryListHash).toMatch(/^[0-9a-f]{64}$/);
    expect(result.prngSeedHex).toMatch(/^[0-9a-f]{64}$/);
  });
});
