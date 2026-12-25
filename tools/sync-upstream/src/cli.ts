import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pollPublicReleases, syncFromEvent, syncFromFile } from './sync.ts';

type SourceFilter = 'all' | 'inquest-mcp' | 'remand' | 'docket';

interface ParsedArgs {
  mode: 'from-file' | 'from-event' | 'poll-public';
  inputPath?: string;
  sourceFilter: SourceFilter;
  targetDir: string;
  allowDowngrade: boolean;
}

const DEFAULT_TARGET_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../src/data/upstream',
);

const VALID_SOURCES = new Set<SourceFilter>(['all', 'inquest-mcp', 'remand', 'docket']);

function parseArgs(argv: string[]) {
  let mode: ParsedArgs['mode'] | undefined;
  let inputPath: string | undefined;
  let sourceFilter: SourceFilter = 'all';
  let targetDir = DEFAULT_TARGET_DIR;
  let allowDowngrade = false;

  const setMode = (next: ParsedArgs['mode']) => {
    if (mode !== undefined) {
      throw new Error('Specify exactly one of --from-file, --from-event, or --poll-public');
    }

    mode = next;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    switch (arg) {
      case '--from-file': {
        const value = argv[++i];

        if (!value) {
          throw new Error('--from-file requires a path');
        }

        setMode('from-file');

        inputPath = path.resolve(value);

        break;
      }
      case '--from-event': {
        const value = argv[++i];

        if (!value) {
          throw new Error('--from-event requires a path');
        }

        setMode('from-event');

        inputPath = path.resolve(value);

        break;
      }
      case '--poll-public':
        setMode('poll-public');

        break;
      case '--source': {
        const value = argv[++i] as SourceFilter | undefined;

        if (!value || !VALID_SOURCES.has(value)) {
          throw new Error('--source must be one of: all, inquest-mcp, remand, docket');
        }

        sourceFilter = value;

        break;
      }
      case '--target-dir': {
        const value = argv[++i];

        if (!value) {
          throw new Error('--target-dir requires a path');
        }

        targetDir = path.resolve(value);

        break;
      }
      case '--allow-downgrade':
        allowDowngrade = true;

        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!mode) {
    throw new Error(
      'Usage: node tools/sync-upstream/src/cli.ts (--from-file <path> | --from-event <path> | --poll-public [--source <all|inquest-mcp|remand|docket>]) [--allow-downgrade]',
    );
  }

  if (mode !== 'poll-public' && sourceFilter !== 'all') {
    throw new Error('--source can only be used with --poll-public');
  }

  return { mode, inputPath, sourceFilter, targetDir, allowDowngrade } satisfies ParsedArgs;
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));

  if (parsed.mode === 'from-file') {
    const result = await syncFromFile({
      targetDir: parsed.targetDir,
      filePath: parsed.inputPath ?? '',
      allowDowngrade: parsed.allowDowngrade,
    });

    process.stdout.write(`${JSON.stringify(result)}\n`);

    return;
  }

  if (parsed.mode === 'from-event') {
    const rawEvent = fs.readFileSync(parsed.inputPath ?? '', 'utf8');

    const result = await syncFromEvent({
      targetDir: parsed.targetDir,
      payload: JSON.parse(rawEvent),
      allowDowngrade: parsed.allowDowngrade,
    });

    process.stdout.write(`${JSON.stringify(result)}\n`);

    return;
  }

  const result = await pollPublicReleases({
    targetDir: parsed.targetDir,
    sourceFilter: parsed.sourceFilter,
    allowDowngrade: parsed.allowDowngrade,
  });

  process.stdout.write(`${JSON.stringify(result)}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  process.stderr.write(`${message}\n`);

  process.exitCode = 1;
});
