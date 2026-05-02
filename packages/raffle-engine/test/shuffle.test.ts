// PROTOCOL TEST VECTOR — DO NOT MODIFY.
// The "published test vector" assertion below is the canonical conformance check
// for any independent implementation of deterministicShuffle (e.g., verifier-web).
// Changing it breaks compatibility with all past drops.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { deterministicShuffle, prngFromSeed } from '../src/shuffle.js';

describe('deterministicShuffle', () => {
  it('returns the same permutation for the same seed and input', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const seedHex = '00'.repeat(32);
    const a = deterministicShuffle(items, seedHex);
    const b = deterministicShuffle(items, seedHex);
    expect(a).toEqual(b);
  });

  it('returns the same elements (just reordered)', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const out = deterministicShuffle(items, '11'.repeat(32));
    expect([...out].sort()).toEqual([...items].sort());
  });

  it('different seeds produce different permutations (with high probability)', () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const a = deterministicShuffle(items, '00'.repeat(32));
    const b = deterministicShuffle(items, '01'.repeat(32));
    expect(a).not.toEqual(b);
  });

  it('handles empty list', () => {
    expect(deterministicShuffle([], '00'.repeat(32))).toEqual([]);
  });

  it('handles single-item list', () => {
    expect(deterministicShuffle(['x'], '00'.repeat(32))).toEqual(['x']);
  });

  it('does not mutate the input array', () => {
    const items = [1, 2, 3];
    const copy = [...items];
    deterministicShuffle(items, '00'.repeat(32));
    expect(items).toEqual(copy);
  });

  it('produces a known-good output for a published test vector', () => {
    const items = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const seedHex = createHash('sha256').update('test-vector').digest('hex');
    const out = deterministicShuffle(items, seedHex);
    // LOCKED — this is the canonical protocol test vector. Never edit.
    expect(out).toEqual([6, 3, 7, 0, 1, 8, 4, 5, 9, 2]);
  });
});

describe('prngFromSeed', () => {
  it('produces a deterministic uint32 stream for a given seed', () => {
    const a = prngFromSeed('00'.repeat(32));
    const b = prngFromSeed('00'.repeat(32));
    for (let i = 0; i < 10; i++) {
      expect(a()).toBe(b());
    }
  });

  it('different seeds produce different streams', () => {
    const a = prngFromSeed('00'.repeat(32));
    const b = prngFromSeed('01'.repeat(32));
    expect(a()).not.toBe(b());
  });
});
