import { readFileSync } from 'node:fs';
import { hexToSeed, runDraw } from '@pullrate/raffle-engine';
import type { Entry, DrawResult } from '@pullrate/raffle-engine';

export interface VerifyArgs {
  drop: string;
  entries: string;
  result: string;
}

export function runVerify(args: VerifyArgs): void {
  const drop = JSON.parse(readFileSync(args.drop, 'utf8')) as {
    dropId: string;
    secretSeedHex: string;
    commitHash: string;
  };
  const entries = JSON.parse(readFileSync(args.entries, 'utf8')) as Entry[];
  const claimed = JSON.parse(readFileSync(args.result, 'utf8')) as DrawResult;

  const recomputed = runDraw({
    dropId: drop.dropId,
    secretSeed: hexToSeed(drop.secretSeedHex),
    entries,
    numWinners: claimed.winners.length,
    numWaitlist: claimed.waitlist.length,
  });

  const mismatch: string[] = [];
  if (recomputed.commitHash !== drop.commitHash) mismatch.push('commitHash');
  if (recomputed.commitHash !== claimed.commitHash) mismatch.push('result.commitHash');
  if (recomputed.sortedEntryListHash !== claimed.sortedEntryListHash) {
    mismatch.push('sortedEntryListHash');
  }
  if (recomputed.prngSeedHex !== claimed.prngSeedHex) mismatch.push('prngSeedHex');

  for (let i = 0; i < recomputed.winners.length; i++) {
    if (recomputed.winners[i]?.personhoodId !== claimed.winners[i]?.personhoodId) {
      mismatch.push(`winners[${i}]`);
    }
  }
  for (let i = 0; i < recomputed.waitlist.length; i++) {
    if (recomputed.waitlist[i]?.personhoodId !== claimed.waitlist[i]?.personhoodId) {
      mismatch.push(`waitlist[${i}]`);
    }
  }

  if (mismatch.length > 0) {
    console.error(`VERIFY FAILED: mismatched fields: ${mismatch.join(', ')}`);
    process.exit(2);
  }
  console.log(
    `VERIFIED: drop=${drop.dropId} winners=${claimed.winners.length} waitlist=${claimed.waitlist.length}`,
  );
}
