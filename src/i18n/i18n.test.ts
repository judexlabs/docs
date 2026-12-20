import { describe, expect, it } from 'vite-plus/test';
import { getHubData } from './hub';
import { getAlternateUrls, getCanonicalUrl, getHtmlLang, toLocalePath } from './locales';
import { ALL_DOC_SLUGS, getBreadcrumbs, getPagination, SIDEBAR_GROUPS } from './sidebar';
import { getUiCopy } from './ui';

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
    expect(toLocalePath('browser-extension', 'en')).toBe('/browser-extension');
    expect(toLocalePath('browser-extension', 'zh-cn')).toBe('/zh-cn/browser-extension');

    expect(toLocalePath('browser-extension/mcp/tools', 'zh-cn')).toBe(
      '/zh-cn/browser-extension/mcp/tools',
    );

    expect(toLocalePath('/browser-extension/rules/', 'en')).toBe('/browser-extension/rules');
  });

  it('builds canonical and alternate hreflang URLs under https://docs.judexlabs.com', () => {
    expect(getCanonicalUrl('/')).toBe('https://docs.judexlabs.com/');
    expect(getCanonicalUrl('/zh-cn')).toBe('https://docs.judexlabs.com/zh-cn');

    expect(getCanonicalUrl('/browser-extension/rules')).toBe(
      'https://docs.judexlabs.com/browser-extension/rules',
    );

    expect(getAlternateUrls('')).toEqual({
      en: 'https://docs.judexlabs.com/',
      zhHans: 'https://docs.judexlabs.com/zh-cn',
      xDefault: 'https://docs.judexlabs.com/',
    });

    expect(getAlternateUrls('browser-extension/rules')).toEqual({
      en: 'https://docs.judexlabs.com/browser-extension/rules',
      zhHans: 'https://docs.judexlabs.com/zh-cn/browser-extension/rules',
      xDefault: 'https://docs.judexlabs.com/browser-extension/rules',
    });
  });
});

describe('sidebar', () => {
  it('defines 5 groups and 18 unique doc slugs in exact canonical order', () => {
    expect(SIDEBAR_GROUPS).toHaveLength(5);
    expect(ALL_DOC_SLUGS).toHaveLength(18);
    expect(new Set(ALL_DOC_SLUGS).size).toBe(18);
    expect(ALL_DOC_SLUGS[0]).toBe('browser-extension');

    expect(ALL_DOC_SLUGS[ALL_DOC_SLUGS.length - 1]).toBe(
      'browser-extension/security-and-permissions',
    );
  });

  it('computes localized pagination links and boundary nulls', () => {
    const first = getPagination('browser-extension', 'zh-cn');

    expect(first.prev).toBeNull();
    expect(first.next?.href).toBe('/zh-cn/browser-extension/installation');
    expect(first.next?.label.length).toBeGreaterThan(0);

    const last = getPagination('browser-extension/security-and-permissions', 'en');

    expect(last.next).toBeNull();
    expect(last.prev?.href).toBe('/browser-extension/mcp/troubleshooting');

    const unknown = getPagination('non-existent/slug', 'en');

    expect(unknown).toEqual({ prev: null, next: null });
  });

  it('computes localized group and page breadcrumbs with /zh-cn links', () => {
    const trail = getBreadcrumbs('browser-extension/workflows/inquest', 'zh-cn');

    expect(trail.length).toBeGreaterThanOrEqual(2);
    expect(trail[trail.length - 1]).toEqual({ label: 'Inquest', href: null });

    const linkedItems = trail.filter((item) => item.href !== null);

    expect(linkedItems.length).toBeGreaterThanOrEqual(1);

    for (const item of linkedItems) {
      expect(item.href?.startsWith('/zh-cn')).toBe(true);
    }

    expect(trail.some((item) => item.label === '核心工作流')).toBe(true);
  });
});

describe('ui copy and hub data', () => {
  it('returns non-empty localized UI strings for en and zh-cn', () => {
    for (const locale of ['en', 'zh-cn'] as const) {
      const ui = getUiCopy(locale);

      expect(ui.siteName.length).toBeGreaterThan(0);
      expect(ui.docsLabel.length).toBeGreaterThan(0);
      expect(ui.productBadge.length).toBeGreaterThan(0);
      expect(ui.searchButtonLabel.length).toBeGreaterThan(0);
      expect(ui.languageLabel.length).toBeGreaterThan(0);
      expect(ui.themeLabel.length).toBeGreaterThan(0);
      expect(ui.search.title.length).toBeGreaterThan(0);
      expect(ui.search.placeholder.length).toBeGreaterThan(0);
      expect(ui.search.noResults.length).toBeGreaterThan(0);
      expect(ui.search.devUnavailable.length).toBeGreaterThan(0);
      expect(ui.search.devUnavailable).not.toContain('pnpm build');
      expect(ui.toc.title.length).toBeGreaterThan(0);
      expect(ui.pagination.previous.length).toBeGreaterThan(0);
      expect(ui.pagination.next.length).toBeGreaterThan(0);
      expect(ui.editOnGitHub.length).toBeGreaterThan(0);
      expect(ui.footer.docsLicenseLabel).toContain('CC BY 4.0');
      expect(ui.footer.codeLicenseLabel).toContain('MIT');
      expect(ui.notFound.title).toBe('404');
    }

    expect(getUiCopy('en').productBadge).toBe('Browser Extension');
    expect(getUiCopy('zh-cn').productBadge).toBe('浏览器扩展');
  });

  it('localizes hub data and links zh-cn quick links under /zh-cn/browser-extension', () => {
    const zhHub = getHubData('zh-cn');

    expect(zhHub.extensionCard.title).toBe('Browser Extension');
    expect(zhHub.extensionCard.version).toBe('0.1.0');
    expect(zhHub.extensionCard.quickLinks).toHaveLength(4);
    expect(zhHub.primaryAction.href).toBe('/zh-cn/browser-extension');
    expect(zhHub.extensionCard.cta.href).toBe('/zh-cn/browser-extension');

    for (const link of zhHub.extensionCard.quickLinks) {
      expect(link.href.startsWith('/zh-cn/browser-extension')).toBe(true);
      expect(link.label.length).toBeGreaterThan(0);
    }

    const agentHrefs = zhHub.agentBand.links.map((link) => link.href);

    expect(agentHrefs).toContain('/llms.txt');
    expect(agentHrefs).toContain('/llms-full.txt');

    const enHub = getHubData('en');

    expect(enHub.primaryAction.href).toBe('/browser-extension');
    expect(enHub.extensionCard.quickLinks).toHaveLength(4);
  });
});
