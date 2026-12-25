import { UPSTREAM_INQUEST_MCP, UPSTREAM_REMAND } from '../data/upstream';
import type { Locale } from '../i18n/locales';
import { DOCS_CONFIG } from './docs';

export type ProductId = 'remand' | 'inquest';

export interface ProductDefinition {
  id: ProductId;
  name: string;
  rootSlug: ProductId;
  version: string;
  repoUrl: string;
  llmsFullPath: string;
  stage: Record<Locale, string>;
  shortDescription: Record<Locale, string>;
  summary: Record<Locale, string>;
  quickLinks: ReadonlyArray<{
    slug: string;
    label: Record<Locale, string>;
  }>;
  cta: Record<Locale, string>;
}

export const PRODUCTS: readonly ProductDefinition[] = [
  {
    id: 'remand',
    name: 'Remand',
    rootSlug: 'remand',
    version: DOCS_CONFIG.remandVersion,
    repoUrl: DOCS_CONFIG.remandRepoUrl,
    llmsFullPath: '/remand/llms-full.txt',
    stage: {
      en: 'At the Gate',
      'zh-cn': '交付门禁',
    },
    shortDescription: {
      en: 'Agent-first verification gate',
      'zh-cn': 'Agent 优先的验证门禁',
    },
    summary: {
      en: 'Wrap native linters, formatters, and test runners with diff-aware integrity guards, BLAKE3-hashed test receipts, unidirectional entropy ratchets, @judexlabs/remand-lint, and a read-only stdio MCP server.',
      'zh-cn':
        '包裹原生 Linter、Formatter 与测试器，叠加基于 diff 的完整性守卫、BLAKE3 测试凭证、单向熵棘轮、@judexlabs/remand-lint 与只读 stdio MCP 服务。',
    },
    quickLinks: [
      {
        slug: 'remand/quick-start',
        label: { en: 'Quick Start', 'zh-cn': '快速开始' },
      },
      {
        slug: 'remand/rules',
        label: {
          en: `${UPSTREAM_REMAND.rules.length} Rules`,
          'zh-cn': `${UPSTREAM_REMAND.rules.length} 条规则`,
        },
      },
      {
        slug: 'remand/configuration',
        label: { en: 'Configuration', 'zh-cn': '配置参考' },
      },
      {
        slug: 'remand/mcp',
        label: { en: 'MCP & Plugins', 'zh-cn': 'MCP 与插件' },
      },
    ],
    cta: {
      en: 'Open Remand Documentation',
      'zh-cn': '进入 Remand 文档',
    },
  },
  {
    id: 'inquest',
    name: 'Inquest',
    rootSlug: 'inquest',
    version: DOCS_CONFIG.version,
    repoUrl: DOCS_CONFIG.mcpRepoUrl,
    llmsFullPath: '/inquest/llms-full.txt',
    stage: {
      en: 'In the Browser',
      'zh-cn': '浏览器实景',
    },
    shortDescription: {
      en: 'Live-DOM audit & MCP bridge',
      'zh-cn': '实时 DOM 审计与 MCP 桥接',
    },
    summary: {
      en: 'Inspect rendered pages in Google Chrome for layout, overflow, occlusion, contrast, and interaction defects — or bridge live inspection results to your local coding agent over loopback MCP.',
      'zh-cn':
        '在 Google Chrome 中对真实渲染页面执行布局、溢出、遮挡、对比度与交互缺陷检查，或通过本地回环 MCP 将实时检查结果接入本地编码 Agent。',
    },
    quickLinks: [
      {
        slug: 'inquest/quick-start',
        label: { en: 'Quick Start', 'zh-cn': '快速开始' },
      },
      {
        slug: 'inquest/rules',
        label: {
          en: `${UPSTREAM_INQUEST_MCP.rules.length} Rules`,
          'zh-cn': `${UPSTREAM_INQUEST_MCP.rules.length} 条规则`,
        },
      },
      {
        slug: 'inquest/mcp',
        label: { en: 'MCP & Plugins', 'zh-cn': 'MCP 与插件' },
      },
      {
        slug: 'inquest/security-and-permissions',
        label: { en: 'Security', 'zh-cn': '安全与权限' },
      },
    ],
    cta: {
      en: 'Open Inquest Documentation',
      'zh-cn': '进入 Inquest 文档',
    },
  },
] as const;

export function getProductById(id: ProductId) {
  const found = PRODUCTS.find((product) => product.id === id);

  if (found === undefined) {
    throw new Error(`Unknown product id: "${id}".`);
  }

  return found;
}

export function getProductForSlug(slug: string) {
  if (slug === '' || slug === '404') {
    return null;
  }

  return (
    PRODUCTS.find(
      (product) => slug === product.rootSlug || slug.startsWith(`${product.rootSlug}/`),
    ) ?? null
  );
}
