import { createHash } from 'node:crypto';
import { RaffleError } from './types.js';

export function prngFromSeed(seedHex: string): () => number {
  if (seedHex.length !== 64 || !/^[0-9a-fA-F]+$/.test(seedHex)) {
    throw new RaffleError(`invalid prng seed hex: ${seedHex}`);
  }
  const seedBytes = Buffer.from(seedHex, 'hex');
  let counter = 0;
  let buffer = Buffer.alloc(0);
  let bufferOffset = 0;

  const refill = (): void => {
    const h = createHash('sha256');
    h.update(seedBytes);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter), 0);
    h.update(counterBuf);
    buffer = h.digest();
    bufferOffset = 0;
    counter += 1;
  };

  refill();

  return (): number => {
    if (bufferOffset + 4 > buffer.length) refill();
    const v = buffer.readUInt32BE(bufferOffset);
    bufferOffset += 4;
    return v;
  };
}

export function deterministicShuffle<T>(items: ReadonlyArray<T>, seedHex: string): T[] {
  const out = [...items];
  if (out.length < 2) return out;
  const rand = prngFromSeed(seedHex);

  for (let i = out.length - 1; i > 0; i--) {
    const j = unbiasedRange(rand, i + 1);
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}

function unbiasedRange(rand: () => number, max: number): number {
  if (max <= 0) throw new RaffleError(`unbiasedRange max must be > 0, got ${max}`);
  const limit = Math.floor(0x100000000 / max) * max;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const v = rand();
    if (v < limit) return v % max;
  }
}
