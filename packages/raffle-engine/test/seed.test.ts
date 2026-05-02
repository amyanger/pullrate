import { describe, it, expect } from 'vitest';
import { generateSeed, computeCommitHash, seedToHex, hexToSeed } from '../src/seed.js';

describe('generateSeed', () => {
  it('returns 32 bytes', () => {
    expect(generateSeed().byteLength).toBe(32);
  });

  it('returns different seeds on successive calls', () => {
    const a = seedToHex(generateSeed());
    const b = seedToHex(generateSeed());
    expect(a).not.toBe(b);
  });
});

describe('seedToHex / hexToSeed', () => {
  it('roundtrips a known seed', () => {
    const original = new Uint8Array(32).fill(0xab);
    const hex = seedToHex(original);
    expect(hex).toBe('ab'.repeat(32));
    const restored = hexToSeed(hex);
    expect(restored).toEqual(original);
  });

  it('rejects invalid hex length', () => {
    expect(() => hexToSeed('abcd')).toThrow();
  });
});

describe('computeCommitHash', () => {
  it('produces a stable hex digest for known input', () => {
    const seed = new Uint8Array(32).fill(0x00);
    const hash = computeCommitHash(seed, 'drop-123');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(computeCommitHash(seed, 'drop-123'));
  });

  it('different seeds produce different hashes', () => {
    const a = computeCommitHash(new Uint8Array(32).fill(0x00), 'drop-x');
    const b = computeCommitHash(new Uint8Array(32).fill(0x01), 'drop-x');
    expect(a).not.toBe(b);
  });

  it('different drop IDs produce different hashes', () => {
    const seed = new Uint8Array(32).fill(0x00);
    expect(computeCommitHash(seed, 'a')).not.toBe(computeCommitHash(seed, 'b'));
  });
});
