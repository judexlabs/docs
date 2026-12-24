import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import {
  CONTRACTS,
  readDistFile,
  readRouteHtml,
  toLocalizedRoute,
  walkFiles,
} from './contracts.fixture';

const { distDir, repoRoot } = CONTRACTS;
const expectedHtml = CONTRACTS.allContentRoutes.length * CONTRACTS.locales.length + 1;

describe('LLM endpoints and hub MCP links', () => {
  it('emits clean /llms.txt and /llms-full.txt without legacy llms-small.txt or _llms-txt/', () => {
    expect(fs.existsSync(path.join(distDir, 'llms-small.txt'))).toBe(false);
    expect(fs.existsSync(path.join(distDir, '_llms-txt'))).toBe(false);

    const llms = readDistFile('llms.txt');
    const llmsFull = readDistFile('llms-full.txt');

    expect(llms).toContain('https://docs.judexlabs.com/llms-full.txt');
    expect(llms).not.toContain('import {');

    for (const route of CONTRACTS.extensionDocRoutes) {
      expect(llms, `llms.txt should link /${route}`).toContain(
        `https://docs.judexlabs.com/${route}`,
      );
    }

    const llmsFullOutsideFences = llmsFull.replace(/```[\s\S]*?```/g, '');

    expect(llmsFullOutsideFences).not.toContain('import {');

    for (const ruleId of CONTRACTS.allRuleIds) {
      expect(llmsFull, `llms-full.txt should include rule ${ruleId}`).toContain(ruleId);
    }

    for (const heading of [
      '### Antigravity',
      '### Claude Code',
      '### Codex',
      '### DeepSeek Harness (dsh)',
      '### Other MCP Clients',
    ]) {
      expect(llmsFull, `llms-full.txt should include tab heading ${heading}`).toContain(heading);
    }

    for (const tool of CONTRACTS.mcpTools) {
      expect(llmsFull, `llms-full.txt should include tool ${tool}`).toContain(tool);
    }

    for (const code of CONTRACTS.mcpErrorCodes) {
      expect(llmsFull, `llms-full.txt should include error code ${code}`).toContain(code);
    }
  });

  it('wires both EN and ZH-CN hub quick links to their localized MCP index', () => {
    expect(readRouteHtml('')).toContain('href="/inquest/mcp"');
    expect(readRouteHtml('zh-cn')).toContain('href="/zh-cn/inquest/mcp"');
  });
});

describe('dual-language MCP & Agent Plugins content contracts', () => {
  it('documents architecture, 5 harnesses, pairing rules, tools, workflows, and troubleshooting in EN and ZH-CN', () => {
    for (const locale of CONTRACTS.locales) {
      const mcpRoute = toLocalizedRoute('inquest/mcp', locale.prefix);
      const mcpHtml = readRouteHtml(mcpRoute);

      expect(mcpHtml, `${mcpRoute} loopback`).toContain('127.0.0.1');
      expect(mcpHtml, `${mcpRoute} Chrome`).toContain('Google Chrome');
      expect(mcpHtml, `${mcpRoute} Playwright`).toContain('Playwright');
      expect(mcpHtml, `${mcpRoute} DevTools`).toContain('Chrome DevTools MCP');

      expect(mcpHtml, `${mcpRoute} no raw mermaid`).not.toMatch(
        /data-language="mermaid"|class="[^"]*language-mermaid/,
      );

      const installRoute = toLocalizedRoute('inquest/mcp/installation', locale.prefix);
      const installHtml = readRouteHtml(installRoute);

      for (const expected of [
        CONTRACTS.universalInstallUrl,
        CONTRACTS.fallbackInstallUrl,
        'Antigravity',
        'agy plugin install',
        'Claude Code',
        '/plugin marketplace add judexlabs/inquest-mcp',
        '/plugin install inquest@inquest',
        'Codex',
        'codex plugin marketplace add judexlabs/inquest-mcp',
        'codex plugin add inquest@inquest',
        'DeepSeek Harness',
        'dsh plugin --profile web add @judexlabs/inquest-mcp',
        'Other MCP Clients',
        'npx -y skills add https://github.com/judexlabs/inquest-mcp/tree/release/plugins/inquest --skill inquest',
        '--full-depth',
        'mcpServers',
        'packages/mcp/dist/cli.js',
        '@judexlabs/inquest-mcp',
      ]) {
        expect(installHtml, `${installRoute} should contain ${expected}`).toContain(expected);
      }

      expect(installHtml, `${installRoute} no pre-release aside`).not.toMatch(
        /Pre-release npm package status|npm 包预发布状态|not yet published on npm|尚未正式发布至 npm|尚未发布到 npm/,
      );

      const pairingRoute = toLocalizedRoute('inquest/mcp/pairing', locale.prefix);
      const pairingHtml = readRouteHtml(pairingRoute);

      expect(pairingHtml, `${pairingRoute} meta description`).toMatch(
        /<meta name="description" content="[^"]*Options #mcp[^"]*~\/\.inquest\/mcp-bridge\.json/,
      );

      for (const expected of [
        '#mcp',
        '~/.inquest/mcp-bridge.json',
        '--reset-pairing',
        'localhost',
        '127.0.0.1',
        '[::1]',
        '~/.gemini/config/config.json',
      ]) {
        expect(pairingHtml, `${pairingRoute} should contain ${expected}`).toContain(expected);
      }

      const toolsRoute = toLocalizedRoute('inquest/mcp/tools', locale.prefix);
      const toolsHtml = readRouteHtml(toolsRoute);

      for (const tool of CONTRACTS.mcpTools) {
        expect(toolsHtml, `${toolsRoute} should document ${tool}`).toContain(tool);
      }

      const workflowsRoute = toLocalizedRoute('inquest/mcp/workflows', locale.prefix);
      const workflowsHtml = readRouteHtml(workflowsRoute);

      const plainWorkflows = workflowsHtml
        .replace(/<[^>]+>/g, '')
        .replaceAll('&quot;', '"')
        .replaceAll('&#x22;', '"')
        .replaceAll('&#34;', '"');

      expect(plainWorkflows, `${workflowsRoute} showOverlay: false`).toMatch(
        /"?showOverlay"?\s*:\s*false/,
      );

      for (const expected of [
        'inquest_probe_element',
        'selector',
        'wcagAdjusted',
        'comparingOriginal',
        'inquest_restore_theme',
      ]) {
        expect(workflowsHtml, `${workflowsRoute} should contain ${expected}`).toContain(expected);
      }

      const troubleRoute = toLocalizedRoute('inquest/mcp/troubleshooting', locale.prefix);
      const troubleHtml = readRouteHtml(troubleRoute);

      for (const code of CONTRACTS.mcpErrorCodes) {
        expect(troubleHtml, `${troubleRoute} should document ${code}`).toContain(code);
      }

      for (const expected of ['4002', 'MCP_WS_CLOSE_PAIRING_LOCKED', 'Protocol v2']) {
        expect(troubleHtml, `${troubleRoute} should document ${expected}`).toContain(expected);
      }

      expect(troubleHtml).toContain('@judexlabs/inquest-protocol');

      for (const symbol of CONTRACTS.protocolExports) {
        expect(troubleHtml, `${troubleRoute} should document ${symbol}`).toContain(symbol);
      }
    }
  });

  it('states Google Chrome MCP verification and restricted schemes across all 12 EN & ZH-CN MCP pages', () => {
    for (const locale of CONTRACTS.locales) {
      const combined: string[] = [];

      for (const baseRoute of CONTRACTS.mcpRoutes) {
        const route = toLocalizedRoute(baseRoute, locale.prefix);
        const html = readRouteHtml(route);

        expect(html, `${route} should mention Google Chrome`).toContain('Google Chrome');

        combined.push(html);
      }

      const allMcpHtml = combined.join('\n');

      expect(allMcpHtml, `${locale.prefix || 'en'} chrome://`).toContain('chrome://');

      expect(allMcpHtml, `${locale.prefix || 'en'} chrome-extension://`).toContain(
        'chrome-extension://',
      );

      expect(allMcpHtml, `${locale.prefix || 'en'} about:`).toContain('about:');
    }
  });
});

describe(`HTML link, anchor, and SVG integrity across all ${expectedHtml} built files`, () => {
  it('contains zero empty SVGs and zero broken internal links or anchors across EN and ZH-CN', () => {
    const htmlFiles = walkFiles(distDir).filter((file) => file.endsWith('.html'));

    expect(htmlFiles).toHaveLength(expectedHtml);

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
        const hash = decodeURIComponent(rawHref.slice(1));

        if (hash.length > 0 && !getIds(file).has(hash)) {
          issues.push(`${rel}: broken same-page anchor "${rawHref}"`);
        }
      }

      for (const match of html.matchAll(/href="(\/(?:zh-cn\/)?(?:inquest|remand)[^"]*)"/g)) {
        const rawHref = match[1];
        const [pathname, rawHash] = rawHref.split('#');
        const normalized = pathname.replace(/\/+$/, '');

        if (normalized.endsWith('.txt')) {
          const textFile = path.join(distDir, normalized.replace(/^\//, ''));

          if (!fs.existsSync(textFile)) {
            issues.push(`${rel}: broken static endpoint link "${rawHref}"`);
          }

          continue;
        }

        const targetFile = path.join(distDir, normalized.replace(/^\//, ''), 'index.html');

        if (!fs.existsSync(targetFile)) {
          issues.push(`${rel}: broken internal link "${rawHref}"`);

          continue;
        }

        if (rawHash !== undefined && rawHash.length > 0) {
          const hash = decodeURIComponent(rawHash);

          if (!getIds(targetFile).has(hash)) {
            issues.push(`${rel}: broken internal anchor "${rawHref}"`);
          }
        }
      }
    }

    expect(issues).toEqual([]);
  });
});
