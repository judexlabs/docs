import { describe, expect, it } from 'vite-plus/test';
import { buildSyncPrBody, decideBranchAction, findStaleSyncPrNumbers } from './pr-sync.ts';

describe('decideBranchAction', () => {
  it('returns create when the branch does not exist', () => {
    expect(
      decideBranchAction({
        branchExists: false,
        headAuthorLogin: '',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: false,
      }),
    ).toBe('create');
  });

  it('returns reset-bot-branch when the existing branch head was authored by the bot', () => {
    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: 'judexlabs-docs-sync[bot]',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: false,
      }),
    ).toBe('reset-bot-branch');

    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: 'JudexLabs-Docs-Sync[bot]',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: false,
      }),
    ).toBe('reset-bot-branch');
  });

  it('returns append-commit when a human authored the branch head and merge is clean', () => {
    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: 'alice',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: true,
      }),
    ).toBe('append-commit');
  });

  it('returns comment-conflict when a human authored the branch head and merge conflicts', () => {
    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: 'alice',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: false,
      }),
    ).toBe('comment-conflict');
  });

  it('treats unknown or empty head author login as non-bot so commits are never force-pushed', () => {
    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: '',
        botLogin: 'judexlabs-docs-sync[bot]',
        canCleanMerge: false,
      }),
    ).toBe('comment-conflict');

    expect(
      decideBranchAction({
        branchExists: true,
        headAuthorLogin: '',
        botLogin: '',
        canCleanMerge: false,
      }),
    ).toBe('comment-conflict');
  });
});

describe('buildSyncPrBody', () => {
  it('includes version transition and optional changelog and release URLs when tests pass', () => {
    const body = buildSyncPrBody({
      sourceId: 'inquest-mcp',
      fromVersion: '0.3.0',
      toVersion: '0.4.0',
      changelogUrl:
        'https://github.com/judexlabs/inquest-mcp/blob/release/packages/mcp/CHANGELOG.md',
      releaseUrl:
        'https://github.com/judexlabs/inquest-mcp/releases/tag/@judexlabs/inquest-mcp@0.4.0',
      testsPassed: true,
    });

    expect(body).toContain('inquest-mcp');

    expect(body).toContain('0.3.0');

    expect(body).toContain('0.4.0');

    expect(body).toContain(
      'https://github.com/judexlabs/inquest-mcp/blob/release/packages/mcp/CHANGELOG.md',
    );

    expect(body).toContain(
      'https://github.com/judexlabs/inquest-mcp/releases/tag/@judexlabs/inquest-mcp@0.4.0',
    );

    expect(body).toContain('passed');

    expect(body).not.toContain('docs-drift');
  });

  it('omits changelog and release URL lines when not supplied', () => {
    const body = buildSyncPrBody({
      sourceId: 'inquest-extension',
      fromVersion: '0.3.0',
      toVersion: '0.3.1',
      testsPassed: true,
    });

    expect(body).toContain('inquest-extension');

    expect(body).toContain('0.3.0');

    expect(body).toContain('0.3.1');

    expect(body).not.toContain('Changelog:');

    expect(body).not.toContain('Release:');
  });

  it('includes docs-drift notice and failure excerpt when tests fail', () => {
    const body = buildSyncPrBody({
      sourceId: 'remand',
      fromVersion: '0.1.0',
      toVersion: '0.2.0',
      testsPassed: false,
      failureExcerpt:
        'FAIL src/test/remand-contracts.test.ts\nAssertionError: expected 15 to be 16',
    });

    expect(body).toContain('failed');

    expect(body).toContain('docs-drift');

    expect(body).toContain('FAIL src/test/remand-contracts.test.ts');

    expect(body).toContain('AssertionError: expected 15 to be 16');
  });
});

describe('findStaleSyncPrNumbers', () => {
  const nowMs = Date.parse('2026-12-24T02:00:00Z');

  it('returns only upstream-sync PRs strictly older than maxAgeDays (default 7)', () => {
    const prs = [
      {
        number: 12,
        updatedAt: '2026-12-16T01:59:59Z',
        labels: ['upstream-sync'],
      },
      {
        number: 15,
        updatedAt: '2026-12-17T02:00:00Z',
        labels: ['upstream-sync'],
      },
      {
        number: 18,
        updatedAt: '2026-12-10T00:00:00Z',
        labels: ['enhancement'],
      },
      {
        number: 7,
        updatedAt: '2026-12-15T12:00:00Z',
        labels: ['upstream-sync', 'docs-drift'],
      },
      {
        number: 22,
        updatedAt: 'not-a-timestamp',
        labels: ['upstream-sync'],
      },
    ];

    expect(findStaleSyncPrNumbers(prs, nowMs)).toEqual([7, 12]);

    expect(findStaleSyncPrNumbers(prs, nowMs, 3)).toEqual([7, 12, 15]);
  });
});
