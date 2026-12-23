import { DOCS_CONFIG } from '../config/docs';
import type { Locale } from './locales';

export interface UiCopy {
  siteName: string;
  docsLabel: string;
  productSwitcherLabel: string;
  productsMenuLabel: string;
  skipToContent: string;
  openMenuLabel: string;
  closeMenuLabel: string;
  sidebarLabel: string;
  breadcrumbsLabel: string;
  searchButtonLabel: string;
  searchShortcut: string;
  languageLabel: string;
  languages: {
    en: string;
    zhCn: string;
  };
  themeLabel: string;
  themes: {
    system: string;
    light: string;
    dark: string;
  };
  githubLabel: string;
  portalLabel: string;
  search: {
    title: string;
    placeholder: string;
    closeLabel: string;
    emptyPrompt: string;
    loading: string;
    noResults: string;
    devUnavailable: string;
    keyboardHints: {
      navigate: string;
      select: string;
      close: string;
    };
  };
  toc: {
    title: string;
  };
  pagination: {
    navLabel: string;
    previous: string;
    next: string;
  };
  editOnGitHub: string;
  footer: {
    docsLicenseLabel: string;
    codeLicenseLabel: string;
    trademarkNotice: string;
    legalNavLabel: string;
    portal: string;
    privacy: string;
    extensionPrivacy: string;
    supportEmail: string;
  };
  notFound: {
    title: string;
    description: string;
    heading: string;
    tagline: string;
    homeLabel: string;
    remandLabel: string;
    extensionLabel: string;
    portalLabel: string;
  };
}

const UI_COPY = {
  en: {
    siteName: 'Judex Labs Docs',
    docsLabel: 'Docs',
    productSwitcherLabel: 'Switch product',
    productsMenuLabel: 'Products',
    skipToContent: 'Skip to content',
    openMenuLabel: 'Open navigation',
    closeMenuLabel: 'Close navigation',
    sidebarLabel: 'Documentation navigation',
    breadcrumbsLabel: 'Breadcrumb',
    searchButtonLabel: 'Search',
    searchShortcut: '⌘K',
    languageLabel: 'Language',
    languages: {
      en: 'English',
      zhCn: '简体中文',
    },
    themeLabel: 'Theme',
    themes: {
      system: 'System',
      light: 'Light',
      dark: 'Dark',
    },
    githubLabel: 'GitHub',
    portalLabel: 'Portal',
    search: {
      title: 'Search documentation',
      placeholder: 'Search CLI, rules, guides, MCP tools…',
      closeLabel: 'Close search',
      emptyPrompt: 'Type to search CLI commands, rules, workflows, and MCP tools.',
      loading: 'Searching…',
      noResults: 'No matching documentation pages found.',
      devUnavailable: 'Search index is unavailable in this environment.',
      keyboardHints: {
        navigate: 'Navigate',
        select: 'Open',
        close: 'Close',
      },
    },
    toc: {
      title: 'On this page',
    },
    pagination: {
      navLabel: 'Pagination',
      previous: 'Previous',
      next: 'Next',
    },
    editOnGitHub: 'Edit this page on GitHub',
    footer: {
      docsLicenseLabel: 'CC BY 4.0',
      codeLicenseLabel: 'MIT',
      trademarkNotice:
        'Inquest, Remand, Judex & Judex Labs trademarks reserved (All Rights Reserved).',
      legalNavLabel: 'Legal links',
      portal: 'Portal',
      privacy: 'Privacy Policy',
      extensionPrivacy: 'Extension Privacy',
      supportEmail: DOCS_CONFIG.supportEmail,
    },
    notFound: {
      title: '404',
      description: 'The requested documentation page could not be found.',
      heading: 'Page not found',
      tagline:
        'We could not find that documentation page. It may have moved or is not published yet.',
      homeLabel: 'Docs Home',
      remandLabel: 'Remand',
      extensionLabel: 'Inquest',
      portalLabel: 'Judex Labs Portal',
    },
  },
  'zh-cn': {
    siteName: 'Judex Labs 文档',
    docsLabel: '文档',
    productSwitcherLabel: '切换产品',
    productsMenuLabel: '产品',
    skipToContent: '跳至正文',
    openMenuLabel: '打开导航',
    closeMenuLabel: '关闭导航',
    sidebarLabel: '文档导航',
    breadcrumbsLabel: '面包屑导航',
    searchButtonLabel: '搜索',
    searchShortcut: '⌘K',
    languageLabel: '语言',
    languages: {
      en: 'English',
      zhCn: '简体中文',
    },
    themeLabel: '主题',
    themes: {
      system: '跟随系统',
      light: '浅色',
      dark: '深色',
    },
    githubLabel: 'GitHub',
    portalLabel: '官网',
    search: {
      title: '搜索文档',
      placeholder: '搜索 CLI、规则、指南、MCP 工具…',
      closeLabel: '关闭搜索',
      emptyPrompt: '输入关键词以搜索 CLI 命令、规则、工作流与 MCP 工具。',
      loading: '正在搜索…',
      noResults: '未找到匹配的文档页面。',
      devUnavailable: '当前环境暂无可用搜索索引。',
      keyboardHints: {
        navigate: '选择',
        select: '打开',
        close: '关闭',
      },
    },
    toc: {
      title: '本页目录',
    },
    pagination: {
      navLabel: '分页导航',
      previous: '上一篇',
      next: '下一篇',
    },
    editOnGitHub: '在 GitHub 上编辑此页',
    footer: {
      docsLicenseLabel: 'CC BY 4.0',
      codeLicenseLabel: 'MIT',
      trademarkNotice:
        'Inquest、Remand、Judex 与 Judex Labs 商标保留所有权利（All Rights Reserved）。',
      legalNavLabel: '法律与支持链接',
      portal: '官网',
      privacy: '隐私政策',
      extensionPrivacy: '扩展隐私说明',
      supportEmail: DOCS_CONFIG.supportEmail,
    },
    notFound: {
      title: '404',
      description: '未找到请求的文档页面。',
      heading: '页面未找到',
      tagline: '无法找到该文档页面，它可能已移动或尚未发布。',
      homeLabel: '文档首页',
      remandLabel: 'Remand',
      extensionLabel: 'Inquest',
      portalLabel: 'Judex Labs 官网',
    },
  },
} as const satisfies Record<Locale, UiCopy>;

export function getUiCopy(locale: Locale) {
  return UI_COPY[locale] satisfies UiCopy;
}
