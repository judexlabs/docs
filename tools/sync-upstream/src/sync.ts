import { timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { canonicalizeJson, sha256Hex } from './canonical.ts';
import {
  getManifestVersion,
  PUBLIC_REPO_ALLOWLIST,
  type SourceId,
  type UpstreamManifest,
  validateManifest,
} from './schema.ts';
import { compareSemver } from './semver.ts';

type PublicSourceId = keyof typeof PUBLIC_REPO_ALLOWLIST;

type JsonFetcher = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const DEFAULT_ASSET_NAME = 'docs-manifest.json';
const HEX_SHA256 = /^[a-f0-9]{64}$/;
const SAFE_ASSET_NAME = /^[A-Za-z0-9._-]+$/;

export interface SyncResult {
  sourceId: SourceId;
  version: string;
  changed: boolean;
  path: string;
  sha256: string;
}

export interface PollItemResult {
  sourceId: PublicSourceId;
  status: 'synced' | 'skipped';
  changed: boolean;
  version?: string;
  path?: string;
  sha256?: string;
  reason?: string;
}

export interface PollResult {
  results: PollItemResult[];
}

function isPublicSourceId(value: unknown): value is PublicSourceId {
  return value === 'inquest-mcp' || value === 'remand' || value === 'docket';
}

function verifySha256Match(actual: string, expected: string) {
  if (!HEX_SHA256.test(expected)) {
    throw new Error('Invalid SHA-256 digest format in event payload');
  }

  const actualBuf = Buffer.from(actual, 'hex');
  const expectedBuf = Buffer.from(expected, 'hex');

  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    throw new Error(`SHA-256 mismatch: expected ${expected}, computed ${actual}`);
  }
}

function writeSnapshotIfChanged(
  targetDir: string,
  manifest: UpstreamManifest,
  allowDowngrade: boolean,
) {
  const canonical = canonicalizeJson(manifest);
  const sha256 = sha256Hex(canonical);
  const version = getManifestVersion(manifest);
  const destPath = path.join(targetDir, `${manifest.sourceId}.json`);

  if (fs.existsSync(destPath)) {
    const existingText = fs.readFileSync(destPath, 'utf8');

    if (existingText === canonical) {
      return {
        sourceId: manifest.sourceId,
        version,
        changed: false,
        path: destPath,
        sha256,
      } satisfies SyncResult;
    }

    const existingManifest = validateManifest(JSON.parse(existingText));
    const previousVersion = getManifestVersion(existingManifest);

    if (!allowDowngrade && compareSemver(version, previousVersion) < 0) {
      throw new Error(
        `Refusing SemVer downgrade for ${manifest.sourceId}: ${previousVersion} -> ${version}`,
      );
    }
  }

  fs.mkdirSync(targetDir, { recursive: true });

  const tempPath = path.join(targetDir, `.${manifest.sourceId}.${process.pid}.${Date.now()}.tmp`);

  fs.writeFileSync(tempPath, canonical, 'utf8');

  fs.renameSync(tempPath, destPath);

  return {
    sourceId: manifest.sourceId,
    version,
    changed: true,
    path: destPath,
    sha256,
  } satisfies SyncResult;
}

async function fetchJsonAsset(fetcher: JsonFetcher, repo: string, tag: string, assetName: string) {
  if (!SAFE_ASSET_NAME.test(assetName) || assetName.includes('..')) {
    throw new Error(`Unsafe release assetName: ${assetName}`);
  }

  const encodedTag = encodeURIComponent(tag);
  const encodedAsset = encodeURIComponent(assetName);
  const url = `https://github.com/${repo}/releases/download/${encodedTag}/${encodedAsset}`;

  const response = await fetcher(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'judexlabs-docs-sync',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }

  return response.json();
}

export async function syncFromFile(options: {
  targetDir: string;
  filePath: string;
  allowDowngrade?: boolean;
}) {
  const rawText = fs.readFileSync(options.filePath, 'utf8');
  const manifest = validateManifest(JSON.parse(rawText));

  return writeSnapshotIfChanged(options.targetDir, manifest, options.allowDowngrade ?? false);
}

export async function syncFromEvent(options: {
  targetDir: string;
  payload: unknown;
  allowDowngrade?: boolean;
  fetcher?: JsonFetcher;
}) {
  if (
    typeof options.payload !== 'object' ||
    options.payload === null ||
    Array.isArray(options.payload)
  ) {
    throw new Error('Event payload must be a JSON object');
  }

  const payload = options.payload as Record<string, unknown>;
  const allowDowngrade = options.allowDowngrade ?? false;

  if (payload.sourceId === 'inquest-extension') {
    if (typeof payload.sha256 !== 'string') {
      throw new Error('inquest-extension event requires sha256');
    }

    if (typeof payload.manifest !== 'object' || payload.manifest === null) {
      throw new Error('inquest-extension event requires manifest object');
    }

    const canonical = canonicalizeJson(payload.manifest);

    verifySha256Match(sha256Hex(canonical), payload.sha256);

    const manifest = validateManifest(payload.manifest);

    if (manifest.sourceId !== 'inquest-extension') {
      throw new Error(`Expected manifest sourceId "inquest-extension", got "${manifest.sourceId}"`);
    }

    return writeSnapshotIfChanged(options.targetDir, manifest, allowDowngrade);
  }

  if (!isPublicSourceId(payload.sourceId)) {
    throw new Error(`Unsupported event sourceId: ${String(payload.sourceId)}`);
  }

  const allowedRepo = PUBLIC_REPO_ALLOWLIST[payload.sourceId];

  if (payload.repo !== undefined && payload.repo !== allowedRepo) {
    throw new Error(`Disallowed repo ${JSON.stringify(payload.repo)} for ${payload.sourceId}`);
  }

  if (typeof payload.tag !== 'string' || payload.tag.trim().length === 0) {
    throw new Error(`Event for ${payload.sourceId} requires non-empty tag`);
  }

  if (payload.assetName !== undefined && typeof payload.assetName !== 'string') {
    throw new Error(`Event assetName for ${payload.sourceId} must be a string`);
  }

  const assetName = payload.assetName ?? DEFAULT_ASSET_NAME;
  const fetcher: JsonFetcher = options.fetcher ?? globalThis.fetch;

  const rawManifest = await fetchJsonAsset(fetcher, allowedRepo, payload.tag, assetName);

  const manifest = validateManifest(rawManifest);

  if (manifest.sourceId !== payload.sourceId) {
    throw new Error(
      `Fetched manifest sourceId "${manifest.sourceId}" does not match event "${payload.sourceId}"`,
    );
  }

  return writeSnapshotIfChanged(options.targetDir, manifest, allowDowngrade);
}

interface GitHubRelease {
  tag_name?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  published_at?: unknown;
  assets?: unknown;
}

function findManifestRelease(releases: unknown) {
  if (!Array.isArray(releases)) {
    throw new Error('GitHub releases response must be an array');
  }

  const candidates = releases
    .filter((item): item is GitHubRelease => typeof item === 'object' && item !== null)
    .filter((rel) => rel.draft !== true && rel.prerelease !== true)
    .map((rel, index) => {
      const published = typeof rel.published_at === 'string' ? Date.parse(rel.published_at) : NaN;

      return { rel, index, timestamp: Number.isNaN(published) ? -Infinity : published };
    })
    .sort((a, b) => (a.timestamp === b.timestamp ? a.index - b.index : b.timestamp - a.timestamp));

  for (const { rel } of candidates) {
    if (typeof rel.tag_name !== 'string' || !Array.isArray(rel.assets)) {
      continue;
    }

    const asset = rel.assets.find(
      (entry): entry is { name: string } =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>).name === DEFAULT_ASSET_NAME,
    );

    if (asset) {
      return { tag: rel.tag_name, assetName: asset.name };
    }
  }

  return null;
}

export async function pollPublicReleases(options: {
  targetDir: string;
  sourceFilter?: 'all' | PublicSourceId;
  allowDowngrade?: boolean;
  fetcher?: JsonFetcher;
}) {
  const filter = options.sourceFilter ?? 'all';

  const sources: PublicSourceId[] =
    filter === 'all' ? ['inquest-mcp', 'remand', 'docket'] : [filter];

  const allowDowngrade = options.allowDowngrade ?? false;
  const fetcher: JsonFetcher = options.fetcher ?? globalThis.fetch;
  const results: PollItemResult[] = [];

  for (const sourceId of sources) {
    const repo = PUBLIC_REPO_ALLOWLIST[sourceId];

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'judexlabs-docs-sync',
    };

    const token = process.env.GITHUB_TOKEN;

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetcher(`https://api.github.com/repos/${repo}/releases?per_page=20`, {
      headers,
    });

    if (response.status === 404) {
      results.push({
        sourceId,
        status: 'skipped',
        changed: false,
        reason: 'releases endpoint returned 404',
      });

      continue;
    }

    if (!response.ok) {
      throw new Error(`Failed to list releases for ${repo}: HTTP ${response.status}`);
    }

    const match = findManifestRelease(await response.json());

    if (!match) {
      results.push({
        sourceId,
        status: 'skipped',
        changed: false,
        reason: `no stable release contains ${DEFAULT_ASSET_NAME}`,
      });

      continue;
    }

    const rawManifest = await fetchJsonAsset(fetcher, repo, match.tag, match.assetName);

    const manifest = validateManifest(rawManifest);

    if (manifest.sourceId !== sourceId) {
      throw new Error(
        `Fetched manifest sourceId "${manifest.sourceId}" does not match expected "${sourceId}"`,
      );
    }

    const syncResult = writeSnapshotIfChanged(options.targetDir, manifest, allowDowngrade);

    results.push({
      sourceId,
      status: 'synced',
      changed: syncResult.changed,
      version: syncResult.version,
      path: syncResult.path,
      sha256: syncResult.sha256,
    });
  }

  return { results } satisfies PollResult;
}
