import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import {
  CONTRACTS,
  readDistFile,
  readRepoFile,
  readRouteHtml,
  toLocalizedRoute,
  walkFiles,
} from './contracts.fixture';

const {
  inquestExtension: UPSTREAM_INQUEST_EXTENSION,
  inquestMcp: UPSTREAM_INQUEST_MCP,
  remand: UPSTREAM_REMAND,
  syncState: UPSTREAM_SYNC_STATE,
} = CONTRACTS.upstream;

function parseMajorMinor(raw: string) {
  const match = raw.match(/^(\d+)\.(\d+)(?:\.\d+)?/);

  if (match === null) {
    throw new Error(`Invalid version or major.minor string: "${raw}".`);
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    label: `${match[1]}.${match[2]}`,
  };
}

function compareMajorMinor(left: string, right: string) {
  const a = parseMajorMinor(left);
  const b = parseMajorMinor(right);

  if (a.major !== b.major) {
    return a.major - b.major;
  }

  return a.minor - b.minor;
}

function stripFencedCodeBlocks(markdown: string) {
  const out: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLength = 0;

  for (const line of markdown.split('\n')) {
    if (fenceChar === null) {
      const openMatch = line.match(/^[ \t]*(`{3,}|~{3,})/);

      if (openMatch !== null) {
        fenceChar = openMatch[1][0] as '`' | '~';

        fenceLength = openMatch[1].length;

        continue;
      }

      out.push(line);

      continue;
    }

    if (new RegExp(`^[ \\t]*${fenceChar}{${fenceLength},}[ \\t]*$`).test(line)) {
      fenceChar = null;

      fenceLength = 0;
    }
  }

  return out.join('\n');
}

function countH2Headings(mdxSource: string) {
  const normalized = mdxSource.replaceAll('\r\n', '\n');
  const body = normalized.replace(/^---\n[\s\S]*?\n---\n?/, '');
  const outsideFences = stripFencedCodeBlocks(body);

  return (outsideFences.match(/^##\s+/gm) ?? []).length;
}

function stripHtmlText(html: string) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('\u2019', "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function listLocaleMdxFiles(locale: 'en' | 'zh-cn') {
  const root = path.join(CONTRACTS.repoRoot, 'src/content/docs', locale);

  return walkFiles(root)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => path.relative(root, file).replaceAll(path.sep, '/'))
    .sort();
}

describe('upstream sync-state and protocol export parity', () => {
  it('aligns sync-state syncedMajorMinor with primary artifacts and guards secondary artifacts', () => {
    const mcpState = UPSTREAM_SYNC_STATE.sources['inquest-mcp'];
    const extState = UPSTREAM_SYNC_STATE.sources['inquest-extension'];
    const remandState = UPSTREAM_SYNC_STATE.sources.remand;

    expect(mcpState.syncedMajorMinor).toBe(
      parseMajorMinor(UPSTREAM_INQUEST_MCP.artifacts.mcp.version).label,
    );

    expect(
      compareMajorMinor(UPSTREAM_INQUEST_MCP.artifacts.protocol.version, mcpState.syncedMajorMinor),
      'inquest-mcp protocol minor must not exceed syncedMajorMinor',
    ).toBeLessThanOrEqual(0);

    expect(extState.syncedMajorMinor).toBe(
      parseMajorMinor(UPSTREAM_INQUEST_EXTENSION.version).label,
    );

    expect(remandState.syncedMajorMinor).toBe(
      parseMajorMinor(UPSTREAM_REMAND.artifacts.cli.version).label,
    );

    expect(
      compareMajorMinor(UPSTREAM_REMAND.artifacts.lint.version, remandState.syncedMajorMinor),
      'remand lint minor must not exceed syncedMajorMinor',
    ).toBeLessThanOrEqual(0);
  });

  it('keeps every curated protocolExports symbol present in upstream runtime or type exports', () => {
    const allowed = new Set([
      ...UPSTREAM_INQUEST_MCP.protocol.runtimeExports,
      ...UPSTREAM_INQUEST_MCP.protocol.typeExports,
    ]);

    const missing = CONTRACTS.protocolExports.filter((symbol) => !allowed.has(symbol));

    expect(missing).toEqual([]);
  });
});

describe('bilingual MDX route and heading parity', () => {
  it('keeps EN and ZH-CN MDX route sets identical with matching H2 heading counts', () => {
    const enFiles = listLocaleMdxFiles('en');
    const zhFiles = listLocaleMdxFiles('zh-cn');

    expect(zhFiles).toEqual(enFiles);
    expect(enFiles).toHaveLength(CONTRACTS.allContentRoutes.length - 1);

    const mismatches: string[] = [];

    for (const rel of enFiles) {
      const enH2 = countH2Headings(readRepoFile(`src/content/docs/en/${rel}`));
      const zhH2 = countH2Headings(readRepoFile(`src/content/docs/zh-cn/${rel}`));

      if (enH2 !== zhH2) {
        mismatches.push(`${rel}: EN has ${enH2} H2 headings, ZH-CN has ${zhH2}`);
      }
    }

    expect(mismatches).toEqual([]);
  });
});

describe('Inquest extension security, SEO/GEO, and MCP parity in built HTML', () => {
  it('documents all 8 permissions, 7 data disclosures, and 3 certifications in EN and ZH-CN', () => {
    const enHtml = readRouteHtml('inquest/security-and-permissions');
    const zhHtml = readRouteHtml(toLocalizedRoute('inquest/security-and-permissions', 'zh-cn'));
    const enText = stripHtmlText(enHtml);
    const zhText = stripHtmlText(zhHtml);

    for (const perm of UPSTREAM_INQUEST_EXTENSION.permissions) {
      expect(enHtml, `EN missing permission ${perm.permission}`).toContain(perm.permission);
      expect(zhHtml, `ZH-CN missing permission ${perm.permission}`).toContain(perm.permission);
    }

    const enDataRows =
      enHtml.match(/<table\b[^>]*>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/)?.[1].match(/<tr\b/g) ?? [];

    const zhDataRows =
      zhHtml.match(/<table\b[^>]*>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/)?.[1].match(/<tr\b/g) ?? [];

    expect(enDataRows.length, 'EN data disclosure row count').toBe(
      UPSTREAM_INQUEST_EXTENSION.dataDisclosures.length,
    );

    expect(zhDataRows.length, 'ZH-CN data disclosure row count').toBe(
      UPSTREAM_INQUEST_EXTENSION.dataDisclosures.length,
    );

    for (const disclosure of UPSTREAM_INQUEST_EXTENSION.dataDisclosures) {
      expect(enText, `EN missing featureMode ${disclosure.featureMode}`).toContain(
        disclosure.featureMode,
      );
    }

    for (const token of [
      'websiteContent',
      'ws://127.0.0.1:<port>',
      '/robots.txt',
      '/llms.txt',
      '/llms-full.txt',
      "credentials: 'omit'",
      "cache: 'no-store'",
      'https://id.judexlabs.com',
    ]) {
      expect(enText, `EN security page missing ${token}`).toContain(token);
      expect(zhText, `ZH-CN security page missing ${token}`).toContain(token);
    }

    for (const cert of UPSTREAM_INQUEST_EXTENSION.chromeDataUseCertifications) {
      expect(enText, `EN missing certification "${cert}"`).toContain(cert);
    }

    expect(zhText).toContain('出售');
    expect(zhText).toContain('无关');
    expect(zhText).toMatch(/信用|贷款/);
  });

  it('documents all 17 seoGeoChecks IDs in EN and ZH-CN seo-geo pages and dist/inquest/llms-full.txt', () => {
    const inquestLlms = readDistFile('inquest/llms-full.txt');

    for (const check of UPSTREAM_INQUEST_MCP.seoGeoChecks) {
      expect(inquestLlms, `inquest/llms-full.txt missing check ${check.id}`).toContain(check.id);
    }

    for (const locale of CONTRACTS.locales) {
      const route = toLocalizedRoute('inquest/workflows/seo-geo', locale.prefix);
      const htmlPath = path.join(CONTRACTS.distDir, route, 'index.html');

      expect(fs.existsSync(htmlPath), `expected built ${route}`).toBe(true);

      const html = readRouteHtml(route);

      for (const check of UPSTREAM_INQUEST_MCP.seoGeoChecks) {
        expect(html, `${route} missing check ${check.id}`).toContain(check.id);
      }
    }
  });

  it('documents all 16 mcpTools, 16 errorCodes (incl. PRO_REQUIRED), and Protocol v2 capabilities in EN and ZH-CN', () => {
    expect(UPSTREAM_INQUEST_MCP.protocol.errorCodes).toContain('PRO_REQUIRED');

    for (const locale of CONTRACTS.locales) {
      const toolsRoute = toLocalizedRoute('inquest/mcp/tools', locale.prefix);
      const toolsHtml = readRouteHtml(toolsRoute);

      for (const tool of UPSTREAM_INQUEST_MCP.mcpTools) {
        expect(toolsHtml, `${toolsRoute} missing tool ${tool.name}`).toContain(tool.name);
      }

      const troubleRoute = toLocalizedRoute('inquest/mcp/troubleshooting', locale.prefix);
      const troubleHtml = readRouteHtml(troubleRoute);

      for (const code of UPSTREAM_INQUEST_MCP.protocol.errorCodes) {
        expect(troubleHtml, `${troubleRoute} missing error code ${code}`).toContain(code);
      }

      for (const cap of UPSTREAM_INQUEST_MCP.protocol.capabilities) {
        expect(troubleHtml, `${troubleRoute} missing capability ${cap}`).toContain(cap);
      }

      const workflowsRoute = toLocalizedRoute('inquest/mcp/workflows', locale.prefix);
      const workflowsHtml = readRouteHtml(workflowsRoute);

      for (const cap of ['design-spec', 'review-notes', 'seo-geo']) {
        expect(workflowsHtml, `${workflowsRoute} missing workflow reference ${cap}`).toContain(cap);
      }
    }
  });

  it('displays both live Chrome Web Store version and latest submitted version without hardcoded 0.1.0 titles', () => {
    const liveVersion = UPSTREAM_INQUEST_EXTENSION.stores.chrome.liveVersion;

    expect(liveVersion).not.toBeNull();

    for (const locale of CONTRACTS.locales) {
      const installRoute = toLocalizedRoute('inquest/installation', locale.prefix);
      const installHtml = readRouteHtml(installRoute);

      expect(installHtml, `${installRoute} should show liveVersion`).toContain(
        liveVersion as string,
      );

      expect(installHtml, `${installRoute} should show submitted version`).toContain(
        UPSTREAM_INQUEST_EXTENSION.version,
      );
    }

    const pagesToCheck = [
      'inquest/index.mdx',
      'inquest/installation.mdx',
      'inquest/security-and-permissions.mdx',
      'remand/index.mdx',
      'remand/installation.mdx',
      'remand/rules/index.mdx',
    ];

    for (const locale of ['en', 'zh-cn'] as const) {
      for (const rel of pagesToCheck) {
        const raw = readRepoFile(`src/content/docs/${locale}/${rel}`);
        const frontmatter = raw.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
        const body = stripFencedCodeBlocks(raw.replace(/^---\n[\s\S]*?\n---\n?/, ''));

        expect(
          frontmatter,
          `${locale}/${rel} frontmatter title must not hardcode 0.1.0`,
        ).not.toMatch(/^title:.*0\.1\.0/m);

        expect(body, `${locale}/${rel} headings must not hardcode 0.1.0`).not.toMatch(
          /^#{1,6}\s+.*0\.1\.0/m,
        );
      }
    }
  });

  it('contains no stale 14-rule references in LLM corpora', () => {
    const stalePattern = /\b14 (?:deterministic )?rules\b|14 条(?:确定性)?规则/i;

    for (const file of ['llms-full.txt', 'inquest/llms-full.txt']) {
      expect(readDistFile(file), `dist/${file} must not contain stale 14-rule text`).not.toMatch(
        stalePattern,
      );
    }
  });
});
