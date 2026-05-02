import { createHash } from 'node:crypto';
import { computeCommitHash, seedToHex } from './seed.js';
import { deterministicShuffle } from './shuffle.js';
import { RaffleError } from './types.js';
import type { DrawInput, DrawResult, Entry } from './types.js';

export function computeSortedEntryListHash(entries: ReadonlyArray<Entry>): string {
  const sorted = [...entries].sort((a, b) => (a.personhoodId < b.personhoodId ? -1 : 1));
  const h = createHash('sha256');
  for (const e of sorted) {
    h.update(Buffer.from(`${e.personhoodId} ${e.enteredAt}`, 'utf8'));
  }
  return h.digest('hex');
}

export function runDraw(input: DrawInput): DrawResult {
  const { dropId, secretSeed, entries, numWinners, numWaitlist } = input;

  if (numWinners < 0) throw new RaffleError(`numWinners must be >= 0, got ${numWinners}`);
  if (numWaitlist < 0) throw new RaffleError(`numWaitlist must be >= 0, got ${numWaitlist}`);
  if (numWinners > entries.length) {
    throw new RaffleError(
      `numWinners (${numWinners}) exceeds entry count (${entries.length})`,
    );
  }
  if (numWinners + numWaitlist > entries.length) {
    throw new RaffleError(
      `numWinners + numWaitlist (${numWinners + numWaitlist}) exceeds entry count (${entries.length})`,
    );
  }

  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.personhoodId)) {
      throw new RaffleError(`duplicate personhoodId in entries: ${e.personhoodId}`);
    }
    seen.add(e.personhoodId);
  }

  const sortedEntries = [...entries].sort((a, b) => (a.personhoodId < b.personhoodId ? -1 : 1));
  const sortedEntryListHash = computeSortedEntryListHash(sortedEntries);

  const prngSeedHex = createHash('sha256')
    .update(secretSeed)
    .update(Buffer.from(sortedEntryListHash, 'hex'))
    .update(Buffer.from(dropId, 'utf8'))
    .digest('hex');

  const shuffled = deterministicShuffle(sortedEntries, prngSeedHex);
  const winners = shuffled.slice(0, numWinners);
  const waitlist = shuffled.slice(numWinners, numWinners + numWaitlist);

  return {
    dropId,
    commitHash: computeCommitHash(secretSeed, dropId),
    revealedSeedHex: seedToHex(secretSeed),
    sortedEntryListHash,
    prngSeedHex,
    winners,
    waitlist,
  };
}
