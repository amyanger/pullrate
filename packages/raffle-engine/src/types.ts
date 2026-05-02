export type DropId = string;

export type PersonhoodId = string;

export interface Entry {
  personhoodId: PersonhoodId;
  enteredAt: string;
}

export interface DrawInput {
  dropId: DropId;
  secretSeed: Uint8Array;
  entries: ReadonlyArray<Entry>;
  numWinners: number;
  numWaitlist: number;
}

export interface DrawResult {
  dropId: DropId;
  commitHash: string;
  revealedSeedHex: string;
  sortedEntryListHash: string;
  prngSeedHex: string;
  winners: ReadonlyArray<Entry>;
  waitlist: ReadonlyArray<Entry>;
}

export class RaffleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RaffleError';
  }
}
