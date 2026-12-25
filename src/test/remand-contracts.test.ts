import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { CONTRACTS, readDistFile, readRouteHtml, toLocalizedRoute } from './contracts.fixture';

const { distDir } = CONTRACTS;

describe('multi-product and per-product LLM corpora', () => {
  it('lists all 12 Remand routes and per-product corpora in dist/llms.txt', () => {
    const llms = readDistFile('llms.txt');

    expect(llms).toContain('https://docs.judexlabs.com/remand/llms-full.txt');
    expect(llms).toContain('https://docs.judexlabs.com/inquest/llms-full.txt');
    expect(llms).toContain('https://github.com/judexlabs/remand');

    for (const route of CONTRACTS.remandDocRoutes) {
      expect(llms, `llms.txt should link /${route}`).toContain(
        `https://docs.judexlabs.com/${route}`,
      );
    }
  });

  it('ships isolated dist/remand/llms-full.txt covering all 35 rules, 15 lint names, and 5 MCP tools', () => {
    const remandFull = readDistFile('remand/llms-full.txt');
    const outsideFences = remandFull.replace(/```[\s\S]*?```/g, '');

    expect(outsideFences).not.toContain('import {');
    expect(remandFull).not.toContain('URL: https://docs.judexlabs.com/inquest');

    for (const ruleId of CONTRACTS.remandRuleIds) {
      expect(remandFull, `remand/llms-full.txt missing ${ruleId}`).toContain(ruleId);
    }

    for (const ruleName of CONTRACTS.remandLintRuleNames) {
      expect(remandFull, `remand/llms-full.txt missing ${ruleName}`).toContain(ruleName);
    }

    for (const tool of CONTRACTS.remandMcpTools) {
      expect(remandFull, `remand/llms-full.txt missing ${tool}`).toContain(tool);
    }
  });

  it('ships isolated dist/inquest/llms-full.txt covering all canonical Inquest rules without Remand URLs', () => {
    const inquestFull = readDistFile('inquest/llms-full.txt');

    expect(inquestFull).not.toContain('URL: https://docs.judexlabs.com/remand');

    for (const ruleId of CONTRACTS.allRuleIds) {
      expect(inquestFull, `inquest/llms-full.txt missing ${ruleId}`).toContain(ruleId);
    }
  });
});

describe('dual-language Remand content and Pagefind product metadata', () => {
  it('documents all 35 rules, 15 lint names, 7 CLI subcommands, config, receipts, ratchets, and 5 MCP tools in EN and ZH-CN', () => {
    for (const locale of CONTRACTS.locales) {
      const rulesIndexHtml = readRouteHtml(toLocalizedRoute('remand/rules', locale.prefix));
      const builtInHtml = readRouteHtml(toLocalizedRoute('remand/rules/built-in', locale.prefix));
      const lintHtml = readRouteHtml(toLocalizedRoute('remand/rules/remand-lint', locale.prefix));

      for (const id of CONTRACTS.remandRuleIds) {
        expect(rulesIndexHtml, `rules index missing ${id}`).toContain(id);
      }

      for (const id of CONTRACTS.remandBuiltInRuleIds) {
        expect(builtInHtml, `built-in rules missing ${id}`).toContain(id);
      }

      for (const id of CONTRACTS.remandLintRuleIds) {
        expect(lintHtml, `remand-lint rules missing ${id}`).toContain(id);
      }

      for (const name of CONTRACTS.remandLintRuleNames) {
        expect(lintHtml, `remand-lint rules missing ${name}`).toContain(name);
      }

      const cliHtml = readRouteHtml(toLocalizedRoute('remand/cli-and-modes', locale.prefix));

      for (const subcommand of CONTRACTS.remandCliSubcommands) {
        expect(cliHtml, `cli-and-modes missing ${subcommand}`).toContain(subcommand);
      }

      for (const expected of ['compact', 'json', 'sarif', 'ESCALATE_TO_HUMAN']) {
        expect(cliHtml, `cli-and-modes missing ${expected}`).toContain(expected);
      }

      const configHtml = readRouteHtml(toLocalizedRoute('remand/configuration', locale.prefix));

      for (const expected of ['remand.toml', 'lock_configs', 'standard', 'strict', 'WAIVER']) {
        expect(configHtml, `configuration missing ${expected}`).toContain(expected);
      }

      const receiptHtml = readRouteHtml(
        toLocalizedRoute('remand/receipts-and-ratchets', locale.prefix),
      );

      for (const expected of [
        '.remand/receipt.json',
        'BLAKE3',
        'max_file_lines',
        'max_files_per_dir',
        'legacy_waivers',
        'rust_unwrap',
        'ts_any',
        'skipped_tests',
      ]) {
        expect(receiptHtml, `receipts-and-ratchets missing ${expected}`).toContain(expected);
      }

      const mcpHtml = readRouteHtml(toLocalizedRoute('remand/mcp', locale.prefix));

      for (const tool of CONTRACTS.remandMcpTools) {
        expect(mcpHtml, `remand/mcp missing ${tool}`).toContain(tool);
      }

      for (const expected of ['Antigravity', 'Claude Code', 'Codex', 'Cursor', 'mcpServers']) {
        expect(mcpHtml, `remand/mcp missing ${expected}`).toContain(expected);
      }
    }
  });

  it('tags built Remand and Inquest pages with Pagefind product metadata', () => {
    for (const locale of CONTRACTS.locales) {
      for (const route of CONTRACTS.remandDocRoutes) {
        const html = readRouteHtml(toLocalizedRoute(route, locale.prefix));

        expect(html, `${route} missing Remand meta`).toContain(
          'data-pagefind-meta="product:Remand"',
        );

        expect(
          fs.existsSync(path.join(distDir, toLocalizedRoute(route, locale.prefix), 'index.html')),
        ).toBe(true);
      }

      for (const route of CONTRACTS.extensionDocRoutes) {
        const html = readRouteHtml(toLocalizedRoute(route, locale.prefix));

        expect(html, `${route} missing Inquest meta`).toContain(
          'data-pagefind-meta="product:Inquest"',
        );
      }
    }
  });
});
