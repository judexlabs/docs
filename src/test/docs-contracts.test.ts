import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import {
  CONTRACTS,
  readDistFile,
  readRepoFile,
  readRouteHtml,
  toLocalizedRoute,
  walkFiles,
} from './contracts.fixture';

const { distDir, repoRoot } = CONTRACTS;
const expectedPages = CONTRACTS.allContentRoutes.length;
const expectedDocPages = expectedPages - 1;
const expectedSitemap = expectedPages * CONTRACTS.locales.length;
const expectedHtml = expectedSitemap + 1;

function extractSitemapLocs(xml: string) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

function getExpectedCanonicalUrl(route: string) {
  return route === '' ? 'https://docs.judexlabs.com/' : `https://docs.judexlabs.com/${route}`;
}

describe('licensing and governance metadata', () => {
  it('uses official CC BY 4.0 in LICENSE without CC0 1.0', () => {
    const license = readRepoFile('LICENSE');

    expect(license).toContain('Attribution 4.0 International');
    expect(license).not.toContain('CC0 1.0');
  });

  it('ships MIT License in LICENSE-MIT', () => {
    const mit = readRepoFile('LICENSE-MIT');

    expect(mit).toContain('MIT License');
    expect(mit).toContain('Copyright (c) 2026 Judex Labs');
  });

  it('documents dual licensing, trademarks, and current architecture in README.md and AGENTS.md', () => {
    for (const file of ['README.md', 'AGENTS.md']) {
      const content = readRepoFile(file);

      expect(content, `${file} should mention CC BY 4.0`).toContain('CC BY 4.0');
      expect(content, `${file} should mention MIT`).toContain('MIT');

      expect(content, `${file} should reserve trademarks`).toMatch(
        /trademarks?.*All Rights Reserved|All Rights Reserved.*trademarks?/is,
      );

      expect(content, `${file} should not mention Starlight`).not.toMatch(/starlight/i);
    }

    const readme = readRepoFile('README.md');

    expect(readme).toContain('Astro 7');
    expect(readme).toContain('Tailwind');
    expect(readme).toContain('@hamur/ui-web');
    expect(readme).toContain('Expressive Code');
    expect(readme).toContain('Pagefind');
  });
});

describe('bilingual built site artifacts and pruned Pagefind', () => {
  it(`emits ${expectedHtml} HTML files (${expectedPages} EN + ${expectedPages} ZH-CN + 404.html) and required static endpoints`, () => {
    const requiredFiles = [
      'index.html',
      'zh-cn/index.html',
      '404.html',
      'llms.txt',
      'llms-full.txt',
      'remand/llms-full.txt',
      'inquest/llms-full.txt',
      'robots.txt',
      'sitemap-index.xml',
      'sitemap-0.xml',
    ];

    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(distDir, rel)), `expected dist/${rel}`).toBe(true);
    }

    for (const route of CONTRACTS.allContentRoutes) {
      for (const locale of CONTRACTS.locales) {
        const localized = toLocalizedRoute(route, locale.prefix);

        const target =
          localized === ''
            ? path.join(distDir, 'index.html')
            : path.join(distDir, localized, 'index.html');

        expect(fs.existsSync(target), `expected ${path.relative(repoRoot, target)}`).toBe(true);
      }
    }

    const htmlFiles = walkFiles(distDir).filter((file) => file.endsWith('.html'));

    expect(htmlFiles).toHaveLength(expectedHtml);
  });

  it('ships ordered 301 rules in dist/_redirects without shadowed legacy HTML directories', () => {
    expect(fs.existsSync(path.join(distDir, 'browser-extension'))).toBe(false);
    expect(fs.existsSync(path.join(distDir, 'zh-cn/browser-extension'))).toBe(false);

    const redirectsPath = path.join(distDir, '_redirects');

    expect(fs.existsSync(redirectsPath), 'expected dist/_redirects').toBe(true);

    const lines = readDistFile('_redirects')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'));

    const expectedLines = [
      '/browser-extension /inquest 301',
      '/browser-extension/workflows/inquest /inquest/workflows/audit 301',
      '/browser-extension/* /inquest/:splat 301',
      '/zh-cn/browser-extension /zh-cn/inquest 301',
      '/zh-cn/browser-extension/workflows/inquest /zh-cn/inquest/workflows/audit 301',
      '/zh-cn/browser-extension/* /zh-cn/inquest/:splat 301',
    ];

    for (const line of expectedLines) {
      expect(lines, `expected dist/_redirects to contain "${line}"`).toContain(line);
    }

    expect(
      lines.indexOf('/browser-extension/workflows/inquest /inquest/workflows/audit 301'),
    ).toBeLessThan(lines.indexOf('/browser-extension/* /inquest/:splat 301'));

    expect(
      lines.indexOf(
        '/zh-cn/browser-extension/workflows/inquest /zh-cn/inquest/workflows/audit 301',
      ),
    ).toBeLessThan(lines.indexOf('/zh-cn/browser-extension/* /zh-cn/inquest/:splat 301'));
  });

  it(`emits exactly ${expectedSitemap} slashless canonical URLs in sitemap-0.xml excluding /404`, () => {
    const locs = extractSitemapLocs(readDistFile('sitemap-0.xml'));

    expect(locs).toHaveLength(expectedSitemap);

    for (const loc of locs) {
      expect(loc).toMatch(/^https:\/\/docs\.judexlabs\.com(\/|$)/);
      expect(loc).not.toContain('/404');
    }

    const trailingSlashLocs = locs.filter(
      (loc) => loc !== 'https://docs.judexlabs.com/' && loc.endsWith('/'),
    );

    expect(trailingSlashLocs).toEqual([]);

    for (const route of CONTRACTS.allContentRoutes) {
      for (const locale of CONTRACTS.locales) {
        const expectedUrl = getExpectedCanonicalUrl(toLocalizedRoute(route, locale.prefix));

        expect(locs, `expected sitemap to include ${expectedUrl}`).toContain(expectedUrl);
      }
    }
  });

  it('indexes both en and zh-cn in Pagefind and ships zero unused Pagefind UI bundles', () => {
    const pagefindDir = path.join(distDir, 'pagefind');

    expect(fs.statSync(pagefindDir).isDirectory()).toBe(true);

    const entry = JSON.parse(readDistFile('pagefind/pagefind-entry.json')) as {
      languages: Record<string, { page_count: number }>;
    };

    expect(Object.keys(entry.languages).sort()).toEqual(['en', 'zh-cn']);
    expect(entry.languages.en.page_count).toBe(expectedPages);
    expect(entry.languages['zh-cn'].page_count).toBe(expectedPages);

    const pagefindFiles = walkFiles(pagefindDir).map((file) => path.basename(file));

    const forbiddenAssets = pagefindFiles.filter((name) =>
      CONTRACTS.prunedPagefindPatterns.some((pattern) => pattern.test(name)),
    );

    expect(forbiddenAssets).toEqual([]);
  });

  it(`emits valid hub metadata, zero native <select>, and clean paragraphs across all ${expectedHtml} HTML files`, () => {
    for (const locale of CONTRACTS.locales) {
      const hubRoute = toLocalizedRoute('', locale.prefix);
      const html = readRouteHtml(hubRoute);
      const titleMatches = [...html.matchAll(/<title[^>]*>([^<]*)<\/title>/gi)];
      const extHref = locale.prefix === '' ? '/inquest' : '/zh-cn/inquest';
      const remandHref = locale.prefix === '' ? '/remand' : '/zh-cn/remand';

      expect(titleMatches.map((match) => match[1])).toEqual([locale.hubTitle]);
      expect(html).toContain(`href="${remandHref}"`);
      expect(html).toContain(`href="${remandHref}/quick-start"`);
      expect(html).toContain(`href="${remandHref}/rules"`);
      expect(html).toContain(`href="${remandHref}/mcp"`);
      expect(html).toContain(`href="${extHref}"`);
      expect(html).toContain(`href="${extHref}/quick-start"`);
      expect(html).toContain(`href="${extHref}/rules"`);
      expect(html).toContain(`href="${extHref}/security-and-permissions"`);
      expect(html).toContain('href="/llms.txt"');
      expect(html).toContain('href="/llms-full.txt"');
      expect(html).toContain('href="/remand/llms-full.txt"');
      expect(html).toContain('href="/inquest/llms-full.txt"');
      expect(html).toContain('href="https://judexlabs.com/privacy/inquest"');
    }

    const htmlFiles = walkFiles(distDir).filter((file) => file.endsWith('.html'));

    expect(htmlFiles).toHaveLength(expectedHtml);

    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      expect(html, `${rel} must not contain native <select>`).not.toMatch(/<select\b/i);
      expect(html, `${rel} nested <p>`).not.toMatch(/<p>\s*<p\b/i);
      expect(html, `${rel} empty <p>`).not.toMatch(/<p>\s*<\/p>/i);
    }
  });

  it(`contains zero literal ** sequences in rendered article prose across all ${expectedSitemap} content pages`, () => {
    for (const route of CONTRACTS.allContentRoutes) {
      for (const locale of CONTRACTS.locales) {
        const localized = toLocalizedRoute(route, locale.prefix);
        const html = readRouteHtml(localized);

        const contentMatch =
          html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ??
          html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);

        expect(contentMatch, `${localized} should render article or main`).not.toBeNull();

        const prose = (contentMatch ? contentMatch[1] : '')
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '')
          .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '')
          .replace(/<[^>]+>/g, '');

        expect(prose, `${localized} must not contain literal **`).not.toContain('**');
      }
    }
  });

  it(`renders initially-closed @hamur/ui-web parts with SSR hidden across all ${expectedHtml} HTML files`, () => {
    const requiredHiddenTags = [
      'hamur-dialog-backdrop',
      'hamur-dialog-viewport',
      'hamur-dialog-popup',
      'hamur-drawer-backdrop',
      'hamur-drawer-viewport',
      'hamur-drawer-popup',
      'hamur-menu-positioner',
      'hamur-menu-radio-item-indicator',
      'hamur-collapsible-panel',
      'hamur-tabs-indicator',
    ] as const;

    const hasStandaloneHiddenAttr = (rawAttrs: string) =>
      /(?:^|\s)hidden(?:\s|$|=)/i.test(rawAttrs.replace(/"[^"]*"|'[^']*'/g, ''));

    const tagPattern = new RegExp(`<(${requiredHiddenTags.join('|')})\\b([^>]*)>`, 'gi');
    const counts = new Map<string, number>();
    const violations: string[] = [];

    for (const file of walkFiles(distDir).filter((entry) => entry.endsWith('.html'))) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      for (const match of html.matchAll(tagPattern)) {
        const tag = match[1].toLowerCase();
        const attrs = match[2] ?? '';

        counts.set(tag, (counts.get(tag) ?? 0) + 1);

        if (!hasStandaloneHiddenAttr(attrs)) {
          violations.push(`${rel}: <${tag}> missing SSR hidden attribute`);
        }
      }
    }

    expect(counts.get('hamur-dialog-backdrop')).toBe(expectedHtml);
    expect(counts.get('hamur-dialog-viewport')).toBe(expectedHtml);
    expect(counts.get('hamur-dialog-popup')).toBe(expectedHtml);
    expect(counts.get('hamur-menu-positioner')).toBe(expectedHtml * 3);
    expect(counts.get('hamur-menu-radio-item-indicator')).toBe(expectedHtml * 3);
    expect(counts.get('hamur-drawer-backdrop')).toBe(expectedDocPages * 2);
    expect(counts.get('hamur-drawer-viewport')).toBe(expectedDocPages * 2);
    expect(counts.get('hamur-drawer-popup')).toBe(expectedDocPages * 2);
    expect(counts.get('hamur-collapsible-panel') ?? 0).toBeGreaterThan(0);
    expect(counts.get('hamur-tabs-indicator')).toBe(4);
    expect(violations).toEqual([]);
  });
});

describe('bilingual HTML lang, hreflang, and ZH-CN link scoping', () => {
  it(`sets matching lang, canonical, and hreflang alternates on all ${expectedPages} EN and ${expectedPages} ZH-CN pages (and omits canonical on 404)`, () => {
    for (const route of CONTRACTS.allContentRoutes) {
      const enUrl = getExpectedCanonicalUrl(route);
      const zhUrl = getExpectedCanonicalUrl(toLocalizedRoute(route, 'zh-cn'));

      for (const locale of CONTRACTS.locales) {
        const localized = toLocalizedRoute(route, locale.prefix);
        const expectedCanonical = getExpectedCanonicalUrl(localized);
        const html = readRouteHtml(localized);

        expect(html, `${localized} html lang`).toContain(`<html lang="${locale.htmlLang}">`);

        expect(html, `${localized} canonical`).toContain(
          `<link rel="canonical" href="${expectedCanonical}">`,
        );

        expect(html, `${localized} hreflang=en`).toContain(
          `<link rel="alternate" hreflang="en" href="${enUrl}">`,
        );

        expect(html, `${localized} hreflang=zh-Hans`).toContain(
          `<link rel="alternate" hreflang="zh-Hans" href="${zhUrl}">`,
        );

        expect(html, `${localized} hreflang=x-default`).toContain(
          `<link rel="alternate" hreflang="x-default" href="${enUrl}">`,
        );
      }
    }

    expect(readDistFile('404.html'), '404.html must omit canonical').not.toContain(
      'rel="canonical"',
    );
  });

  it('prevents unprefixed /, /inquest, and /remand <a> links inside dist/zh-cn/** outside the language switcher', () => {
    const zhFiles = walkFiles(path.join(distDir, 'zh-cn')).filter((file) => file.endsWith('.html'));
    const allowedSharedEndpoints = new Set(['/remand/llms-full.txt', '/inquest/llms-full.txt']);

    expect(zhFiles).toHaveLength(expectedPages);

    const violations: string[] = [];

    for (const file of zhFiles) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      const withoutSwitcher = html.replace(
        /<hamur-menu-link-item\b[^>]*>([\s\S]*?)<\/hamur-menu-link-item>/gi,
        (_block, inner: string) => {
          for (const match of inner.matchAll(
            /<a\b([^>]*\bhref="(\/(?:$|[?#]|inquest[^"]*|remand[^"]*))"[^>]*)>/gi,
          )) {
            if (
              !/\bhreflang="en"/.test(match[1]) &&
              !/\bhref="\/(?:inquest|remand)"/.test(match[1])
            ) {
              violations.push(`${rel}: switcher link missing hreflang="en": "${match[2]}"`);
            }
          }

          return '';
        },
      );

      for (const match of withoutSwitcher.matchAll(
        /<a\b[^>]*\bhref="(\/(?:$|[?#]|inquest[^"]*|remand[^"]*))"[^>]*>/gi,
      )) {
        if (allowedSharedEndpoints.has(match[1])) {
          continue;
        }

        violations.push(`${rel}: unprefixed ZH-CN link "${match[1]}"`);
      }
    }

    expect(violations).toEqual([]);
  });
});

describe('dual-language inquest content contracts', () => {
  it(`documents all ${CONTRACTS.allRuleIds.length} rule IDs, severities, and W3C/WCAG/MDN links in EN and ZH-CN`, () => {
    for (const locale of CONTRACTS.locales) {
      const overviewHtml = readRouteHtml(toLocalizedRoute('inquest/rules', locale.prefix));

      for (const group of CONTRACTS.rulePages) {
        const route = toLocalizedRoute(group.route, locale.prefix);
        const html = readRouteHtml(route);

        expect(html, `${route} severity`).toContain(group.severity);

        for (const rule of group.rules) {
          expect(html, `${route} should list ${rule.id}`).toContain(rule.id);

          expect(
            overviewHtml,
            `${locale.prefix || 'en'} rules index should list ${rule.id}`,
          ).toContain(rule.id);

          for (const url of rule.urls) {
            expect(html, `${route} should link ${url}`).toContain(url);
          }
        }
      }
    }
  });

  it('documents all 5 theme presets, 8 permissions, and live Chrome Web Store listing in EN and ZH-CN', () => {
    for (const locale of CONTRACTS.locales) {
      const themeRoute = toLocalizedRoute('inquest/workflows/theme-sandbox', locale.prefix);

      const themeHtml = readRouteHtml(themeRoute);

      for (const preset of CONTRACTS.themePresets) {
        expect(themeHtml, `${themeRoute} should document ${preset}`).toContain(preset);
      }

      const secRoute = toLocalizedRoute('inquest/security-and-permissions', locale.prefix);

      const secHtml = readRouteHtml(secRoute);

      for (const permission of CONTRACTS.requiredPermissions) {
        expect(secHtml, `${secRoute} should list ${permission}`).toContain(permission);
      }

      expect(secHtml, `${secRoute} websiteContent`).toContain('websiteContent');

      expect(secHtml, `${secRoute} privacy link`).toContain(
        'https://judexlabs.com/privacy/inquest',
      );

      for (const removed of [
        'sidebar_action',
        'about:addons',
        'Firefox Add-ons',
        'Microsoft Edge Add-ons',
      ]) {
        expect(secHtml, `${secRoute} must not contain ${removed}`).not.toContain(removed);
      }

      const installRoute = toLocalizedRoute('inquest/installation', locale.prefix);
      const installHtml = readRouteHtml(installRoute);
      const articleMatch = installHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);

      expect(articleMatch, `${installRoute} should render <article>`).not.toBeNull();

      const articleHtml = articleMatch ? articleMatch[1] : '';

      expect(articleHtml, `${installRoute} store link`).toContain(
        'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
      );

      expect(articleHtml, `${installRoute} no pending`).not.toContain('Store Review Pending');
      expect(articleHtml, `${installRoute} no git clone`).not.toContain('git clone');
      expect(articleHtml, `${installRoute} no pnpm build`).not.toContain('pnpm build');
      expect(installHtml, `${installRoute} full HTML no pnpm build`).not.toContain('pnpm build');
    }
  });
});

describe('public-repo hygiene (zero Pagefind exemptions)', () => {
  it('contains zero forbidden patterns across src/, scripts/, public/, root configs/docs, and dist/', () => {
    const filesToScan = [
      ...walkFiles(path.join(repoRoot, 'src')),
      ...walkFiles(path.join(repoRoot, 'scripts')),
      ...walkFiles(path.join(repoRoot, 'public')),
      path.join(repoRoot, 'README.md'),
      path.join(repoRoot, 'AGENTS.md'),
      path.join(repoRoot, 'astro.config.mjs'),
      path.join(repoRoot, 'wrangler.jsonc'),
      path.join(repoRoot, 'package.json'),
      path.join(repoRoot, 'vite.config.ts'),
      ...walkFiles(distDir),
    ].filter((file) => CONTRACTS.textExtensions.has(path.extname(file)));

    const violations: string[] = [];

    for (const file of filesToScan) {
      const rawContent = fs.readFileSync(file, 'utf8');

      const content =
        path.resolve(file) === CONTRACTS.selfFile
          ? rawContent
              .replace(/forbiddenPatterns:\s*\[[\s\S]*?\],/, '')
              .replace(/agentsPolicyLiterals:\s*new Set\(\[[\s\S]*?\]\),/, '')
          : rawContent;

      const rel = path.relative(repoRoot, file);

      for (const pattern of CONTRACTS.forbiddenPatterns) {
        if (rel === 'AGENTS.md' && CONTRACTS.agentsPolicyLiterals.has(pattern)) {
          continue;
        }

        if (content.includes(pattern)) {
          violations.push(`${rel}: contains forbidden pattern "${pattern}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
