export type BranchAction = 'create' | 'reset-bot-branch' | 'append-commit' | 'comment-conflict';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_FAILURE_EXCERPT_CHARS = 3500;

function normalizeHttpsUrl(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0 || /[\s()]/.test(trimmed)) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed);

    return parsed.protocol === 'https:' ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function decideBranchAction(input: {
  branchExists: boolean;
  headAuthorLogin: string;
  botLogin: string;
  canCleanMerge: boolean;
}) {
  if (!input.branchExists) {
    return 'create' satisfies BranchAction;
  }

  const head = input.headAuthorLogin.trim().toLowerCase();
  const bot = input.botLogin.trim().toLowerCase();

  if (bot.length > 0 && head === bot) {
    return 'reset-bot-branch' satisfies BranchAction;
  }

  return (input.canCleanMerge ? 'append-commit' : 'comment-conflict') satisfies BranchAction;
}

export function buildSyncPrBody(input: {
  sourceId: string;
  fromVersion: string;
  toVersion: string;
  changelogUrl?: string;
  releaseUrl?: string;
  testsPassed: boolean;
  failureExcerpt?: string;
}) {
  const lines = [
    `## Upstream sync: \`${input.sourceId}\` (\`${input.fromVersion}\` → \`${input.toVersion}\`)`,
    '',
    `- Source: \`${input.sourceId}\``,
    `- Version transition: \`${input.fromVersion}\` → \`${input.toVersion}\``,
  ];

  const changelogUrl = normalizeHttpsUrl(input.changelogUrl);
  const releaseUrl = normalizeHttpsUrl(input.releaseUrl);

  if (changelogUrl) {
    lines.push(`- Changelog: ${changelogUrl}`);
  }

  if (releaseUrl) {
    lines.push(`- Release: ${releaseUrl}`);
  }

  lines.push('');

  if (input.testsPassed) {
    lines.push('Contract tests and build: **passed** (`pnpm build && pnpm test`).');
  } else {
    const rawExcerpt = (input.failureExcerpt ?? '').trim();

    const excerpt =
      rawExcerpt.length > MAX_FAILURE_EXCERPT_CHARS
        ? rawExcerpt.slice(-MAX_FAILURE_EXCERPT_CHARS)
        : rawExcerpt.length > 0
          ? rawExcerpt
          : 'See workflow logs for failure details.';

    lines.push(
      'Contract tests and build: **failed** (`pnpm build && pnpm test`). Applied label `docs-drift`.',
      '',
      '### Failure excerpt',
      '',
      '~~~text',
      excerpt,
      '~~~',
    );
  }

  lines.push(
    '',
    'If a contributor pushes commits to this branch, subsequent sync runs will preserve them instead of force-pushing.',
  );

  return lines.join('\n');
}

export function findStaleSyncPrNumbers(
  prs: ReadonlyArray<{ number: number; updatedAt: string; labels: readonly string[] }>,
  nowMs: number,
  maxAgeDays = 7,
) {
  const thresholdMs = maxAgeDays * MS_PER_DAY;
  const staleNumbers: number[] = [];

  for (const pr of prs) {
    if (!pr.labels.includes('upstream-sync')) {
      continue;
    }

    const updatedMs = Date.parse(pr.updatedAt);

    if (!Number.isFinite(updatedMs)) {
      continue;
    }

    if (nowMs - updatedMs > thresholdMs) {
      staleNumbers.push(pr.number);
    }
  }

  return staleNumbers.sort((left, right) => left - right);
}
