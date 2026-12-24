import { getProductForSlug, PRODUCTS, type ProductId } from '../config/products';
import { toLocalePath, type Locale } from './locales';

interface SidebarItem {
  slug: string;
  label: Record<Locale, string>;
}

export interface SidebarGroup {
  id: string;
  label: Record<Locale, string>;
  items: readonly SidebarItem[];
}

export const PRODUCT_SIDEBARS = {
  remand: [
    {
      id: 'remand-getting-started',
      label: {
        en: 'Getting Started',
        'zh-cn': '快速入门',
      },
      items: [
        {
          slug: 'remand',
          label: { en: 'Overview', 'zh-cn': '概览' },
        },
        {
          slug: 'remand/installation',
          label: { en: 'Installation', 'zh-cn': '安装' },
        },
        {
          slug: 'remand/quick-start',
          label: { en: 'Quick Start', 'zh-cn': '快速开始' },
        },
      ],
    },
    {
      id: 'remand-concepts',
      label: {
        en: 'Core Concepts',
        'zh-cn': '核心机制',
      },
      items: [
        {
          slug: 'remand/cli-and-modes',
          label: { en: 'CLI & Modes', 'zh-cn': 'CLI 与运行模式' },
        },
        {
          slug: 'remand/configuration',
          label: { en: 'Configuration', 'zh-cn': '配置参考' },
        },
        {
          slug: 'remand/receipts-and-ratchets',
          label: { en: 'Receipts & Ratchets', 'zh-cn': '测试凭证与单向棘轮' },
        },
        {
          slug: 'remand/stacks-and-adapters',
          label: { en: 'Stacks & Adapters', 'zh-cn': '语言栈与适配器' },
        },
      ],
    },
    {
      id: 'remand-rules',
      label: {
        en: 'Rule Reference',
        'zh-cn': '规则参考',
      },
      items: [
        {
          slug: 'remand/rules',
          label: { en: 'Overview', 'zh-cn': '概览' },
        },
        {
          slug: 'remand/rules/built-in',
          label: { en: 'Built-in Guards (20)', 'zh-cn': '内置守卫（20 条）' },
        },
        {
          slug: 'remand/rules/remand-lint',
          label: { en: '@judexlabs/remand-lint (15)', 'zh-cn': '@judexlabs/remand-lint（15 条）' },
        },
      ],
    },
    {
      id: 'remand-integration',
      label: {
        en: 'Integration & Ops',
        'zh-cn': '集成与运维',
      },
      items: [
        {
          slug: 'remand/mcp',
          label: { en: 'MCP & Agent Plugins', 'zh-cn': 'MCP 与 Agent 插件' },
        },
        {
          slug: 'remand/ci-and-troubleshooting',
          label: { en: 'CI & Troubleshooting', 'zh-cn': 'CI 与故障排查' },
        },
      ],
    },
  ],
  inquest: [
    {
      id: 'getting-started',
      label: {
        en: 'Getting Started',
        'zh-cn': '快速入门',
      },
      items: [
        {
          slug: 'inquest',
          label: { en: 'Overview', 'zh-cn': '概览' },
        },
        {
          slug: 'inquest/installation',
          label: { en: 'Installation', 'zh-cn': '安装' },
        },
        {
          slug: 'inquest/quick-start',
          label: { en: 'Quick Start', 'zh-cn': '快速开始' },
        },
      ],
    },
    {
      id: 'workflows',
      label: {
        en: 'Core Workflows',
        'zh-cn': '核心工作流',
      },
      items: [
        {
          slug: 'inquest/workflows/audit',
          label: { en: 'Audit', 'zh-cn': '审计' },
        },
        {
          slug: 'inquest/workflows/element-probe',
          label: { en: 'Element Probe', 'zh-cn': 'Element Probe' },
        },
        {
          slug: 'inquest/workflows/theme-sandbox',
          label: { en: 'Theme Sandbox', 'zh-cn': 'Theme Sandbox' },
        },
        {
          slug: 'inquest/workflows/ai-critique',
          label: { en: 'AI Critique', 'zh-cn': 'AI 评审' },
        },
        {
          slug: 'inquest/workflows/seo-geo',
          label: { en: 'SEO / GEO Audit', 'zh-cn': 'SEO / GEO 审计' },
        },
      ],
    },
    {
      id: 'rules',
      label: {
        en: 'Rule Reference',
        'zh-cn': '规则参考',
      },
      items: [
        {
          slug: 'inquest/rules',
          label: { en: 'Overview', 'zh-cn': '概览' },
        },
        {
          slug: 'inquest/rules/hard-defects',
          label: { en: 'Hard Defects', 'zh-cn': '硬性缺陷' },
        },
        {
          slug: 'inquest/rules/visual-order',
          label: { en: 'Visual Order', 'zh-cn': '视觉秩序' },
        },
        {
          slug: 'inquest/rules/interaction-craft',
          label: { en: 'Interaction Craft', 'zh-cn': '交互工艺' },
        },
        {
          slug: 'inquest/rules/design-drift',
          label: { en: 'Design Drift', 'zh-cn': '设计漂移' },
        },
        {
          slug: 'inquest/rules/slop',
          label: { en: 'Slop Signals', 'zh-cn': '低质模板信号' },
        },
      ],
    },
    {
      id: 'mcp',
      label: {
        en: 'MCP & Agent Plugins',
        'zh-cn': 'MCP 与 Agent 插件',
      },
      items: [
        {
          slug: 'inquest/mcp',
          label: { en: 'Overview', 'zh-cn': '概览' },
        },
        {
          slug: 'inquest/mcp/installation',
          label: { en: 'Installation', 'zh-cn': '安装' },
        },
        {
          slug: 'inquest/mcp/pairing',
          label: { en: 'Bridge Pairing', 'zh-cn': 'Bridge 配对' },
        },
        {
          slug: 'inquest/mcp/tools',
          label: { en: 'Tools Reference', 'zh-cn': '工具参考' },
        },
        {
          slug: 'inquest/mcp/workflows',
          label: { en: 'Workflows', 'zh-cn': '工作流' },
        },
        {
          slug: 'inquest/mcp/troubleshooting',
          label: { en: 'Troubleshooting', 'zh-cn': '故障排查' },
        },
      ],
    },
    {
      id: 'security',
      label: {
        en: 'Security & Permissions',
        'zh-cn': '安全与权限',
      },
      items: [
        {
          slug: 'inquest/security-and-permissions',
          label: { en: 'Security & Permissions', 'zh-cn': '安全与权限' },
        },
      ],
    },
  ],
} as const satisfies Record<ProductId, readonly SidebarGroup[]>;

function flattenProductItems(productId: ProductId) {
  return PRODUCT_SIDEBARS[productId].flatMap((group) =>
    group.items.map((item) => ({ group, item })),
  );
}

export const ALL_DOC_SLUGS: readonly string[] = PRODUCTS.flatMap((product) =>
  flattenProductItems(product.id).map(({ item }) => item.slug),
);

export function getSidebarGroups(productId: ProductId) {
  return PRODUCT_SIDEBARS[productId];
}

export function getBreadcrumbs(slug: string, locale: Locale) {
  const product = getProductForSlug(slug);

  if (product === null) {
    return [] satisfies Array<{ label: string; href: string | null }>;
  }

  const entry = flattenProductItems(product.id).find(({ item }) => item.slug === slug);

  if (entry === undefined) {
    return [] satisfies Array<{ label: string; href: string | null }>;
  }

  const docsRoot = {
    label: locale === 'en' ? 'Docs' : '文档',
    href: toLocalePath('', locale),
  };

  if (slug === product.rootSlug) {
    return [docsRoot, { label: product.name, href: null }] satisfies Array<{
      label: string;
      href: string | null;
    }>;
  }

  const productCrumb = {
    label: product.name,
    href: toLocalePath(product.rootSlug, locale),
  };

  const isSingleItemSelfGroup =
    entry.group.items.length === 1 && entry.group.label[locale] === entry.item.label[locale];

  const isProductRootGroup = entry.group.items[0].slug === product.rootSlug;

  if (isSingleItemSelfGroup || isProductRootGroup) {
    return [
      docsRoot,
      productCrumb,
      { label: entry.item.label[locale], href: null },
    ] satisfies Array<{
      label: string;
      href: string | null;
    }>;
  }

  return [
    docsRoot,
    productCrumb,
    {
      label: entry.group.label[locale],
      href: toLocalePath(entry.group.items[0].slug, locale),
    },
    {
      label: entry.item.label[locale],
      href: null,
    },
  ] satisfies Array<{ label: string; href: string | null }>;
}

export function getPagination(slug: string, locale: Locale) {
  const product = getProductForSlug(slug);

  if (product === null) {
    return {
      prev: null,
      next: null,
    } satisfies {
      prev: { label: string; href: string } | null;
      next: { label: string; href: string } | null;
    };
  }

  const items = flattenProductItems(product.id);
  const index = items.findIndex(({ item }) => item.slug === slug);

  if (index === -1) {
    return {
      prev: null,
      next: null,
    } satisfies {
      prev: { label: string; href: string } | null;
      next: { label: string; href: string } | null;
    };
  }

  const prevEntry = index > 0 ? items[index - 1] : undefined;
  const nextEntry = index < items.length - 1 ? items[index + 1] : undefined;

  return {
    prev:
      prevEntry === undefined
        ? null
        : {
            label: prevEntry.item.label[locale],
            href: toLocalePath(prevEntry.item.slug, locale),
          },
    next:
      nextEntry === undefined
        ? null
        : {
            label: nextEntry.item.label[locale],
            href: toLocalePath(nextEntry.item.slug, locale),
          },
  } satisfies {
    prev: { label: string; href: string } | null;
    next: { label: string; href: string } | null;
  };
}
