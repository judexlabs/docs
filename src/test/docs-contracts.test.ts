import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const distDir = path.join(repoRoot, 'dist');
const selfTestFile = path.resolve(fileURLToPath(import.meta.url));

const EXTENSION_ROUTES = [
  'browser-extension',
  'browser-extension/installation',
  'browser-extension/quick-start',
  'browser-extension/workflows/inquest',
  'browser-extension/workflows/element-probe',
  'browser-extension/workflows/theme-sandbox',
  'browser-extension/workflows/ai-critique',
  'browser-extension/rules',
  'browser-extension/rules/hard-defects',
  'browser-extension/rules/visual-order',
  'browser-extension/rules/interaction-craft',
  'browser-extension/security-and-permissions',
] as const;

const RULE_PAGES = [
  {
    route: 'browser-extension/rules/hard-defects',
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
    route: 'browser-extension/rules/visual-order',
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
    route: 'browser-extension/rules/interaction-craft',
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

const THEME_PRESETS = [
  'local-fix',
  'warm-editorial',
  'precision-slate',
  'deep-obsidian',
  'high-contrast',
] as const;

const REQUIRED_PERMISSIONS = [
  'sidePanel',
  'tabs',
  'activeTab',
  'scripting',
  'storage',
  'alarms',
  'http://*/*',
  'https://*/*',
] as const;

const FORBIDDEN_PATTERNS = [
  'href="#"',
  'javascript:void(0)',
  'litingyes/judex',
  'release/INSTALL.md',
  '/Users/',
  '/home/',
  'file:../',
  'apps/extension',
  'packages/core',
  '@judexlabs/core',
  'normalizeThemePatch',
  'wcag-guard',
  'animate-pulse',
  'docs/superpowers/',
] as const;

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.mdx',
  '.md',
  '.txt',
  '.xml',
  '.js',
  '.mjs',
  '.ts',
  '.css',
  '.svg',
  '.json',
  '.jsonc',
]);

function readRepoFile(relativePath: string) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function readDistFile(relativePath: string) {
  return fs.readFileSync(path.join(distDir, relativePath), 'utf8');
}

function readRouteHtml(route: string) {
  return readDistFile(path.join(route, 'index.html'));
}

function extractSitemapLocs(xml: string) {
  const matches = xml.matchAll(/<loc>([^<]+)<\/loc>/g);

  return [...matches].map((match) => match[1].trim());
}

function walkFiles(dir: string, excludedFile?: string): string[] {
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

      results.push(...walkFiles(fullPath, excludedFile));

      continue;
    }

    if (excludedFile && path.resolve(fullPath) === excludedFile) {
      continue;
    }

    results.push(fullPath);
  }

  return results;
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

  it('documents dual licensing and trademark reservation in README.md and AGENTS.md', () => {
    for (const file of ['README.md', 'AGENTS.md']) {
      const content = readRepoFile(file);

      expect(content, `${file} should mention CC BY 4.0`).toContain('CC BY 4.0');
      expect(content, `${file} should mention MIT`).toContain('MIT');

      expect(content, `${file} should reserve trademarks`).toMatch(
        /trademarks?.*All Rights Reserved|All Rights Reserved.*trademarks?/is,
      );
    }
  });
});

describe('built site artifacts', () => {
  it('emits required HTML, LLM, robots, sitemap, and Pagefind outputs', () => {
    const requiredFiles = [
      'index.html',
      '404.html',
      'llms.txt',
      'llms-full.txt',
      'robots.txt',
      'sitemap-index.xml',
    ];

    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(distDir, rel)), `expected dist/${rel} to exist`).toBe(true);
    }

    expect(
      fs.statSync(path.join(distDir, 'pagefind')).isDirectory(),
      'expected dist/pagefind/ directory to exist',
    ).toBe(true);
  });

  it('excludes /404 and emits slashless canonical URLs for all 12 extension pages', () => {
    const xml = readDistFile('sitemap-0.xml');
    const locs = extractSitemapLocs(xml);

    expect(locs.length).toBeGreaterThan(0);

    for (const loc of locs) {
      expect(loc).toMatch(/^https:\/\/docs\.judexlabs\.com(\/|$)/);
      expect(loc).not.toContain('/404');
    }

    const trailingSlashLocs = locs.filter(
      (loc) => loc !== 'https://docs.judexlabs.com/' && loc.endsWith('/'),
    );

    expect(trailingSlashLocs).toEqual([]);

    for (const route of EXTENSION_ROUTES) {
      expect(locs, `expected sitemap to include /${route}`).toContain(
        `https://docs.judexlabs.com/${route}`,
      );
    }
  });

  it('emits all 12 core browser-extension HTML routes', () => {
    for (const route of EXTENSION_ROUTES) {
      const htmlPath = path.join(distDir, route, 'index.html');

      expect(fs.existsSync(htmlPath), `expected dist/${route}/index.html`).toBe(true);
    }
  });

  it('links index.html to valid extension routes, /llms.txt, and extension privacy policy', () => {
    const html = readDistFile('index.html');
    const titleMatches = [...html.matchAll(/<title[^>]*>([^<]*)<\/title>/gi)];

    expect(titleMatches.map((match) => match[1])).toEqual(['Judex Labs Docs']);
    expect(html).not.toContain('Judex Labs Docs | Judex Labs Docs');
    expect(html).toContain('href="/browser-extension"');
    expect(html).toContain('href="/browser-extension/quick-start"');
    expect(html).toContain('href="/browser-extension/rules"');
    expect(html).toContain('href="/browser-extension/security-and-permissions"');
    expect(html).toContain('href="/llms.txt"');
    expect(html).toContain('href="https://judexlabs.com/privacy/browser-extension"');
  });

  it('emits valid non-nested, non-empty paragraphs across all built HTML pages', () => {
    const htmlFiles = walkFiles(distDir).filter((file) => file.endsWith('.html'));

    expect(htmlFiles.length).toBeGreaterThanOrEqual(14);

    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      expect(html, `${rel} nested <p>`).not.toMatch(/<p>\s*<p\b/i);
      expect(html, `${rel} empty <p>`).not.toMatch(/<p>\s*<\/p>/i);
    }
  });
});

describe('browser-extension content contracts', () => {
  it('documents all 14 canonical rule IDs, severities, and W3C/WCAG/MDN links', () => {
    const overviewHtml = readRouteHtml('browser-extension/rules');

    for (const group of RULE_PAGES) {
      const html = readRouteHtml(group.route);

      expect(html, `${group.route} severity`).toContain(group.severity);

      for (const rule of group.rules) {
        expect(html, `${group.route} should list ${rule.id}`).toContain(rule.id);
        expect(overviewHtml, `rules index should list ${rule.id}`).toContain(rule.id);

        for (const url of rule.urls) {
          expect(html, `${group.route} should link ${url}`).toContain(url);
        }
      }
    }
  });

  it('documents all 5 built-in theme preset IDs on workflows/theme-sandbox', () => {
    const html = readRouteHtml('browser-extension/workflows/theme-sandbox');

    for (const preset of THEME_PRESETS) {
      expect(html, `theme-sandbox should document preset ${preset}`).toContain(preset);
    }
  });

  it('documents all 8 permissions, data disclosures, and privacy policy link', () => {
    const html = readRouteHtml('browser-extension/security-and-permissions');

    for (const permission of REQUIRED_PERMISSIONS) {
      expect(html, `security page should list permission ${permission}`).toContain(permission);
    }

    expect(html).toContain('websiteContent');
    expect(html).toContain('https://judexlabs.com/privacy/browser-extension');

    for (const removed of [
      'sidebar_action',
      'about:addons',
      'Firefox Add-ons',
      'Microsoft Edge Add-ons',
    ]) {
      expect(html, `security page must not contain ${removed}`).not.toContain(removed);
    }
  });

  it('documents Store Review Pending without private build commands on installation', () => {
    const html = readRouteHtml('browser-extension/installation');

    expect(html).toContain('Store Review Pending');
    expect(html).not.toContain('git clone');
    expect(html).not.toContain('pnpm build');
  });
});

const AGENTS_POLICY_LITERALS = new Set(['href="#"', 'javascript:void(0)', 'file:../']);

const PAGEFIND_ACTION_LITERALS = [
  'action:"javascript:void(0);"',
  '"action","javascript:void(0);"',
  'action`,`javascript:void(0);`',
] as const;

describe('public-repo hygiene', () => {
  it('contains zero forbidden patterns across src/, public/, root configs/docs, and dist/', () => {
    const filesToScan = [
      ...walkFiles(path.join(repoRoot, 'src'), selfTestFile),
      ...walkFiles(path.join(repoRoot, 'public')),
      path.join(repoRoot, 'README.md'),
      path.join(repoRoot, 'AGENTS.md'),
      path.join(repoRoot, 'astro.config.mjs'),
      path.join(repoRoot, 'wrangler.jsonc'),
      path.join(repoRoot, 'package.json'),
      path.join(repoRoot, 'vite.config.ts'),
      ...walkFiles(distDir),
    ].filter((file) => TEXT_EXTENSIONS.has(path.extname(file)));

    const violations: string[] = [];

    for (const file of filesToScan) {
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(repoRoot, file);

      const isPagefindVendorBundle =
        file.endsWith('.js') &&
        (rel.startsWith('dist/pagefind/') || rel.startsWith('dist/_astro/')) &&
        (content.includes('pagefind-ui') || content.includes('pagefind-modular-input-wrapper'));

      const pagefindStripped = isPagefindVendorBundle
        ? PAGEFIND_ACTION_LITERALS.reduce((text, literal) => text.replaceAll(literal, ''), content)
        : content;

      for (const pattern of FORBIDDEN_PATTERNS) {
        if (rel === 'AGENTS.md' && AGENTS_POLICY_LITERALS.has(pattern)) {
          continue;
        }

        const haystack =
          isPagefindVendorBundle && pattern === 'javascript:void(0)' ? pagefindStripped : content;

        if (haystack.includes(pattern)) {
          violations.push(`${rel}: contains forbidden pattern "${pattern}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
