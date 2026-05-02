// Pullrate verifier — vanilla JS implementation of the raffle protocol.
// MUST produce byte-identical output to @pullrate/raffle-engine.
// Uses Web Crypto API (available in browsers and Node 20+).

const subtle = globalThis.crypto.subtle;

const enc = new TextEncoder();

function hexToBytes(hex) {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new Error(`invalid hex: ${hex}`);
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, '0');
  }
  return s;
}

function concat(...arrs) {
  let len = 0;
  for (const a of arrs) len += a.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

async function sha256(...parts) {
  const buf = concat(...parts);
  const digest = await subtle.digest('SHA-256', buf);
  return new Uint8Array(digest);
}

export async function computeCommitHashJs(seedHex, dropId) {
  const seed = hexToBytes(seedHex);
  if (seed.length !== 32) throw new Error(`seed must be 32 bytes, got ${seed.length}`);
  const digest = await sha256(seed, enc.encode(dropId));
  return bytesToHex(digest);
}

export async function computeSortedEntryListHashJs(entries) {
  const sorted = [...entries].sort((a, b) => (a.personhoodId < b.personhoodId ? -1 : 1));
  const parts = [];
  for (const e of sorted) {
    parts.push(enc.encode(`${e.personhoodId} ${e.enteredAt}`));
  }
  const digest = await sha256(...parts);
  return bytesToHex(digest);
}

async function* prngStreamJs(seedHex) {
  const seed = hexToBytes(seedHex);
  let counter = 0n;
  while (true) {
    const counterBuf = new Uint8Array(8);
    new DataView(counterBuf.buffer).setBigUint64(0, counter, false);
    const digest = await sha256(seed, counterBuf);
    const dv = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
    for (let i = 0; i < 8; i++) {
      yield dv.getUint32(i * 4, false);
    }
    counter += 1n;
  }
}

async function unbiasedRangeJs(it, max) {
  if (max <= 0) throw new Error(`max must be > 0, got ${max}`);
  const limit = Math.floor(0x100000000 / max) * max;
  while (true) {
    const { value, done } = await it.next();
    if (done) throw new Error('PRNG exhausted (impossible)');
    if (value < limit) return value % max;
  }
}

export async function deterministicShuffleJs(items, seedHex) {
  const out = [...items];
  if (out.length < 2) return out;
  const it = prngStreamJs(seedHex);
  for (let i = out.length - 1; i > 0; i--) {
    const j = await unbiasedRangeJs(it, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export async function runDrawJs({ dropId, secretSeedHex, entries, numWinners, numWaitlist }) {
  if (numWinners < 0 || numWaitlist < 0) throw new Error('numWinners and numWaitlist must be >= 0');
  if (numWinners > entries.length) throw new Error('numWinners exceeds entries');
  if (numWinners + numWaitlist > entries.length) throw new Error('total exceeds entries');
  const seen = new Set();
  for (const e of entries) {
    if (seen.has(e.personhoodId)) throw new Error(`duplicate personhoodId: ${e.personhoodId}`);
    seen.add(e.personhoodId);
  }
  const sorted = [...entries].sort((a, b) => (a.personhoodId < b.personhoodId ? -1 : 1));
  const sortedEntryListHash = await computeSortedEntryListHashJs(sorted);
  const seed = hexToBytes(secretSeedHex);
  const prngSeedDigest = await sha256(seed, hexToBytes(sortedEntryListHash), enc.encode(dropId));
  const prngSeedHex = bytesToHex(prngSeedDigest);
  const shuffled = await deterministicShuffleJs(sorted, prngSeedHex);
  const commitHash = await computeCommitHashJs(secretSeedHex, dropId);
  return {
    commitHash,
    sortedEntryListHash,
    prngSeedHex,
    winners: shuffled.slice(0, numWinners),
    waitlist: shuffled.slice(numWinners, numWinners + numWaitlist),
  };
}
