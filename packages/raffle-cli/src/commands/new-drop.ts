import { writeFileSync } from 'node:fs';
import { generateSeed, seedToHex, computeCommitHash } from '@pullrate/raffle-engine';

export interface NewDropArgs {
  dropId: string;
  out: string;
}

export function runNewDrop(args: NewDropArgs): void {
  const seed = generateSeed();
  const secretSeedHex = seedToHex(seed);
  const commitHash = computeCommitHash(seed, args.dropId);
  const drop = {
    dropId: args.dropId,
    secretSeedHex,
    commitHash,
    createdAt: new Date().toISOString(),
  };
  writeFileSync(args.out, JSON.stringify(drop, null, 2));
  console.error(`new-drop: ${args.dropId}\n  commit_hash: ${commitHash}\n  out: ${args.out}`);
}
