import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  'inquest/rules',
  'inquest/rules/hard-defects',
  'inquest/rules/visual-order',
  'inquest/rules/interaction-craft',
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

const REMAND_BUILT_IN_RULE_IDS = [
  'RMD-CFG-001',
  'RMD-RAT-001',
  'RMD-RAT-002',
  'RMD-EVD-001',
  'RMD-EVD-002',
  'RMD-EVD-003',
  'RMD-EVD-004',
  'RMD-ENV-001',
  'RMD-WVR-001',
  'RMD-TST-001',
  'RMD-TST-002',
  'RMD-TST-003',
  'RMD-TST-004',
  'RMD-TST-005',
  'RMD-INT-001',
  'RMD-INT-002',
  'RMD-INT-003',
  'RMD-CMT-001',
  'RMD-ENT-001',
  'RMD-ENT-002',
] as const;

const REMAND_LINT_RULE_IDS = [
  'RMD-TS-001',
  'RMD-TS-002',
  'RMD-TS-003',
  'RMD-TS-004',
  'RMD-TS-005',
  'RMD-TS-006',
  'RMD-TS-007',
  'RMD-TS-008',
  'RMD-TS-009',
  'RMD-TS-010',
  'RMD-TS-011',
  'RMD-TS-012',
  'RMD-TS-013',
  'RMD-TS-014',
  'RMD-TS-015',
] as const;

const REMAND_LINT_RULE_NAMES = [
  'no-test-doubles',
  'no-fixed-sleep',
  'no-flake-masking',
  'no-unsignaled-poll',
  'no-conditional-expect',
  'no-silent-catch',
  'no-imported-mutation',
  'no-elapsed-time-bound',
  'no-cold-start-in-test',
  'strict-msw',
  'no-double-type-assertion',
  'no-unsafe-type-escape',
  'contract-comments',
  'max-exports-per-module',
  'package-exports',
] as const;

const REMAND_CLI_SUBCOMMANDS = [
  'check',
  'fmt',
  'test',
  'init',
  'ratchet',
  'explain',
  'mcp',
] as const;

const REMAND_MCP_TOOLS = [
  'remand_check',
  'remand_diff_audit',
  'remand_ratchet_status',
  'remand_test_receipt',
  'remand_explain_rule',
] as const;

const ALL_CONTENT_ROUTES = ['', ...REMAND_DOC_ROUTES, ...EXTENSION_DOC_ROUTES] as const;

const RULE_PAGES = [
  {
    route: 'inquest/rules/hard-defects',
    severity: 'Veto',
    rules: [
      {
        id: 'layout/horizontal-overflow',
        urls: [
          'https://www.w3.org/TR/css-overflow-3/',
          'https://www.w3.org/WAI/WCAG21/Understanding/reflow.html',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-x',
        ],
      },
      {
        id: 'layout/silent-text-clipping',
        urls: [
          'https://www.w3.org/TR/css-overflow-3/#overflow-properties',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/text-overflow',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/line-clamp',
        ],
      },
      {
        id: 'layout/hit-test-occlusion',
        urls: [
          'https://www.w3.org/TR/cssom-view-1/#dom-document-elementsfrompoint',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/pointer-events',
          'https://developer.mozilla.org/en-US/docs/Web/API/Document/elementsFromPoint',
        ],
      },
      {
        id: 'layout/element-collision',
        urls: [
          'https://www.w3.org/TR/css-box-3/',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_box_model/Introduction_to_the_CSS_box_model',
        ],
      },
    ],
  },
  {
    route: 'inquest/rules/visual-order',
    severity: 'Warn',
    rules: [
      {
        id: 'style/low-contrast',
        urls: [
          'https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html',
          'https://www.w3.org/WAI/WCAG21/Understanding/contrast-enhanced.html',
          'https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Perceivable/Color_contrast',
        ],
      },
      {
        id: 'layout/distorted-image',
        urls: [
          'https://www.w3.org/TR/css-images-3/#the-object-fit',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio',
        ],
      },
      {
        id: 'style/palette-disorder',
        urls: [
          'https://www.w3.org/TR/css-color-4/#ok-lab-ok-lch',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch',
        ],
      },
      {
        id: 'layout/spacing-rhythm',
        urls: [
          'https://www.w3.org/TR/css-align-3/#gaps',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/gap',
        ],
      },
      {
        id: 'layout/micro-misalignment',
        urls: [
          'https://www.w3.org/TR/css-align-3/',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_box_alignment',
        ],
      },
      {
        id: 'style/weak-hierarchy',
        urls: [
          'https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships.html',
          'https://www.w3.org/WAI/WCAG21/Understanding/headings-and-labels.html',
          'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/Heading_Elements',
        ],
      },
    ],
  },
  {
    route: 'inquest/rules/interaction-craft',
    severity: 'Warn',
    rules: [
      {
        id: 'layout/small-touch-target',
        urls: [
          'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html',
          'https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html',
          'https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Operable#target_size_minimum',
        ],
      },
      {
        id: 'layout/stacking-z-index',
        urls: [
          'https://www.w3.org/TR/css-position-3/#z-index',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_positioned_layout/Understanding_z-index/Stacking_context',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/z-index',
        ],
      },
      {
        id: 'interaction/missing-state-feedback',
        urls: [
          'https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible',
          'https://developer.mozilla.org/en-US/docs/Web/CSS/:hover',
        ],
      },
      {
        id: 'interaction/form-usability',
        urls: [
          'https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions.html',
          'https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/',
          'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/label',
        ],
      },
    ],
  },
] as const;

export const CONTRACTS = {
  repoRoot,
  distDir,
  selfFile: path.resolve(fileURLToPath(import.meta.url)),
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
  themePresets: [
    'local-fix',
    'warm-editorial',
    'precision-slate',
    'deep-obsidian',
    'high-contrast',
  ],
  requiredPermissions: [
    'sidePanel',
    'tabs',
    'activeTab',
    'scripting',
    'storage',
    'alarms',
    'http://*/*',
    'https://*/*',
  ],
  mcpTools: [
    'inquest_list_tabs',
    'inquest_get_page_state',
    'inquest_run',
    'inquest_get_dossier',
    'inquest_probe_element',
    'inquest_capture_viewport',
    'inquest_focus_target',
    'inquest_clear_overlay',
    'inquest_preview_theme',
    'inquest_restore_theme',
  ],
  mcpErrorCodes: [
    'EXTENSION_NOT_CONNECTED',
    'AUTH_FAILED',
    'PAIRING_LOCKED',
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
  ],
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
  universalInstallUrl: 'https://raw.githubusercontent.com/judexlabs/inquest-mcp/release/INSTALL.md',
  fallbackInstallUrl:
    'https://github.com/judexlabs/inquest-mcp/blob/release/INSTALL.md#4-pre-release--local-checkout-fallback-contributors',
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
