import { PRODUCTS, type ProductId } from '../config/products';
import { UPSTREAM_INQUEST_MCP, UPSTREAM_REMAND } from '../data/upstream';
import { toLocalePath, type Locale } from './locales';

interface HubProductCard {
  id: ProductId;
  title: string;
  stage: string;
  version: string;
  summary: string;
  repoUrl: string;
  repoLabel: string;
  quickLinks: ReadonlyArray<{
    label: string;
    href: string;
  }>;
  cta: {
    label: string;
    href: string;
  };
}

export interface HubData {
  title: string;
  description: string;
  tagline: string;
  primaryAction: {
    label: string;
    href: string;
  };
  secondaryAction: {
    label: string;
    href: string;
  };
  productsHeading: string;
  productCards: ReadonlyArray<HubProductCard>;
  agentBand: {
    heading: string;
    description: string;
    links: ReadonlyArray<{
      label: string;
      href: string;
      description: string;
    }>;
  };
}

function buildProductCards(locale: Locale) {
  return PRODUCTS.map((product) => ({
    id: product.id,
    title: product.name,
    stage: product.stage[locale],
    version: product.version,
    summary: product.summary[locale],
    repoUrl: product.repoUrl,
    repoLabel: locale === 'zh-cn' ? 'GitHub 仓库' : 'GitHub',
    quickLinks: product.quickLinks.map((link) => ({
      label: link.label[locale],
      href: toLocalePath(link.slug, locale),
    })),
    cta: {
      label: product.cta[locale],
      href: toLocalePath(product.rootSlug, locale),
    },
  })) satisfies HubProductCard[];
}

export function getHubData(locale: Locale) {
  if (locale === 'zh-cn') {
    return {
      title: 'Judex Labs 文档',
      description:
        'Judex Labs 官方公开文档，涵盖 Remand 验证门禁、Inquest 浏览器扩展、确定性规则参考、MCP 服务与编码 Agent 插件。',
      tagline: '面向工程师与编码 Agent 的确定性验证门禁、实时 DOM 审计文档、规则参考与集成指南。',
      primaryAction: {
        label: '浏览产品文档',
        href: '#products',
      },
      secondaryAction: {
        label: 'Agent 索引 (/llms.txt)',
        href: '/llms.txt',
      },
      productsHeading: '产品文档',
      productCards: buildProductCards(locale),
      agentBand: {
        heading: '面向编码 Agent',
        description:
          '无需解析 HTML，可直接获取全站或单产品的紧凑纯文本语料。所有端点均由同一套源文档静态生成。',
        links: [
          {
            label: '/llms.txt',
            href: '/llms.txt',
            description: '覆盖全部产品的紧凑文档目录与规范 URL 索引',
          },
          {
            label: '/llms-full.txt',
            href: '/llms-full.txt',
            description: '包含 Remand 与 Inquest 全部文档的完整纯文本语料',
          },
          {
            label: '/remand/llms-full.txt',
            href: '/remand/llms-full.txt',
            description: `Remand 独立语料：CLI、配置、${UPSTREAM_REMAND.rules.length} 条规则与只读 MCP 工具`,
          },
          {
            label: '/inquest/llms-full.txt',
            href: '/inquest/llms-full.txt',
            description: `Inquest 独立语料：核心工作流、${UPSTREAM_INQUEST_MCP.rules.length} 条规则与回环 MCP 桥接`,
          },
        ],
      },
    } satisfies HubData;
  }

  return {
    title: 'Judex Labs Docs',
    description:
      'Official public documentation for Judex Labs products, including the Remand verification gate, Inquest browser extension, rule references, MCP servers, and agent plugins.',
    tagline:
      'Deterministic verification gating, live-DOM inspection docs, rule references, and agent integration guides — built for engineers and coding agents.',
    primaryAction: {
      label: 'Explore Products',
      href: '#products',
    },
    secondaryAction: {
      label: 'Agent Index (/llms.txt)',
      href: '/llms.txt',
    },
    productsHeading: 'Products',
    productCards: buildProductCards(locale),
    agentBand: {
      heading: 'For Coding Agents',
      description:
        'Fetch compact, machine-readable documentation across all products or per product without scraping HTML. All endpoints are statically generated from the same source files.',
      links: [
        {
          label: '/llms.txt',
          href: '/llms.txt',
          description: 'Compact multi-product index of all documentation pages and endpoints',
        },
        {
          label: '/llms-full.txt',
          href: '/llms-full.txt',
          description: 'Complete plain-text corpus covering both Remand and Inquest',
        },
        {
          label: '/remand/llms-full.txt',
          href: '/remand/llms-full.txt',
          description: `Remand-only corpus: CLI, configuration, ${UPSTREAM_REMAND.rules.length} rules, and read-only MCP tools`,
        },
        {
          label: '/inquest/llms-full.txt',
          href: '/inquest/llms-full.txt',
          description: `Inquest-only corpus: workflows, ${UPSTREAM_INQUEST_MCP.rules.length} rules, and loopback MCP bridge`,
        },
      ],
    },
  } satisfies HubData;
}
