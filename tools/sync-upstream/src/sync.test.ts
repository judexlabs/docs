import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { canonicalizeJson, sha256Hex } from './canonical.ts';
import { compareSemver, getMajorMinor, parseSemver } from './semver.ts';
import { validateManifest } from './schema.ts';
import { pollPublicReleases, syncFromEvent, syncFromFile } from './sync.ts';

const tempDirs: string[] = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judex-docs-sync-test-'));

  tempDirs.push(dir);

  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();

    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function createValidInquestMcp(version = '0.3.0') {
  return {
    schemaVersion: 1,
    sourceId: 'inquest-mcp',
    productId: 'inquest',
    repo: 'judexlabs/inquest-mcp',
    tag: `@judexlabs/inquest-mcp@${version}`,
    releaseUrl: `https://github.com/judexlabs/inquest-mcp/releases/tag/@judexlabs/inquest-mcp@${version}`,
    changelogUrl: 'https://github.com/judexlabs/inquest-mcp/blob/release/packages/mcp/CHANGELOG.md',
    artifacts: {
      mcp: {
        name: '@judexlabs/inquest-mcp',
        registry: 'npm',
        status: 'published',
        version,
      },
      protocol: {
        name: '@judexlabs/inquest-protocol',
        registry: 'npm',
        version,
      },
    },
    install: {
      universalInstallUrl:
        'https://raw.githubusercontent.com/judexlabs/inquest-mcp/release/INSTALL.md',
      fallbackInstallUrl:
        'https://github.com/judexlabs/inquest-mcp/blob/release/INSTALL.md#4-pre-release--local-checkout-fallback-contributors',
      pluginPath: 'plugins/inquest',
    },
    mcpTools: [
      {
        name: 'inquest_list_tabs',
        description: 'List authorized inspectable browser tabs.',
        inputKeys: [],
      },
      {
        name: 'inquest_run',
        description: 'Run deterministic audit.',
        inputKeys: ['tabId', 'format'],
      },
    ],
    protocol: {
      bridgeProtocolVersion: 2,
      defaultBridgePort: 17395,
      capabilities: ['design-spec', 'review-notes'],
      errorCodes: ['EXTENSION_NOT_CONNECTED', 'TIMEOUT'],
      runtimeExports: ['RULE_CATALOG'],
      typeExports: ['Verdict'],
      wsCloseCodes: {
        authFailed: 4001,
        pairingLocked: 4002,
      },
    },
    ruleGroups: ['hard-defects'],
    rules: [
      {
        id: 'layout/horizontal-overflow',
        group: 'hard-defects',
        category: 'layout',
        defaultSeverity: 'veto',
        scope: 'inquest-and-probe',
        standards: [
          {
            source: 'W3C',
            code: 'CSS Overflow 3',
            title: 'CSS Overflow Module Level 3',
            url: 'https://www.w3.org/TR/css-overflow-3/',
          },
        ],
      },
    ],
    seoGeoChecks: [
      {
        id: 'meta/title',
        dimension: 'metadata',
        requiresNetwork: false,
        targets: ['seo', 'geo'],
        standards: [
          {
            source: 'MDN',
            title: 'Document Title element',
            url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/title',
          },
        ],
      },
    ],
  };
}

function createValidInquestExtension(version = '0.3.0', chromeStore?: Record<string, unknown>) {
  return {
    schemaVersion: 1,
    sourceId: 'inquest-extension',
    productId: 'inquest',
    version,
    releasedAt: '2026-12-23',
    chromeDataUseCertifications: ['Data is NOT sold to third parties'],
    dataDisclosures: [
      {
        dataProcessed: 'DOM layout',
        destination: 'None',
        featureMode: 'Core Audit',
        transmittedOffDevice: 'No',
      },
    ],
    permissions: [
      {
        permission: 'sidePanel',
        type: 'permissions',
        justification: 'Hosts the persistent side panel.',
      },
    ],
    themePresets: ['local-fix', 'warm-editorial'],
    stores: {
      chrome: chromeStore ?? {
        extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
        status: 'live',
        liveVersion: '0.1.0',
        url: 'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
      },
    },
  };
}

function createValidRemand(version = '0.1.0') {
  return {
    schemaVersion: 1,
    sourceId: 'remand',
    productId: 'remand',
    repo: 'judexlabs/remand',
    tag: `remand@${version}`,
    releaseUrl: `https://github.com/judexlabs/remand/releases/tag/remand@${version}`,
    changelogUrl: 'https://github.com/judexlabs/remand/blob/release/CHANGELOG.md',
    artifacts: {
      cli: {
        binary: 'remand',
        installScriptUrl: 'https://github.com/judexlabs/remand/releases/latest/download/install.sh',
        name: 'remand-cli',
        registry: 'crates.io',
        version,
      },
      lint: {
        name: '@judexlabs/remand-lint',
        registry: 'npm',
        version,
      },
    },
    cliSubcommands: ['check', 'test'],
    mcpTools: [
      {
        name: 'remand_check',
        description: 'Run verification gate.',
      },
    ],
    supportedStacks: ['ts-js', 'rust'],
    rules: [
      {
        id: 'RMD-CFG-001',
        domain: 'integrity',
        engine: 'remand-core',
        defaultAction: 'escalate_to_human',
        languages: ['*'],
        lintRule: null,
        summary: 'Locked configuration file modified in agent mode',
        waivable: false,
      },
    ],
  };
}

function makeJsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe('canonicalizeJson and sha256Hex', () => {
  it('sorts keys recursively by UTF-16 code units, preserves array order, omits undefined keys, and normalizes undefined array items to null', () => {
    const input = {
      z: 1,
      a: {
        b: undefined,
        A: 2,
        a: 3,
      },
      arr: [3, undefined, { y: 1, x: 2, u: undefined }],
      skipped: undefined,
    };

    const canonical = canonicalizeJson(input);

    expect(canonical).toBe(
      `{\n  "a": {\n    "A": 2,\n    "a": 3\n  },\n  "arr": [\n    3,\n    null,\n    {\n      "x": 2,\n      "y": 1\n    }\n  ],\n  "z": 1\n}\n`,
    );

    expect(sha256Hex(canonical)).toMatch(/^[a-f0-9]{64}$/);
  });

  it('preserves own __proto__ properties parsed from JSON', () => {
    const parsed: unknown = JSON.parse('{"__proto__":{"a":1},"b":2}');
    const canonical = canonicalizeJson(parsed);

    expect(canonical).not.toBe(canonicalizeJson({ b: 2 }));
    expect(canonical).toBe(`{\n  "__proto__": {\n    "a": 1\n  },\n  "b": 2\n}\n`);
  });
});

describe('semver helpers', () => {
  it('parses, compares SemVer 2.0.0 versions, and extracts major.minor', () => {
    expect(parseSemver('1.2.3-alpha.1+build.5')).toEqual({
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: ['alpha', '1'],
      build: 'build.5',
    });

    expect(compareSemver('0.3.0', '0.2.9')).toBe(1);
    expect(compareSemver('0.2.0', '0.3.0')).toBe(-1);
    expect(compareSemver('0.3.0-alpha.1', '0.3.0')).toBe(-1);
    expect(compareSemver('0.3.0-alpha.2', '0.3.0-alpha.10')).toBe(-1);
    expect(compareSemver('0.3.0+a', '0.3.0+b')).toBe(0);
    expect(getMajorMinor('0.3.4')).toBe('0.3');
    expect(() => parseSemver('v1.2.3')).toThrow();
  });
});

describe('validateManifest security and schema invariants', () => {
  it('rejects schemaVersion !== 1 and non-allowlisted repo values', () => {
    expect(() => validateManifest({ ...createValidInquestMcp(), schemaVersion: 2 })).toThrow(
      /schemaVersion/,
    );

    expect(() => validateManifest({ ...createValidRemand(), repo: 'evil/remand' })).toThrow(/repo/);

    expect(() =>
      validateManifest({
        ...createValidInquestMcp(),
        repo: 'judexlabs/remand',
      }),
    ).toThrow(/repo/);
  });

  it('rejects any manifest containing forbidden private-repo or local-path tokens', () => {
    const forbiddenTokens = [
      ['judexlabs', 'inquest'].join('/'),
      ['@judexlabs', 'inquest-extension'].join('/'),
      ['@judexlabs', 'inquest-core'].join('/'),
      ['apps', 'extension'].join('/'),
      ['packages', 'core'].join('/'),
      ['normalize', 'ThemePatch'].join(''),
      ['wcag', 'guard'].join('-'),
      ['docs', 'superpowers', ''].join('/'),
      ['', 'Users', ''].join('/'),
      ['', 'users', 'alice'].join('/'),
      ['@JUDEXLABS', 'inquest-core'].join('/'),
      ['APPS', 'extension'].join('/'),
      ['DOCS', 'SUPERPOWERS', ''].join('/'),
      ['FILE:..', ''].join('/'),
      ['', 'home', ''].join('/'),
      ['file:..', ''].join('/'),
    ];

    for (const token of forbiddenTokens) {
      const poisoned = createValidInquestMcp();

      poisoned.mcpTools[0] = {
        ...poisoned.mcpTools[0],
        description: `contains ${token} inside description`,
      };

      expect(() => validateManifest(poisoned), `expected rejection for token: ${token}`).toThrow(
        /forbidden/i,
      );
    }
  });

  it('allows public inquest-mcp, inquest-protocol, and WCAG-guarded prose', () => {
    const valid = createValidInquestMcp();

    valid.mcpTools[0] = {
      ...valid.mcpTools[0],
      description: `Preview a ${['partial WCAG', 'guarded theme patch'].join('-')}.`,
    };

    expect(() => validateManifest(valid)).not.toThrow();
    expect(() => validateManifest(createValidRemand())).not.toThrow();
  });

  it('enforces stores.chrome invariants on inquest-extension manifests', () => {
    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'live',
          liveVersion: null,
          url: 'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
        }),
      ),
    ).toThrow(/stores\.chrome/);

    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'live',
          liveVersion: '0.1.0',
          url: null,
        }),
      ),
    ).toThrow(/stores\.chrome/);

    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'review-pending',
          liveVersion: '0.1.0',
          url: null,
        }),
      ),
    ).toThrow(/stores\.chrome/);

    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'review-pending',
          liveVersion: null,
          url: 'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
        }),
      ),
    ).toThrow(/stores\.chrome/);

    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'live',
          liveVersion: '0.4.0',
          url: 'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
        }),
      ),
    ).toThrow(/liveVersion/);

    expect(() =>
      validateManifest(
        createValidInquestExtension('0.3.0', {
          extensionId: 'copoohfadmcdadhdghbckfnhaocpniid',
          status: 'review-pending',
          liveVersion: null,
          url: null,
        }),
      ),
    ).not.toThrow();
  });
});

describe('syncFromFile, syncFromEvent, and pollPublicReleases', () => {
  it('writes canonical JSON on first sync and reports changed: false when repeated', async () => {
    const targetDir = makeTempDir();
    const inputDir = makeTempDir();
    const inputFile = path.join(inputDir, 'inquest-mcp.json');
    const manifest = createValidInquestMcp('0.3.0');

    fs.writeFileSync(inputFile, JSON.stringify(manifest), 'utf8');

    const first = await syncFromFile({ targetDir, filePath: inputFile });

    const second = await syncFromFile({ targetDir, filePath: inputFile });

    const written = fs.readFileSync(path.join(targetDir, 'inquest-mcp.json'), 'utf8');

    expect(first.changed).toBe(true);
    expect(second.changed).toBe(false);
    expect(written).toBe(canonicalizeJson(manifest));
  });

  it('rejects SemVer downgrades unless allowDowngrade is true', async () => {
    const targetDir = makeTempDir();
    const inputDir = makeTempDir();
    const fileV3 = path.join(inputDir, 'v3.json');
    const fileV2 = path.join(inputDir, 'v2.json');

    fs.writeFileSync(fileV3, JSON.stringify(createValidInquestMcp('0.3.0')), 'utf8');

    fs.writeFileSync(fileV2, JSON.stringify(createValidInquestMcp('0.2.0')), 'utf8');

    await syncFromFile({ targetDir, filePath: fileV3 });

    await expect(syncFromFile({ targetDir, filePath: fileV2 })).rejects.toThrow(/downgrade/i);

    const allowed = await syncFromFile({
      targetDir,
      filePath: fileV2,
      allowDowngrade: true,
    });

    expect(allowed.changed).toBe(true);
    expect(allowed.version).toBe('0.2.0');
  });

  it('verifies SHA-256 on inline inquest-extension events and rejects 1-char tampering', async () => {
    const targetDir = makeTempDir();
    const manifest = createValidInquestExtension('0.3.0');
    const sha256 = sha256Hex(canonicalizeJson(manifest));

    const ok = await syncFromEvent({
      targetDir,
      payload: {
        sourceId: 'inquest-extension',
        manifest,
        sha256,
      },
    });

    expect(ok.changed).toBe(true);
    expect(ok.sha256).toBe(sha256);

    const tampered = {
      ...manifest,
      releasedAt: '2026-12-22',
    };

    await expect(
      syncFromEvent({
        targetDir,
        payload: {
          sourceId: 'inquest-extension',
          manifest: tampered,
          sha256,
        },
      }),
    ).rejects.toThrow(/sha-?256/i);
  });

  it('URL-encodes tag and assetName when downloading public release assets and guards repo allowlist', async () => {
    const targetDir = makeTempDir();
    const manifest = createValidInquestMcp('0.3.1');
    const requestedUrls: string[] = [];

    const fakeFetcher = async (url: string) => {
      requestedUrls.push(url);

      return makeJsonResponse(manifest);
    };

    const result = await syncFromEvent({
      targetDir,
      payload: {
        sourceId: 'inquest-mcp',
        repo: 'judexlabs/inquest-mcp',
        tag: '@judexlabs/inquest-mcp@0.3.1',
        assetName: 'docs-manifest.json',
      },
      fetcher: fakeFetcher,
    });

    expect(result.changed).toBe(true);

    expect(requestedUrls).toEqual([
      'https://github.com/judexlabs/inquest-mcp/releases/download/%40judexlabs%2Finquest-mcp%400.3.1/docs-manifest.json',
    ]);

    await expect(
      syncFromEvent({
        targetDir,
        payload: {
          sourceId: 'inquest-mcp',
          repo: 'evil/inquest-mcp',
          tag: '@judexlabs/inquest-mcp@0.3.1',
          assetName: 'docs-manifest.json',
        },
        fetcher: fakeFetcher,
      }),
    ).rejects.toThrow(/repo/i);
  });

  it('skips draft and prerelease entries when polling public releases', async () => {
    const targetDir = makeTempDir();
    const stableManifest = createValidRemand('0.1.0');
    const requestedUrls: string[] = [];

    const fakeFetcher = async (url: string) => {
      requestedUrls.push(url);

      if (url.includes('api.github.com/repos/judexlabs/remand/releases')) {
        return makeJsonResponse([
          {
            tag_name: 'remand@0.2.0',
            draft: true,
            prerelease: false,
            published_at: '2026-12-25T00:00:00Z',
            assets: [{ name: 'docs-manifest.json' }],
          },
          {
            tag_name: 'remand@0.2.0-rc.1',
            draft: false,
            prerelease: true,
            published_at: '2026-12-24T12:00:00Z',
            assets: [{ name: 'docs-manifest.json' }],
          },
          {
            tag_name: 'remand@0.1.0',
            draft: false,
            prerelease: false,
            published_at: '2026-12-24T00:00:00Z',
            assets: [{ name: 'docs-manifest.json' }],
          },
        ]);
      }

      if (url.endsWith('/remand%400.1.0/docs-manifest.json')) {
        return makeJsonResponse(stableManifest);
      }

      return makeJsonResponse({ message: 'not found' }, 404);
    };

    const result = await pollPublicReleases({
      targetDir,
      sourceFilter: 'remand',
      fetcher: fakeFetcher,
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0].status).toBe('synced');
    expect(result.results[0].version).toBe('0.1.0');

    expect(requestedUrls).toContain(
      'https://github.com/judexlabs/remand/releases/download/remand%400.1.0/docs-manifest.json',
    );
  });
});
