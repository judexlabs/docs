import { DOCS_CONFIG } from '../config/docs';
import { toLocalePath, type Locale } from './locales';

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
  extensionCard: {
    title: string;
    version: string;
    summary: string;
    quickLinks: ReadonlyArray<{
      label: string;
      href: string;
    }>;
    cta: {
      label: string;
      href: string;
    };
  };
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

export function getHubData(locale: Locale) {
  if (locale === 'zh-cn') {
    return {
      title: 'Judex Labs 文档',
      description:
        'Judex Labs 官方公开文档，涵盖 Judex 浏览器扩展、确定性审计规则、MCP 服务与编码 Agent 插件。',
      tagline: '面向工程师与编码 Agent 的确定性 UI 校验文档、规则参考与集成指南。',
      primaryAction: {
        label: 'Browser Extension 文档',
        href: toLocalePath('browser-extension', locale),
      },
      secondaryAction: {
        label: 'Agent 索引 (/llms.txt)',
        href: '/llms.txt',
      },
      productsHeading: '产品文档',
      extensionCard: {
        title: 'Browser Extension',
        version: DOCS_CONFIG.version,
        summary:
          '在 Google Chrome 中对真实渲染页面执行布局、溢出、遮挡、对比度与交互缺陷检查，或通过本地回环 MCP 将实时检查结果接入本地编码 Agent。',
        quickLinks: [
          {
            label: '快速开始',
            href: toLocalePath('browser-extension/quick-start', locale),
          },
          {
            label: '14 条规则',
            href: toLocalePath('browser-extension/rules', locale),
          },
          {
            label: 'MCP 与插件',
            href: toLocalePath('browser-extension/mcp', locale),
          },
          {
            label: '安全与权限',
            href: toLocalePath('browser-extension/security-and-permissions', locale),
          },
        ],
        cta: {
          label: '进入 Browser Extension 文档',
          href: toLocalePath('browser-extension', locale),
        },
      },
      agentBand: {
        heading: '面向编码 Agent',
        description:
          '无需解析 HTML，可直接获取紧凑的纯文本与结构化文档。所有端点均由同一套源文档静态生成。',
        links: [
          {
            label: '/llms.txt',
            href: '/llms.txt',
            description: '紧凑的文档目录与核心页面索引',
          },
          {
            label: '/llms-full.txt',
            href: '/llms-full.txt',
            description: '包含全部规则、MCP 工具与错误码的完整纯文本语料',
          },
        ],
      },
    } satisfies HubData;
  }

  return {
    title: 'Judex Labs Docs',
    description:
      'Official public documentation for Judex Labs products, including the Judex browser extension, audit rules, MCP server, and agent plugins.',
    tagline:
      'Deterministic UI verification documentation, rule references, and agent integration guides — built for engineers and coding agents.',
    primaryAction: {
      label: 'Browser Extension Docs',
      href: toLocalePath('browser-extension', locale),
    },
    secondaryAction: {
      label: 'Agent Index (/llms.txt)',
      href: '/llms.txt',
    },
    productsHeading: 'Products',
    extensionCard: {
      title: 'Browser Extension',
      version: DOCS_CONFIG.version,
      summary:
        'Inspect rendered pages in Google Chrome for layout, overflow, occlusion, contrast, and interaction defects — or bridge live inspection results to your local coding agent over loopback MCP.',
      quickLinks: [
        {
          label: 'Quick Start',
          href: toLocalePath('browser-extension/quick-start', locale),
        },
        {
          label: '14 Rules',
          href: toLocalePath('browser-extension/rules', locale),
        },
        {
          label: 'MCP & Plugins',
          href: toLocalePath('browser-extension/mcp', locale),
        },
        {
          label: 'Security',
          href: toLocalePath('browser-extension/security-and-permissions', locale),
        },
      ],
      cta: {
        label: 'Open Browser Extension Documentation',
        href: toLocalePath('browser-extension', locale),
      },
    },
    agentBand: {
      heading: 'For Coding Agents',
      description:
        'Fetch compact, machine-readable documentation directly without scraping HTML. All endpoints are statically generated from the same source files as these pages.',
      links: [
        {
          label: '/llms.txt',
          href: '/llms.txt',
          description: 'Compact index of all documentation pages and endpoints',
        },
        {
          label: '/llms-full.txt',
          href: '/llms-full.txt',
          description: 'Complete plain-text corpus including rules, MCP tools, and error codes',
        },
      ],
    },
  } satisfies HubData;
}
