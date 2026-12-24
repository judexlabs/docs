import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  UPSTREAM_INQUEST_EXTENSION,
  UPSTREAM_INQUEST_MCP,
  UPSTREAM_REMAND,
  UPSTREAM_SYNC_STATE,
} from '../data/upstream';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const distDir = path.join(repoRoot, 'dist');

const MCP_ROUTES = [
  'inquest/mcp',
  'inquest/mcp/installation',
  'inquest/mcp/pairing',
  'inquest/mcp/tools',
  'inquest/mcp/workflows',
  'inquest/mcp/troubleshooting',
] as const;

const EXTENSION_DOC_ROUTES = [
  'inquest',
  'inquest/installation',
  'inquest/quick-start',
  'inquest/workflows/audit',
  'inquest/workflows/element-probe',
  'inquest/workflows/theme-sandbox',
  'inquest/workflows/ai-critique',
  'inquest/workflows/seo-geo',
  'inquest/rules',
  'inquest/rules/hard-defects',
  'inquest/rules/visual-order',
  'inquest/rules/interaction-craft',
  'inquest/rules/design-drift',
  'inquest/rules/slop',
  ...MCP_ROUTES,
  'inquest/security-and-permissions',
] as const;

const REMAND_DOC_ROUTES = [
  'remand',
  'remand/installation',
  'remand/quick-start',
  'remand/cli-and-modes',
  'remand/configuration',
  'remand/receipts-and-ratchets',
  'remand/stacks-and-adapters',
  'remand/rules',
  'remand/rules/built-in',
  'remand/rules/remand-lint',
  'remand/mcp',
  'remand/ci-and-troubleshooting',
] as const;

const REMAND_BUILT_IN_RULE_IDS = UPSTREAM_REMAND.rules
  .filter((rule) => rule.engine !== 'remand-lint')
  .map((rule) => rule.id);

const REMAND_LINT_RULE_IDS = UPSTREAM_REMAND.rules
  .filter((rule) => rule.engine === 'remand-lint')
  .map((rule) => rule.id);

const REMAND_LINT_RULE_NAMES = UPSTREAM_REMAND.rules.flatMap((rule) =>
  rule.lintRule === null ? [] : [rule.lintRule],
);

const REMAND_CLI_SUBCOMMANDS = UPSTREAM_REMAND.cliSubcommands;

const REMAND_MCP_TOOLS = UPSTREAM_REMAND.mcpTools.map((tool) => tool.name);

const ALL_CONTENT_ROUTES = ['', ...REMAND_DOC_ROUTES, ...EXTENSION_DOC_ROUTES] as const;

const RULE_PAGES = UPSTREAM_INQUEST_MCP.ruleGroups.map((group) => {
  const groupRules = UPSTREAM_INQUEST_MCP.rules.filter((rule) => rule.group === group);
  const rawSeverity = groupRules[0]?.defaultSeverity ?? 'warn';

  return {
    route: `inquest/rules/${group}`,
    severity: rawSeverity === 'veto' ? 'Veto' : 'Warn',
    rules: groupRules.map((rule) => ({
      id: rule.id,
      urls: rule.standards.map((std) => std.url),
    })),
  };
});

export const CONTRACTS = {
  repoRoot,
  distDir,
  selfFile: path.resolve(fileURLToPath(import.meta.url)),
  upstream: {
    inquestMcp: UPSTREAM_INQUEST_MCP,
    inquestExtension: UPSTREAM_INQUEST_EXTENSION,
    remand: UPSTREAM_REMAND,
    syncState: UPSTREAM_SYNC_STATE,
  },
  locales: [
    { prefix: '', htmlLang: 'en', hubTitle: 'Judex Labs Docs' },
    { prefix: 'zh-cn', htmlLang: 'zh-CN', hubTitle: 'Judex Labs 文档' },
  ],
  mcpRoutes: MCP_ROUTES,
  remandDocRoutes: REMAND_DOC_ROUTES,
  extensionDocRoutes: EXTENSION_DOC_ROUTES,
  allContentRoutes: ALL_CONTENT_ROUTES,
  remandBuiltInRuleIds: REMAND_BUILT_IN_RULE_IDS,
  remandLintRuleIds: REMAND_LINT_RULE_IDS,
  remandRuleIds: [...REMAND_BUILT_IN_RULE_IDS, ...REMAND_LINT_RULE_IDS],
  remandLintRuleNames: REMAND_LINT_RULE_NAMES,
  remandCliSubcommands: REMAND_CLI_SUBCOMMANDS,
  remandMcpTools: REMAND_MCP_TOOLS,
  rulePages: RULE_PAGES,
  allRuleIds: RULE_PAGES.flatMap((group) => group.rules.map((rule) => rule.id)),
  themePresets: UPSTREAM_INQUEST_EXTENSION.themePresets,
  requiredPermissions: UPSTREAM_INQUEST_EXTENSION.permissions.map((entry) => entry.permission),
  mcpTools: UPSTREAM_INQUEST_MCP.mcpTools.map((tool) => tool.name),
  mcpErrorCodes: UPSTREAM_INQUEST_MCP.protocol.errorCodes,
  protocolExports: [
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
  ],
  universalInstallUrl: UPSTREAM_INQUEST_MCP.install.universalInstallUrl,
  fallbackInstallUrl: UPSTREAM_INQUEST_MCP.install.fallbackInstallUrl,
  forbiddenPatterns: [
    'href="#"',
    'javascript:void(0)',
    'litingyes/judex',
    'browser-extension-mcp/blob/main/',
    'inquest-mcp/blob/main/',
    '/Users/',
    '/home/',
    'file:../',
    'apps/extension',
    'packages/core',
    '@judexlabs/core',
    '@judexlabs/inquest-core',
    '@judexlabs/inquest-extension',
    'normalizeThemePatch',
    'wcag-guard',
    'animate-pulse',
    'docs/superpowers/',
  ],
  agentsPolicyLiterals: new Set(['href="#"', 'javascript:void(0)', 'file:../']),
  prunedPagefindPatterns: [
    /^pagefind-ui\./,
    /^pagefind-modular-ui\./,
    /^pagefind-component-ui\./,
    /^pagefind-highlight\.js$/,
  ],
  textExtensions: new Set([
    '.astro',
    '.html',
    '.mdx',
    '.md',
    '.txt',
    '.xml',
    '.js',
    '.mjs',
    '.ts',
    '.tsx',
    '.jsx',
    '.css',
    '.svg',
    '.json',
    '.jsonc',
  ]),
} as const;

export function readRepoFile(relativePath: string) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

export function readDistFile(relativePath: string) {
  return fs.readFileSync(path.join(distDir, relativePath), 'utf8');
}

export function readRouteHtml(route: string) {
  const filePath = route === '' ? 'index.html' : path.join(route, 'index.html');

  return readDistFile(filePath);
}

export function toLocalizedRoute(route: string, prefix: '' | 'zh-cn') {
  if (prefix === '') {
    return route;
  }

  return route === '' ? 'zh-cn' : `zh-cn/${route}`;
}

export function walkFiles(dir: string, excludedFiles?: Set<string>): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const results: string[] = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === '.superpowers' || entry.name === 'node_modules') {
        continue;
      }

      results.push(...walkFiles(fullPath, excludedFiles));

      continue;
    }

    if (excludedFiles?.has(path.resolve(fullPath))) {
      continue;
    }

    results.push(fullPath);
  }

  return results;
}
