import { randomBytes, createHash } from 'node:crypto';
import { RaffleError } from './types.js';

export function generateSeed(): Uint8Array {
  return new Uint8Array(randomBytes(32));
}

export function seedToHex(seed: Uint8Array): string {
  if (seed.byteLength !== 32) {
    throw new RaffleError(`seed must be 32 bytes, got ${seed.byteLength}`);
  }
  return Buffer.from(seed).toString('hex');
}

export function hexToSeed(hex: string): Uint8Array {
  if (hex.length !== 64 || !/^[0-9a-fA-F]+$/.test(hex)) {
    throw new RaffleError(`invalid seed hex: expected 64 hex chars, got "${hex}"`);
  }
  return new Uint8Array(Buffer.from(hex, 'hex'));
}

export function computeCommitHash(seed: Uint8Array, dropId: string): string {
  if (seed.byteLength !== 32) {
    throw new RaffleError(`seed must be 32 bytes, got ${seed.byteLength}`);
  }
  const h = createHash('sha256');
  h.update(seed);
  h.update(Buffer.from(dropId, 'utf8'));
  return h.digest('hex');
}
