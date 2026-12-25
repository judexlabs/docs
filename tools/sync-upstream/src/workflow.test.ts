import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vite-plus/test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const WORKFLOW_PATH = path.join(REPO_ROOT, '.github', 'workflows', 'sync-upstream.yml');
const WORKFLOW_TEXT = fs.readFileSync(WORKFLOW_PATH, 'utf8');
const PR_SYNC_TEXT = fs.readFileSync(path.join(import.meta.dirname, 'pr-sync.ts'), 'utf8');

function extractTopLevelBlock(yamlText: string, key: string) {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const startIndex = lines.findIndex((line) => line === `${key}:`);

  if (startIndex === -1) {
    throw new Error(`Could not find top-level key "${key}".`);
  }

  const blockLines = [lines[startIndex] ?? ''];

  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';

    if (line.length > 0 && !line.startsWith(' ')) {
      break;
    }

    blockLines.push(line);
  }

  return blockLines.join('\n').trimEnd();
}

function extractStepBlock(yamlText: string, stepName: string) {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const startIndex = lines.findIndex((line) => line === `      - name: ${stepName}`);

  if (startIndex === -1) {
    throw new Error(`Could not find step "${stepName}".`);
  }

  const blockLines = [lines[startIndex] ?? ''];

  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';

    if (line.length === 0) {
      blockLines.push('');

      continue;
    }

    if (!line.startsWith('        ')) {
      break;
    }

    blockLines.push(line);
  }

  return blockLines.join('\n').trimEnd();
}

function extractAllRunScripts(yamlText: string) {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const scripts: { step: string; script: string }[] = [];
  let currentStep = '<unknown>';

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const stepMatch = /^      - name: (.+)$/.exec(line);

    if (stepMatch) {
      currentStep = stepMatch[1] ?? '<unknown>';
    }

    if (line.trim() === 'run: |') {
      const indentMatch = /^(\s*)run: \|$/.exec(line);
      const bodyIndent = `${indentMatch?.[1] ?? ''}  `;
      const scriptLines: string[] = [];

      for (let j = index + 1; j < lines.length; j += 1) {
        const bodyLine = lines[j] ?? '';

        if (bodyLine.length === 0) {
          scriptLines.push('');

          continue;
        }

        if (!bodyLine.startsWith(bodyIndent)) {
          index = j - 1;

          break;
        }

        scriptLines.push(bodyLine.slice(bodyIndent.length));
      }

      scripts.push({ step: currentStep, script: scriptLines.join('\n') });
    }
  }

  return scripts;
}

describe('docs sync-upstream workflow contract', () => {
  it('configures exact triggers without pull_request and per-source non-canceling concurrency', () => {
    const onBlock = extractTopLevelBlock(WORKFLOW_TEXT, 'on');
    const concurrencyBlock = extractTopLevelBlock(WORKFLOW_TEXT, 'concurrency');

    expect(onBlock).toContain('repository_dispatch:');

    expect(onBlock).toContain('- upstream-manifest-updated');

    expect(onBlock).toContain('schedule:');

    expect(onBlock).toContain("- cron: '0 2 * * 1'");

    expect(onBlock).toContain('workflow_dispatch:');

    expect(onBlock).toContain('source:');

    expect(onBlock).toContain('allow_downgrade:');

    expect(onBlock).not.toMatch(/^\s*pull_request:/m);

    expect(concurrencyBlock).toContain('github.event.client_payload.sourceId');

    expect(concurrencyBlock).toContain('inputs.source');

    expect(concurrencyBlock).toContain('cancel-in-progress: false');
  });

  it('mints a SHA-pinned self-only App token and disables persisted checkout credentials', () => {
    const tokenStep = extractStepBlock(WORKFLOW_TEXT, 'Mint self-only docs-sync GitHub App token');
    const checkoutStep = extractStepBlock(WORKFLOW_TEXT, 'Checkout repository');

    expect(tokenStep).toContain(
      'uses: actions/create-github-app-token@acaece7d8da19e4b5d04e168913c70a76932682e',
    );

    expect(tokenStep).toContain('app-id: ${{ vars.DOCS_SYNC_APP_ID }}');

    expect(tokenStep).toContain('private-key: ${{ secrets.DOCS_SYNC_APP_PRIVATE_KEY }}');

    expect(tokenStep).toContain('owner: judexlabs');

    expect(tokenStep).toContain('repositories: ${{ github.event.repository.name }}');

    expect(tokenStep).toContain('permission-contents: write');

    expect(tokenStep).toContain('permission-pull-requests: write');

    expect(tokenStep).toContain('permission-issues: write');

    expect(checkoutStep).toContain('uses: actions/checkout@v7');

    expect(checkoutStep).toContain('ref: release');

    expect(checkoutStep).toContain('persist-credentials: false');
  });

  it('ensures required labels exist before syncing and checks stale PRs on schedule', () => {
    const labelsStep = extractStepBlock(WORKFLOW_TEXT, 'Ensure sync labels exist');
    const staleStep = extractStepBlock(WORKFLOW_TEXT, 'Check stale upstream-sync PRs');

    expect(labelsStep).toContain('upstream-sync');

    expect(labelsStep).toContain('docs-drift');

    expect(labelsStep).toContain('stale-drift');

    expect(staleStep).toContain("if: always() && github.event_name == 'schedule'");

    expect(staleStep).toContain('findStaleSyncPrNumbers');

    expect(staleStep).toContain('stale-drift');

    expect(staleStep).toContain('GITHUB_STEP_SUMMARY');
  });

  it('invokes docs CLI flags verbatim, verifies full branch history, uses workflow token for reads, and opens PRs on failing tests', () => {
    const syncStep = extractStepBlock(WORKFLOW_TEXT, 'Sync upstream snapshots and update PRs');

    expect(WORKFLOW_TEXT.replace(/\r\n/g, '\n').trimEnd().split('\n').length).toBeLessThanOrEqual(
      500,
    );

    expect(syncStep).toContain('GITHUB_TOKEN: ${{ github.token }}');

    expect(syncStep).toContain('node tools/sync-upstream/src/cli.ts --from-event');

    expect(syncStep).toContain('node tools/sync-upstream/src/cli.ts --poll-public --source');

    expect(syncStep).toContain('--allow-downgrade');

    expect(syncStep).toContain('set +e');

    expect(syncStep).toContain('pnpm build');

    expect(syncStep).toContain('pnpm test');

    expect(syncStep).toContain('docs-drift');

    expect(syncStep).toContain('decideBranchAction');

    expect(syncStep).toContain('buildSyncPrBody');

    expect(syncStep).toContain('repos/${REPO}/compare/release...${BRANCH}');

    expect(syncStep).toContain('isBot(tip?.author)');

    expect(syncStep).toContain('isBot(tip?.committer)');

    expect(syncStep).toContain('commits.length >= aheadBy');

    expect(syncStep).toContain('commits.every((c) => isBot(c?.author) && isBot(c?.committer))');

    expect(syncStep).toContain('"non-bot-history"');

    expect(syncStep).toContain('--force-with-lease="refs/heads/${BRANCH}:${EXPECTED_REMOTE_SHA}"');

    expect(syncStep).not.toMatch(/git(?:_auth)?\s+push[^\n]*(?:--force(?![\w-])|\s-f(?![\w-]))/);
  });

  let runScripts: { step: string; script: string }[];
  let syntaxChecks: { step: string; status: number | null; stderr: string }[];

  beforeAll(() => {
    runScripts = extractAllRunScripts(WORKFLOW_TEXT);

    syntaxChecks = runScripts.map(({ step, script }) => {
      const result = spawnSync('bash', ['-n'], {
        input: script,
        encoding: 'utf8',
      });

      return { step, status: result.status, stderr: result.stderr };
    });
  });

  it('avoids shell interpolation in every run block and passes bash -n', () => {
    expect(runScripts.length).toBeGreaterThanOrEqual(3);

    for (const { step, script } of runScripts) {
      expect(script, `Step "${step}" must not contain \${{`).not.toContain('${{');
    }

    for (const { step, status, stderr } of syntaxChecks) {
      expect(status, `bash -n failed for step "${step}": ${stderr}`).toBe(0);
    }
  });

  it('contains zero private-repo or local-path literals in public docs sync artifacts', () => {
    const privateRepoRe = new RegExp(
      `${['judexlabs', 'inquest'].join('/')}(?!(?:-mcp|-protocol)(?=$|[^a-zA-Z0-9_-]))`,
      'i',
    );

    const forbidden = [
      ['', 'Users', ''].join('/'),
      ['', 'home', ''].join('/'),
      ['file:..', ''].join('/'),
      ['@judexlabs', 'inquest-extension'].join('/'),
      ['@judexlabs', 'inquest-core'].join('/'),
    ];

    for (const [label, text] of [
      ['sync-upstream.yml', WORKFLOW_TEXT],
      ['pr-sync.ts', PR_SYNC_TEXT],
    ] as const) {
      expect(privateRepoRe.test(text), `${label} must not reference private repo`).toBe(false);

      for (const token of forbidden) {
        expect(text.toLowerCase().includes(token.toLowerCase()), `${label}: ${token}`).toBe(false);
      }
    }
  });
});
