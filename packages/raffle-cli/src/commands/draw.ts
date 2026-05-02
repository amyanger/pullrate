import { readFileSync, writeFileSync } from 'node:fs';
import { hexToSeed, runDraw } from '@pullrate/raffle-engine';
import type { Entry } from '@pullrate/raffle-engine';

export interface DrawArgs {
  drop: string;
  entries: string;
  numWinners: number;
  numWaitlist: number;
  out: string;
}

export function runDrawCommand(args: DrawArgs): void {
  const drop = JSON.parse(readFileSync(args.drop, 'utf8')) as {
    dropId: string;
    secretSeedHex: string;
  };
  const entries = JSON.parse(readFileSync(args.entries, 'utf8')) as Entry[];

  const result = runDraw({
    dropId: drop.dropId,
    secretSeed: hexToSeed(drop.secretSeedHex),
    entries,
    numWinners: args.numWinners,
    numWaitlist: args.numWaitlist,
  });

  writeFileSync(args.out, JSON.stringify(result, null, 2));
  console.error(
    `draw: ${drop.dropId}\n  winners: ${result.winners.length}\n  waitlist: ${result.waitlist.length}\n  out: ${args.out}`,
  );
}
