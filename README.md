# Pullrate

A fair drop platform for limited-stock retail. Pullrate is a proof-of-personhood raffle: every verified human gets exactly one entry, winners are drawn at random in a publicly-verifiable way, and **speed is irrelevant** — entering at second 1 has the same odds as entering at the last second of the window.

## Why this exists

Limited-stock online drops (Pokémon TCG, sneakers, GPUs, concert merch) are dominated by scalper bots. Speed-based defenses keep failing because _one human can be made to look like 10,000 humans_. Pullrate flips the problem: stop racing on speed, race on identity. Multiplying identity is prohibitively expensive; multiplying IPs is not.

## What this repo contains (Phase 0+1)

This repo currently ships the **cryptographic core** of Pullrate as three independent packages:

- **`@pullrate/raffle-engine`** — Pure TypeScript library. Deterministic Fisher-Yates shuffle keyed by `SHA-256(secret_seed || sorted_entry_list_hash || drop_id)`. No I/O, no network, no dependencies.
- **`@pullrate/raffle-cli`** — `pullrate-raffle` command-line tool. `new-drop`, `draw`, `verify` commands.
- **`@pullrate/verifier-web`** — Static HTML page + vanilla JS that re-implements the protocol. Anyone can audit a draw locally without trusting our npm package.

Personhood verification, entry service, fulfillment, and the retailer dashboard ship in later phases.

## Quick start

```bash
# Install
pnpm install

# Build everything
pnpm build

# Run all tests
pnpm test

# Try the CLI
node packages/raffle-cli/dist/index.js new-drop --drop-id demo --out drop.json
echo '[{"personhoodId":"a","enteredAt":"2026-01-01T00:00:00Z"},{"personhoodId":"b","enteredAt":"2026-01-01T00:00:01Z"},{"personhoodId":"c","enteredAt":"2026-01-01T00:00:02Z"}]' > entries.json
node packages/raffle-cli/dist/index.js draw --drop drop.json --entries entries.json --num-winners 1 --num-waitlist 1 --out result.json
node packages/raffle-cli/dist/index.js verify --drop drop.json --entries entries.json --result result.json
```

Open `packages/verifier-web/public/index.html` in any browser to verify a draw locally.

## Protocol

See [`docs/verifier-protocol.md`](docs/verifier-protocol.md) for the commit-reveal and shuffle specification, including the locked test vector that any conforming implementation must reproduce.

## License

[Apache 2.0](LICENSE).

## Status

Pre-alpha. Cryptographic core is complete and tested. Personhood verification, entry service, fulfillment, and dashboard are in-progress.
