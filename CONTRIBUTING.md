# Contributing to Pullrate

Pullrate's value depends on a small set of invariants. Contributions that erode any of them will be rejected, regardless of how much they improve other dimensions of the codebase.

## Invariants we will not compromise

1. **One verified human, one entry, per drop.**
2. **Speed of entry never affects outcome.** No leaderboards, streak rewards, or early-entry bonuses.
3. **The draw is publicly verifiable.** Anyone can recompute a finished draw from the published commit hash, revealed seed, and entry list.
4. **Personhood proofs are scoped per drop.** No cross-drop replay.
5. **Pullrate never touches payment data or product inventory.**

If a PR makes entries faster, lets retailers tilt a draw, removes the verifier, or stores PII beyond what personhood requires — we will close it. Open an issue to discuss before writing code.

## Development

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
```

## Tests

We use TDD. New behavior comes with a failing test first; we don't accept implementation without tests.

## Commits

- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, etc.).
- Focus the message on _why_, not what.
- Do **not** add AI / Claude / Copilot / similar attribution to commit messages, PR descriptions, or code comments. Commits and PRs are credited to the human author.

## Security

See [`SECURITY.md`](SECURITY.md) for the disclosure policy.
