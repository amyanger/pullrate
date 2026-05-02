# Pullrate Verifier Protocol

This document specifies the commit-reveal and shuffle protocol. Any independent implementation must reproduce the locked test vector in `packages/raffle-engine/test/shuffle.test.ts`.

## Commit-reveal

At drop creation:

1. Generate `secret_seed`: 32 random bytes from a CSPRNG.
2. Compute `commit_hash = SHA-256(secret_seed || drop_id)` where `drop_id` is encoded as UTF-8.
3. Publish `commit_hash` and `drop_id` on the drop page. Store `secret_seed` encrypted server-side.

At window close:

1. Reveal `secret_seed` by publishing it on the drop page alongside `commit_hash`.
2. Anyone can verify `SHA-256(revealed_seed || drop_id) == commit_hash`.

## Sorted entry list hash

Given a list of entries `[{personhoodId, enteredAt}, ...]`:

1. Sort entries lexicographically by `personhoodId`.
2. For each entry, append the UTF-8 bytes of `"<personhoodId> <enteredAt>"` (single ASCII space separator) to a SHA-256 stream.
3. `sorted_entry_list_hash = SHA-256(stream)`, hex-encoded.

The order independence is intentional: a tampering retailer cannot change the draw by re-ordering entries. Note: `personhoodId` and `enteredAt` are produced by Pullrate (`personhoodId` is a hex HMAC digest; `enteredAt` is an ISO-8601 timestamp), neither contains a space, so the separator is unambiguous.

## PRNG seed

`prng_seed = SHA-256(secret_seed || hex_decode(sorted_entry_list_hash) || drop_id_utf8)`, hex-encoded.

## PRNG construction

A deterministic uint32 stream:

1. `counter` starts at 0 (a 64-bit unsigned integer).
2. Compute `block = SHA-256(seed_bytes || counter_be64)` where `counter_be64` is the counter encoded big-endian as 8 bytes.
3. The block yields 8 uint32 values (big-endian, 4 bytes each).
4. When the block is exhausted, increment `counter` and recompute.

## Unbiased range

For uniform `[0, max)` from the uint32 stream:

1. `limit = floor(2^32 / max) * max`.
2. Pull next uint32 `v` from the stream. If `v >= limit`, discard and pull again.
3. Return `v % max`.

## Fisher-Yates shuffle

For an array of length `n >= 2`, with PRNG seeded by `prng_seed`:

```
for i in n-1 downto 1:
    j = unbiased_range(prng, i+1)
    swap items[i] and items[j]
```

## Draw

1. Validate: `numWinners >= 0`, `numWaitlist >= 0`, no duplicate `personhoodId`s, `numWinners + numWaitlist <= entries.length`.
2. Sort entries lexicographically by `personhoodId`.
3. Compute `sorted_entry_list_hash`.
4. Derive `prng_seed`.
5. Shuffle the sorted entries with the deterministic Fisher-Yates above.
6. `winners = shuffled[0:numWinners]`, `waitlist = shuffled[numWinners:numWinners+numWaitlist]`.

## Locked test vector

Input:

- `items = [0,1,2,3,4,5,6,7,8,9]`
- `seed_hex = SHA-256("test-vector")` (UTF-8 encoded), hex.
- `unbiased_range` and Fisher-Yates per above.

**Expected output: `[6, 3, 7, 0, 1, 8, 4, 5, 9, 2]`**

This is the canonical conformance check. Any independent implementation must produce this exact array. See `packages/raffle-engine/test/shuffle.test.ts`. Any change to that vector is a protocol break and requires a major-version bump.
