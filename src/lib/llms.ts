import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS_CONFIG } from '../config/docs';
import { PRODUCTS, type ProductId } from '../config/products';
import { getCanonicalUrl, toLocalePath } from '../i18n/locales';
import { ALL_DOC_SLUGS, getSidebarGroups } from '../i18n/sidebar';
import { normalizeMdxToMarkdown, parseFrontmatter } from './mdx-markdown';

export interface LlmsDocRecord {
  slug: string;
  title: string;
  description: string;
  body: string;
}

export { normalizeMdxToMarkdown };

function resolveEnglishDocsDir() {
  const cwdDir = path.resolve(process.cwd(), 'src/content/docs/en');

  return fs.existsSync(cwdDir)
    ? cwdDir
    : fileURLToPath(new URL('../content/docs/en', import.meta.url));
}

function renderLlmsCorpus(records: readonly LlmsDocRecord[], orderedSlugs: readonly string[]) {
  const slugOrder = new Map(orderedSlugs.map((slug, index) => [slug, index]));
  const slugSet = new Set(orderedSlugs);

  const ordered = records
    .filter((record) => slugSet.has(record.slug))
    .toSorted(
      (a, b) =>
        (slugOrder.get(a.slug) ?? Number.MAX_SAFE_INTEGER) -
        (slugOrder.get(b.slug) ?? Number.MAX_SAFE_INTEGER),
    );

  const sections = ordered.map((record) => {
    const canonicalUrl = getCanonicalUrl(toLocalePath(record.slug, 'en'));
    const markdown = normalizeMdxToMarkdown(record.body);

    return [
      `# ${record.title}`,
      '',
      `URL: ${canonicalUrl}`,
      '',
      `> ${record.description}`,
      '',
      markdown,
    ].join('\n');
  });

  return `${sections.join('\n\n---\n\n')}\n`;
}

export function loadEnglishLlmsRecords() {
  const docsDir = resolveEnglishDocsDir();

  return ALL_DOC_SLUGS.map((slug) => {
    const directPath = path.join(docsDir, `${slug}.mdx`);
    const indexPath = path.join(docsDir, slug, 'index.mdx');
    const filePath = fs.existsSync(directPath) ? directPath : indexPath;

    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing English MDX file for slug "${slug}" under ${docsDir}.`);
    }

    const { title, description, body } = parseFrontmatter(
      fs.readFileSync(filePath, 'utf8'),
      filePath,
    );

    return { slug, title, description, body } satisfies LlmsDocRecord;
  });
}

export function buildLlmsIndex(records: readonly LlmsDocRecord[]) {
  const bySlug = new Map(records.map((record) => [record.slug, record]));

  const sections: string[] = [
    '# Judex Labs Docs',
    `> Official public documentation for Judex Labs products, including Remand (${DOCS_CONFIG.remandVersion}) verification gate, Inquest (${DOCS_CONFIG.version}) Google Chrome (MV3) browser extension, rule references, MCP servers, and agent plugins.`,
    [
      `For the complete single-file plain-text corpus, see [llms-full.txt](${DOCS_CONFIG.siteUrl}/llms-full.txt).`,
      '',
      'Per-product corpora:',
      ...PRODUCTS.map(
        (product) =>
          `- [${product.name} (${product.version})](${DOCS_CONFIG.siteUrl}${product.llmsFullPath})`,
      ),
    ].join('\n'),
  ];

  for (const product of PRODUCTS) {
    for (const group of getSidebarGroups(product.id)) {
      const lines = group.items
        .map((item) => {
          const record = bySlug.get(item.slug);

          if (record === undefined) {
            return null;
          }

          const canonicalUrl = getCanonicalUrl(toLocalePath(item.slug, 'en'));

          return `- [${record.title}](${canonicalUrl}): ${record.description}`;
        })
        .filter((line): line is string => line !== null);

      if (lines.length > 0) {
        sections.push(`## ${product.name} — ${group.label.en}\n\n${lines.join('\n')}`);
      }
    }
  }

  sections.push(
    [
      '## Optional',
      '',
      `- [Judex Labs Portal](${DOCS_CONFIG.portalUrl}): Product overview, Chrome Web Store status, and privacy commitments.`,
      `- [Remand Repository](${DOCS_CONFIG.remandRepoUrl}): Open-source MIT-licensed Remand CLI, Tree-sitter guards, native adapters, and @judexlabs/remand-lint.`,
      `- [Inquest Privacy Policy](${DOCS_CONFIG.privacyExtensionUrl}): Chrome Web Store data disclosure, permissions breakdown, and local-first privacy guarantees.`,
      `- [Inquest MCP Repository](${DOCS_CONFIG.mcpRepoUrl}): Open-source MIT-licensed @judexlabs/inquest-mcp server, protocol package, and canonical inquest agent skill.`,
    ].join('\n'),
  );

  return `${sections.join('\n\n')}\n`;
}

export function buildLlmsFull(records: readonly LlmsDocRecord[]) {
  return renderLlmsCorpus(records, ALL_DOC_SLUGS);
}

export function buildProductLlmsFull(productId: ProductId, records: readonly LlmsDocRecord[]) {
  const orderedSlugs = getSidebarGroups(productId).flatMap((group) =>
    group.items.map((item) => item.slug),
  );

  return renderLlmsCorpus(records, orderedSlugs);
}
