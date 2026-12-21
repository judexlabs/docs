import { toLocalePath, type Locale } from './locales';

export interface SidebarItem {
  slug: string;
  label: Record<Locale, string>;
}

export interface SidebarGroup {
  id: string;
  label: Record<Locale, string>;
  items: readonly SidebarItem[];
}

export const SIDEBAR_GROUPS = [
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
] as const satisfies readonly SidebarGroup[];

const FLAT_SIDEBAR_ITEMS = SIDEBAR_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ group, item })),
);

export const ALL_DOC_SLUGS: readonly string[] = FLAT_SIDEBAR_ITEMS.map(({ item }) => item.slug);

export function getBreadcrumbs(slug: string, locale: Locale) {
  const entry = FLAT_SIDEBAR_ITEMS.find(({ item }) => item.slug === slug);

  if (entry === undefined) {
    return [] satisfies Array<{ label: string; href: string | null }>;
  }

  const docsRoot = {
    label: locale === 'en' ? 'Docs' : '文档',
    href: toLocalePath('', locale),
  };

  if (entry.group.items.length === 1 && entry.group.label[locale] === entry.item.label[locale]) {
    return [docsRoot, { label: entry.item.label[locale], href: null }] satisfies Array<{
      label: string;
      href: string | null;
    }>;
  }

  return [
    docsRoot,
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
  const index = FLAT_SIDEBAR_ITEMS.findIndex(({ item }) => item.slug === slug);

  if (index === -1) {
    return {
      prev: null,
      next: null,
    } satisfies {
      prev: { label: string; href: string } | null;
      next: { label: string; href: string } | null;
    };
  }

  const prevEntry = index > 0 ? FLAT_SIDEBAR_ITEMS[index - 1] : undefined;

  const nextEntry =
    index < FLAT_SIDEBAR_ITEMS.length - 1 ? FLAT_SIDEBAR_ITEMS[index + 1] : undefined;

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
