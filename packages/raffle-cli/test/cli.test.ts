import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI = join(__dirname, '..', 'dist', 'index.js');

const run = (args: string[]): string =>
  execFileSync('node', [CLI, ...args], { encoding: 'utf8' });

beforeAll(() => {
  execFileSync('pnpm', ['-r', 'build'], {
    cwd: join(__dirname, '..', '..', '..'),
    encoding: 'utf8',
    stdio: 'pipe',
  });
});

describe('pullrate-raffle CLI', () => {
  it('shows help with no args', () => {
    const out = run(['--help']);
    expect(out).toMatch(/new-drop|draw|verify/);
  });

  it('full lifecycle: new-drop → draw → verify', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'pullrate-cli-'));
    const dropFile = join(tmp, 'drop.json');
    const entriesFile = join(tmp, 'entries.json');
    const resultFile = join(tmp, 'result.json');

    run(['new-drop', '--drop-id', 'test-drop-1', '--out', dropFile]);
    expect(existsSync(dropFile)).toBe(true);
    const drop = JSON.parse(readFileSync(dropFile, 'utf8'));
    expect(drop.dropId).toBe('test-drop-1');
    expect(drop.secretSeedHex).toMatch(/^[0-9a-f]{64}$/);
    expect(drop.commitHash).toMatch(/^[0-9a-f]{64}$/);

    const entries = Array.from({ length: 20 }, (_, i) => ({
      personhoodId: `pid-${String(i).padStart(4, '0')}`,
      enteredAt: `2026-05-15T18:00:${String(i % 60).padStart(2, '0')}Z`,
    }));
    writeFileSync(entriesFile, JSON.stringify(entries));

    run([
      'draw',
      '--drop',
      dropFile,
      '--entries',
      entriesFile,
      '--num-winners',
      '5',
      '--num-waitlist',
      '3',
      '--out',
      resultFile,
    ]);
    const result = JSON.parse(readFileSync(resultFile, 'utf8'));
    expect(result.winners.length).toBe(5);
    expect(result.waitlist.length).toBe(3);
    expect(result.commitHash).toBe(drop.commitHash);

    const verifyOut = run([
      'verify',
      '--drop',
      dropFile,
      '--entries',
      entriesFile,
      '--result',
      resultFile,
    ]);
    expect(verifyOut).toMatch(/VERIFIED/);
  });

  it('verify fails on tampered winners', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'pullrate-cli-'));
    const dropFile = join(tmp, 'drop.json');
    const entriesFile = join(tmp, 'entries.json');
    const resultFile = join(tmp, 'result.json');

    run(['new-drop', '--drop-id', 'tamper-test', '--out', dropFile]);
    const entries = Array.from({ length: 10 }, (_, i) => ({
      personhoodId: `pid-${i}`,
      enteredAt: `2026-01-01T00:00:0${i}Z`,
    }));
    writeFileSync(entriesFile, JSON.stringify(entries));
    run([
      'draw',
      '--drop',
      dropFile,
      '--entries',
      entriesFile,
      '--num-winners',
      '3',
      '--num-waitlist',
      '0',
      '--out',
      resultFile,
    ]);

    const result = JSON.parse(readFileSync(resultFile, 'utf8'));
    result.winners[0].personhoodId = 'pid-tampered';
    writeFileSync(resultFile, JSON.stringify(result));

    expect(() =>
      run(['verify', '--drop', dropFile, '--entries', entriesFile, '--result', resultFile]),
    ).toThrow();
  });
});
