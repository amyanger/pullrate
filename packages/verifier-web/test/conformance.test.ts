import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  hexToSeed,
  runDraw,
  computeCommitHash,
  computeSortedEntryListHash,
} from '@pullrate/raffle-engine';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function loadVerifier(): Promise<{
  computeCommitHashJs: (seedHex: string, dropId: string) => Promise<string>;
  computeSortedEntryListHashJs: (
    entries: { personhoodId: string; enteredAt: string }[],
  ) => Promise<string>;
  deterministicShuffleJs: <T>(items: T[], seedHex: string) => Promise<T[]>;
  runDrawJs: (input: {
    dropId: string;
    secretSeedHex: string;
    entries: { personhoodId: string; enteredAt: string }[];
    numWinners: number;
    numWaitlist: number;
  }) => Promise<{
    commitHash: string;
    sortedEntryListHash: string;
    prngSeedHex: string;
    winners: { personhoodId: string; enteredAt: string }[];
    waitlist: { personhoodId: string; enteredAt: string }[];
  }>;
}> {
  const path = join(__dirname, '..', 'public', 'verifier.js');
  const src = readFileSync(path, 'utf8');
  const dataUrl = `data:text/javascript;base64,${Buffer.from(src).toString('base64')}`;
  return await import(/* @vite-ignore */ dataUrl);
}

const mkEntries = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    personhoodId: `pid-${String(i).padStart(4, '0')}`,
    enteredAt: `2026-05-15T18:00:${String(i % 60).padStart(2, '0')}Z`,
  }));

describe('verifier-web ↔ raffle-engine conformance', () => {
  it('commit hash agrees', async () => {
    const v = await loadVerifier();
    const seedHex = '00'.repeat(32);
    const seed = hexToSeed(seedHex);
    const a = computeCommitHash(seed, 'drop-x');
    const b = await v.computeCommitHashJs(seedHex, 'drop-x');
    expect(b).toBe(a);
  });

  it('sorted entry list hash agrees', async () => {
    const v = await loadVerifier();
    const entries = mkEntries(20);
    const a = computeSortedEntryListHash(entries);
    const b = await v.computeSortedEntryListHashJs(entries);
    expect(b).toBe(a);
  });

  it('full runDraw output agrees byte-for-byte', async () => {
    const v = await loadVerifier();
    const seedHex = 'aa'.repeat(32);
    const entries = mkEntries(50);
    const tsResult = runDraw({
      dropId: 'conformance',
      secretSeed: hexToSeed(seedHex),
      entries,
      numWinners: 5,
      numWaitlist: 3,
    });
    const jsResult = await v.runDrawJs({
      dropId: 'conformance',
      secretSeedHex: seedHex,
      entries,
      numWinners: 5,
      numWaitlist: 3,
    });
    expect(jsResult.commitHash).toBe(tsResult.commitHash);
    expect(jsResult.sortedEntryListHash).toBe(tsResult.sortedEntryListHash);
    expect(jsResult.prngSeedHex).toBe(tsResult.prngSeedHex);
    expect(jsResult.winners).toEqual(tsResult.winners);
    expect(jsResult.waitlist).toEqual(tsResult.waitlist);
  });
});
