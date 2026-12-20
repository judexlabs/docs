import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const distDir = path.join(repoRoot, 'dist');

const MCP_ROUTES = [
  'browser-extension/mcp',
  'browser-extension/mcp/installation',
  'browser-extension/mcp/pairing',
  'browser-extension/mcp/tools',
  'browser-extension/mcp/workflows',
  'browser-extension/mcp/troubleshooting',
] as const;

const ALL_CONTENT_ROUTES = [
  '',
  'browser-extension',
  'browser-extension/installation',
  'browser-extension/quick-start',
  'browser-extension/workflows/inquest',
  'browser-extension/workflows/element-probe',
  'browser-extension/workflows/theme-sandbox',
  'browser-extension/workflows/ai-critique',
  'browser-extension/rules',
  'browser-extension/rules/hard-defects',
  'browser-extension/rules/visual-order',
  'browser-extension/rules/interaction-craft',
  ...MCP_ROUTES,
  'browser-extension/security-and-permissions',
] as const;

const ALL_RULE_IDS = [
  'layout/horizontal-overflow',
  'layout/silent-text-clipping',
  'layout/hit-test-occlusion',
  'layout/element-collision',
  'style/low-contrast',
  'layout/distorted-image',
  'style/palette-disorder',
  'layout/spacing-rhythm',
  'layout/micro-misalignment',
  'style/weak-hierarchy',
  'layout/small-touch-target',
  'layout/stacking-z-index',
  'interaction/missing-state-feedback',
  'interaction/form-usability',
] as const;

const MCP_TOOLS = [
  'judex_list_tabs',
  'judex_get_page_state',
  'judex_run_inquest',
  'judex_get_dossier',
  'judex_probe_element',
  'judex_capture_viewport',
  'judex_focus_target',
  'judex_clear_overlay',
  'judex_preview_theme',
  'judex_restore_theme',
] as const;

const MCP_ERROR_CODES = [
  'EXTENSION_NOT_CONNECTED',
  'AUTH_FAILED',
  'PROTOCOL_MISMATCH',
  'ORIGIN_NOT_ALLOWED',
  'RESTRICTED_PAGE',
  'NO_AUTHORIZED_TAB',
  'AMBIGUOUS_TARGET_TAB',
  'TAB_NOT_FOUND',
  'TAB_NOT_ACTIVE',
  'ELEMENT_NOT_FOUND',
  'NO_PINNED_PROBE',
  'INJECTION_FAILED',
  'EXECUTION_FAILED',
  'TIMEOUT',
] as const;

const PROTOCOL_EXPORTS = [
  'Verdict',
  'ElementProbe',
  'ElementDistance',
  'PageDossier',
  'ThemePatch',
  'AiCritiqueResult',
  'PageJudgeState',
  'KNOWN_RULE_IDS',
  'RULE_CATALOG',
  'getRuleCatalogEntry',
  'ALL_RULE_GROUPS',
  'MCP_BRIDGE_PROTOCOL_VERSION',
  'DEFAULT_MCP_BRIDGE_PORT',
  'McpWireFrame',
  'McpRpcMethod',
  'McpErrorCode',
  'serializeThemePatchCss',
  'formatDossierForAgent',
  'formatAiCritiqueForAgent',
  'formatProbeForAgent',
] as const;

const UNIVERSAL_INSTALL_URL =
  'https://raw.githubusercontent.com/judexlabs/browser-extension-mcp/main/INSTALL.md';

const FALLBACK_INSTALL_URL =
  'https://github.com/judexlabs/browser-extension-mcp/blob/main/INSTALL.md#4-pre-release--local-checkout-fallback-contributors';

function readDistFile(relativePath: string) {
  return fs.readFileSync(path.join(distDir, relativePath), 'utf8');
}

function readRouteHtml(route: string) {
  const filePath = route === '' ? 'index.html' : path.join(route, 'index.html');

  return readDistFile(filePath);
}

function extractSitemapLocs(xml: string) {
  const matches = xml.matchAll(/<loc>([^<]+)<\/loc>/g);

  return [...matches].map((match) => match[1].trim());
}

function walkHtmlFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const results: string[] = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(fullPath));
    } else if (entry.name.endsWith('.html')) {
      results.push(fullPath);
    }
  }

  return results;
}

describe('19-route site completeness and MCP artifacts', () => {
  it('emits all 6 MCP HTML pages, 19 content routes, and 20 total HTML files including 404.html', () => {
    for (const route of ALL_CONTENT_ROUTES) {
      const target =
        route === '' ? path.join(distDir, 'index.html') : path.join(distDir, route, 'index.html');

      expect(fs.existsSync(target), `expected ${path.relative(repoRoot, target)}`).toBe(true);
    }

    expect(fs.existsSync(path.join(distDir, '404.html'))).toBe(true);

    const htmlFiles = walkHtmlFiles(distDir);

    expect(htmlFiles).toHaveLength(20);
  });

  it('emits slashless canonical sitemap entries for all 19 content routes without /404', () => {
    const locs = extractSitemapLocs(readDistFile('sitemap-0.xml'));

    expect(locs).toHaveLength(19);

    for (const loc of locs) {
      expect(loc).toMatch(/^https:\/\/docs\.judexlabs\.com(\/|$)/);
      expect(loc).not.toContain('/404');
    }

    const trailingSlashLocs = locs.filter(
      (loc) => loc !== 'https://docs.judexlabs.com/' && loc.endsWith('/'),
    );

    expect(trailingSlashLocs).toEqual([]);

    for (const route of ALL_CONTENT_ROUTES) {
      const expectedUrl =
        route === '' ? 'https://docs.judexlabs.com/' : `https://docs.judexlabs.com/${route}`;

      expect(locs, `expected sitemap to include ${expectedUrl}`).toContain(expectedUrl);
    }
  });

  it('wires the hub quick link to /browser-extension/mcp', () => {
    const indexHtml = readDistFile('index.html');

    expect(indexHtml).toContain('href="/browser-extension/mcp"');
  });

  it('includes all 14 rule IDs, 10 MCP tools, and 14 McpErrorCode values in llms-full.txt', () => {
    const llmsFull = readDistFile('llms-full.txt');

    for (const ruleId of ALL_RULE_IDS) {
      expect(llmsFull, `llms-full.txt should include rule ${ruleId}`).toContain(ruleId);
    }

    for (const tool of MCP_TOOLS) {
      expect(llmsFull, `llms-full.txt should include tool ${tool}`).toContain(tool);
    }

    for (const code of MCP_ERROR_CODES) {
      expect(llmsFull, `llms-full.txt should include error code ${code}`).toContain(code);
    }
  });
});

describe('MCP & Agent Plugins content contracts', () => {
  it('documents the loopback architecture, Chrome-only verification, and no raw mermaid on mcp/index', () => {
    const html = readRouteHtml('browser-extension/mcp');

    expect(html).toContain('127.0.0.1');
    expect(html).toContain('Google Chrome');
    expect(html).toContain('Playwright');
    expect(html).toContain('Chrome DevTools MCP');
    expect(html).not.toMatch(/data-language="mermaid"|class="[^"]*language-mermaid/);
  });

  it('documents universal install prompt, all 5 harnesses, and pre-release fallback on mcp/installation', () => {
    const html = readRouteHtml('browser-extension/mcp/installation');

    expect(html).toContain(UNIVERSAL_INSTALL_URL);
    expect(html).toContain(FALLBACK_INSTALL_URL);
    expect(html).toContain('Antigravity');
    expect(html).toContain('agy plugin install');
    expect(html).toContain('Claude Code');
    expect(html).toContain('/plugin marketplace add judexlabs/browser-extension-mcp');
    expect(html).toContain('/plugin install judex@judex');
    expect(html).toContain('Codex');
    expect(html).toContain('codex plugin marketplace add judexlabs/browser-extension-mcp');
    expect(html).toContain('codex plugin add judex@judex');
    expect(html).toContain('DeepSeek Harness');
    expect(html).toContain('dsh plugin --profile web add @judexlabs/browser-extension-mcp');
    expect(html).toContain('Other MCP Clients');

    expect(html).toContain(
      'npx -y skills add https://github.com/judexlabs/browser-extension-mcp/tree/main/plugins/judex --skill judex',
    );

    expect(html).toContain('--full-depth');
    expect(html).toContain('mcpServers');
    expect(html).toContain('packages/mcp/dist/cli.js');
    expect(html).toContain('@judexlabs/browser-extension-mcp');
  });

  it('documents pairing file, chmod 600, auto-allowed local origins, and safety rules on mcp/pairing', () => {
    const html = readRouteHtml('browser-extension/mcp/pairing');

    expect(html).toMatch(
      /<meta name="description" content="[^"]*Options #mcp[^"]*pairing tokens\./,
    );

    expect(html).toContain('#mcp');
    expect(html).toContain('~/.judex/mcp-bridge.json');
    expect(html).toContain('chmod 600');
    expect(html).toContain('localhost');
    expect(html).toContain('127.0.0.1');
    expect(html).toContain('[::1]');
    expect(html).toContain('~/.gemini/config/config.json');
  });

  it('documents all 10 exact judex_* MCP tools on mcp/tools', () => {
    const html = readRouteHtml('browser-extension/mcp/tools');

    for (const tool of MCP_TOOLS) {
      expect(html, `mcp/tools should document ${tool}`).toContain(tool);
    }
  });

  it('documents silent re-verify, probe handoff, and theme sandbox workflows on mcp/workflows', () => {
    const html = readRouteHtml('browser-extension/mcp/workflows');

    const plainText = html
      .replace(/<[^>]+>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&#x22;', '"')
      .replaceAll('&#34;', '"');

    expect(plainText).toMatch(/"?showOverlay"?\s*:\s*false/);
    expect(html).toContain('judex_probe_element');
    expect(html).toContain('selector');
    expect(html).toContain('wcagAdjusted');
    expect(html).toContain('comparingOriginal');
    expect(html).toContain('judex_restore_theme');
  });

  it('documents all 14 McpErrorCode values and protocol exports on mcp/troubleshooting', () => {
    const html = readRouteHtml('browser-extension/mcp/troubleshooting');

    for (const code of MCP_ERROR_CODES) {
      expect(html, `mcp/troubleshooting should document ${code}`).toContain(code);
    }

    expect(html).toContain('@judexlabs/browser-extension-protocol');

    for (const symbol of PROTOCOL_EXPORTS) {
      expect(html, `mcp/troubleshooting should export ${symbol}`).toContain(symbol);
    }
  });

  it('states Google Chrome MCP verification and restricted page schemes across mcp pages', () => {
    const combined: string[] = [];

    for (const route of MCP_ROUTES) {
      const html = readRouteHtml(route);

      expect(html, `${route} should mention Google Chrome`).toContain('Google Chrome');

      combined.push(html);
    }

    const allMcpHtml = combined.join('\n');

    expect(allMcpHtml).toContain('chrome://');
    expect(allMcpHtml).toContain('chrome-extension://');
    expect(allMcpHtml).toContain('about:');
  });
});

describe('HTML link, anchor, and SVG integrity across all 20 built files', () => {
  it('contains zero empty SVG elements and zero broken internal /browser-extension links or anchors', () => {
    const htmlFiles = walkHtmlFiles(distDir);
    const idCache = new Map<string, Set<string>>();

    const getIds = (filePath: string) => {
      let cached = idCache.get(filePath);

      if (cached === undefined) {
        const content = fs.readFileSync(filePath, 'utf8');

        cached = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));

        idCache.set(filePath, cached);
      }

      return cached;
    };

    const issues: string[] = [];

    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      if (/<svg\b[^>]*>\s*<\/svg>/i.test(html)) {
        issues.push(`${rel}: contains empty <svg></svg>`);
      }

      for (const match of html.matchAll(/href="(#[^"]*)"/g)) {
        const rawHref = match[1];
        const hash = rawHref.slice(1);

        if (hash.length > 0 && !getIds(file).has(hash)) {
          issues.push(`${rel}: broken same-page anchor "${rawHref}"`);
        }
      }

      for (const match of html.matchAll(/href="(\/browser-extension[^"]*)"/g)) {
        const rawHref = match[1];
        const [pathname, hash] = rawHref.split('#');
        const normalized = pathname.replace(/\/+$/, '');
        const targetFile = path.join(distDir, normalized.replace(/^\//, ''), 'index.html');

        if (!fs.existsSync(targetFile)) {
          issues.push(`${rel}: broken internal link "${rawHref}"`);

          continue;
        }

        if (hash !== undefined && hash.length > 0 && !getIds(targetFile).has(hash)) {
          issues.push(`${rel}: broken internal anchor "${rawHref}"`);
        }
      }
    }

    expect(issues).toEqual([]);
  });
});
