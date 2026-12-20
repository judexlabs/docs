import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const distDir = path.join(repoRoot, 'dist');

function readRepoFile(relativePath: string) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function readDistFile(relativePath: string) {
  return fs.readFileSync(path.join(distDir, relativePath), 'utf8');
}

function extractSitemapLocs(xml: string) {
  const matches = xml.matchAll(/<loc>([^<]+)<\/loc>/g);

  return [...matches].map((match) => match[1].trim());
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

  it('excludes /404 and emits slashless canonical URLs in dist/sitemap-0.xml', () => {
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
  });

  it('links index.html to /browser-extension, /llms.txt, and extension privacy policy', () => {
    const html = readDistFile('index.html');

    expect(html).toContain('href="/browser-extension"');
    expect(html).toContain('href="/llms.txt"');
    expect(html).toContain('href="https://judexlabs.com/privacy/browser-extension"');
  });

  it('emits valid non-nested, non-empty paragraphs in dist/index.html', () => {
    const html = readDistFile('index.html');

    expect(html).not.toMatch(/<p>\s*<p\b/i);
    expect(html).not.toMatch(/<p>\s*<\/p>/i);
  });
});
