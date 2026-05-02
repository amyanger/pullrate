#!/usr/bin/env node
import { runNewDrop } from './commands/new-drop.js';
import { runDrawCommand } from './commands/draw.js';
import { runVerify } from './commands/verify.js';

interface ParsedArgs {
  command: string;
  flags: Record<string, string>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const command = argv[2] ?? '';
  const flags: Record<string, string> = {};
  for (let i = 3; i < argv.length; i += 2) {
    const key = argv[i];
    const val = argv[i + 1];
    if (!key || !key.startsWith('--')) continue;
    if (val === undefined) continue;
    flags[key.slice(2)] = val;
  }
  return { command, flags };
}

function requireFlag(flags: Record<string, string>, name: string): string {
  const v = flags[name];
  if (v === undefined) {
    console.error(`missing required flag: --${name}`);
    process.exit(64);
  }
  return v;
}

function help(): void {
  console.log(`pullrate-raffle <command>

Commands:
  new-drop  --drop-id <id> --out <file>
            Generate a fresh seed and commit hash for a new drop.

  draw      --drop <drop.json> --entries <entries.json>
            --num-winners <n> --num-waitlist <m> --out <result.json>
            Run a deterministic raffle and write the result.

  verify    --drop <drop.json> --entries <entries.json> --result <result.json>
            Re-derive the draw and confirm it matches.
`);
}

const { command, flags } = parseArgs(process.argv);

try {
  switch (command) {
    case 'new-drop':
      runNewDrop({ dropId: requireFlag(flags, 'drop-id'), out: requireFlag(flags, 'out') });
      break;
    case 'draw':
      runDrawCommand({
        drop: requireFlag(flags, 'drop'),
        entries: requireFlag(flags, 'entries'),
        numWinners: Number(requireFlag(flags, 'num-winners')),
        numWaitlist: Number(requireFlag(flags, 'num-waitlist')),
        out: requireFlag(flags, 'out'),
      });
      break;
    case 'verify':
      runVerify({
        drop: requireFlag(flags, 'drop'),
        entries: requireFlag(flags, 'entries'),
        result: requireFlag(flags, 'result'),
      });
      break;
    case '--help':
    case '-h':
    case '':
      help();
      break;
    default:
      console.error(`unknown command: ${command}`);
      help();
      process.exit(64);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
