import { describe, expect, it } from 'vite-plus/test';
import { DOCS_CONFIG } from '../config/docs';
import { getProductById, getProductForSlug, PRODUCTS } from '../config/products';
import { getHubData } from './hub';
import { getAlternateUrls, getCanonicalUrl, getHtmlLang, toLocalePath } from './locales';
import {
  ALL_DOC_SLUGS,
  getBreadcrumbs,
  getPagination,
  getSidebarGroups,
  PRODUCT_SIDEBARS,
} from './sidebar';
import { getUiCopy } from './ui';

describe('products registry', () => {
  it('registers remand and inquest in pipeline order and resolves slugs cleanly', () => {
    expect(PRODUCTS.map((product) => product.id)).toEqual(['remand', 'inquest']);
    expect(getProductById('remand').repoUrl).toBe('https://github.com/judexlabs/remand');
    expect(getProductById('inquest').repoUrl).toBe('https://github.com/judexlabs/inquest-mcp');
    expect(getProductForSlug('remand')?.id).toBe('remand');
    expect(getProductForSlug('remand/rules/built-in')?.id).toBe('remand');
    expect(getProductForSlug('inquest')?.id).toBe('inquest');
    expect(getProductForSlug('inquest/mcp/tools')?.id).toBe('inquest');
    expect(getProductForSlug('')).toBeNull();
    expect(getProductForSlug('404')).toBeNull();
    expect(getProductForSlug('unknown/page')).toBeNull();
  });
});

describe('locales', () => {
  it('maps locales to valid BCP 47 html lang attributes', () => {
    expect(getHtmlLang('en')).toBe('en');
    expect(getHtmlLang('zh-cn')).toBe('zh-CN');
  });

  it('builds slashless locale paths for root and doc slugs', () => {
    expect(toLocalePath('', 'en')).toBe('/');
    expect(toLocalePath('', 'zh-cn')).toBe('/zh-cn');
    expect(toLocalePath('/', 'en')).toBe('/');
    expect(toLocalePath('/', 'zh-cn')).toBe('/zh-cn');
    expect(toLocalePath('remand', 'en')).toBe('/remand');
    expect(toLocalePath('remand/rules/built-in', 'zh-cn')).toBe('/zh-cn/remand/rules/built-in');
    expect(toLocalePath('inquest', 'en')).toBe('/inquest');
    expect(toLocalePath('inquest/mcp/tools', 'zh-cn')).toBe('/zh-cn/inquest/mcp/tools');
    expect(toLocalePath('/inquest/rules/', 'en')).toBe('/inquest/rules');
  });

  it('builds canonical and alternate hreflang URLs under https://docs.judexlabs.com', () => {
    expect(getCanonicalUrl('/')).toBe('https://docs.judexlabs.com/');
    expect(getCanonicalUrl('/zh-cn')).toBe('https://docs.judexlabs.com/zh-cn');
    expect(getCanonicalUrl('/inquest/rules')).toBe('https://docs.judexlabs.com/inquest/rules');
    expect(getCanonicalUrl('/remand/rules')).toBe('https://docs.judexlabs.com/remand/rules');

    expect(getAlternateUrls('')).toEqual({
      en: 'https://docs.judexlabs.com/',
      zhHans: 'https://docs.judexlabs.com/zh-cn',
      xDefault: 'https://docs.judexlabs.com/',
    });

    expect(getAlternateUrls('remand/rules')).toEqual({
      en: 'https://docs.judexlabs.com/remand/rules',
      zhHans: 'https://docs.judexlabs.com/zh-cn/remand/rules',
      xDefault: 'https://docs.judexlabs.com/remand/rules',
    });
  });
});

describe('product-isolated sidebar', () => {
  it('defines 4 remand groups (12 slugs) and 5 inquest groups (21 slugs) totaling 33 unique slugs', () => {
    expect(PRODUCT_SIDEBARS.remand).toHaveLength(4);
    expect(getSidebarGroups('remand')).toBe(PRODUCT_SIDEBARS.remand);
    expect(PRODUCT_SIDEBARS.inquest).toHaveLength(5);
    expect(getSidebarGroups('inquest')).toBe(PRODUCT_SIDEBARS.inquest);
    expect(ALL_DOC_SLUGS).toHaveLength(33);
    expect(new Set(ALL_DOC_SLUGS).size).toBe(33);
    expect(ALL_DOC_SLUGS[0]).toBe('remand');
    expect(ALL_DOC_SLUGS[11]).toBe('remand/ci-and-troubleshooting');
    expect(ALL_DOC_SLUGS[12]).toBe('inquest');
    expect(ALL_DOC_SLUGS[32]).toBe('inquest/security-and-permissions');
  });

  it('keeps pagination strictly scoped within each product', () => {
    const remandFirst = getPagination('remand', 'en');

    expect(remandFirst.prev).toBeNull();
    expect(remandFirst.next?.href).toBe('/remand/installation');

    const remandLast = getPagination('remand/ci-and-troubleshooting', 'zh-cn');

    expect(remandLast.next).toBeNull();
    expect(remandLast.prev?.href).toBe('/zh-cn/remand/mcp');

    const inquestFirst = getPagination('inquest', 'zh-cn');

    expect(inquestFirst.prev).toBeNull();
    expect(inquestFirst.next?.href).toBe('/zh-cn/inquest/installation');

    const inquestLast = getPagination('inquest/security-and-permissions', 'en');

    expect(inquestLast.next).toBeNull();
    expect(inquestLast.prev?.href).toBe('/inquest/mcp/troubleshooting');

    expect(getPagination('non-existent/slug', 'en')).toEqual({ prev: null, next: null });
  });

  it('computes product-aware breadcrumbs without redundant root-group crumbs', () => {
    expect(getBreadcrumbs('remand', 'en')).toEqual([
      { label: 'Docs', href: '/' },
      { label: 'Remand', href: null },
    ]);

    expect(getBreadcrumbs('remand/installation', 'en')).toEqual([
      { label: 'Docs', href: '/' },
      { label: 'Remand', href: '/remand' },
      { label: 'Installation', href: null },
    ]);

    expect(getBreadcrumbs('inquest/workflows/audit', 'zh-cn')).toEqual([
      { label: '文档', href: '/zh-cn' },
      { label: 'Inquest', href: '/zh-cn/inquest' },
      { label: '核心工作流', href: '/zh-cn/inquest/workflows/audit' },
      { label: '审计', href: null },
    ]);

    expect(getBreadcrumbs('inquest/security-and-permissions', 'en')).toEqual([
      { label: 'Docs', href: '/' },
      { label: 'Inquest', href: '/inquest' },
      { label: 'Security & Permissions', href: null },
    ]);
  });
});

describe('ui copy and hub data', () => {
  it('returns non-empty localized UI strings including product switcher and Remand trademark', () => {
    for (const locale of ['en', 'zh-cn'] as const) {
      const ui = getUiCopy(locale);

      expect(ui.siteName.length).toBeGreaterThan(0);
      expect(ui.docsLabel.length).toBeGreaterThan(0);
      expect(ui.productSwitcherLabel.length).toBeGreaterThan(0);
      expect(ui.productsMenuLabel.length).toBeGreaterThan(0);
      expect(ui.search.devUnavailable).not.toContain('pnpm build');
      expect(ui.footer.docsLicenseLabel).toContain('CC BY 4.0');
      expect(ui.footer.codeLicenseLabel).toContain('MIT');
      expect(ui.footer.trademarkNotice).toContain('Remand');
      expect(ui.footer.trademarkNotice).toContain('Inquest');
      expect(ui.notFound.remandLabel).toBe('Remand');
      expect(ui.notFound.title).toBe('404');
    }
  });

  it('localizes multi-product hub cards and all four agent corpus endpoints', () => {
    const zhHub = getHubData('zh-cn');

    expect(zhHub.primaryAction.href).toBe('#products');
    expect(zhHub.productCards.map((card) => card.title)).toEqual(['Remand', 'Inquest']);

    for (const card of zhHub.productCards) {
      expect(card.version).toBe(
        card.id === 'remand' ? DOCS_CONFIG.remandVersion : DOCS_CONFIG.version,
      );

      expect(card.quickLinks).toHaveLength(4);
      expect(card.cta.href).toBe(`/zh-cn/${card.id}`);

      for (const link of card.quickLinks) {
        expect(link.href.startsWith(`/zh-cn/${card.id}`)).toBe(true);
        expect(link.label.length).toBeGreaterThan(0);
      }
    }

    expect(zhHub.agentBand.links.map((link) => link.href)).toEqual([
      '/llms.txt',
      '/llms-full.txt',
      '/remand/llms-full.txt',
      '/inquest/llms-full.txt',
    ]);

    const enHub = getHubData('en');

    expect(enHub.primaryAction.href).toBe('#products');
    expect(enHub.productCards.map((card) => card.cta.href)).toEqual(['/remand', '/inquest']);
  });
});
