import { describe, expect, it } from 'vite-plus/test';
import { DOCS_CONFIG } from '../config/docs';
import { PRODUCTS } from '../config/products';
import { UPSTREAM_INQUEST_MCP, UPSTREAM_REMAND } from '../data/upstream';
import { getCanonicalUrl, toLocalePath } from '../i18n/locales';
import { ALL_DOC_SLUGS, getSidebarGroups } from '../i18n/sidebar';
import {
  buildLlmsFull,
  buildLlmsIndex,
  buildProductLlmsFull,
  loadEnglishLlmsRecords,
  normalizeMdxToMarkdown,
} from './llms';

function stripFencedCodeBlocks(markdown: string) {
  const lines = markdown.split('\n');
  const outsideLines: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLength = 0;

  for (const line of lines) {
    if (fenceChar === null) {
      const openMatch = line.match(/^[ \t]*(`{3,}|~{3,})/);

      if (openMatch !== null) {
        fenceChar = openMatch[1][0] as '`' | '~';

        fenceLength = openMatch[1].length;

        continue;
      }

      outsideLines.push(line);

      continue;
    }

    const closePattern = new RegExp(`^[ \\t]*${fenceChar}{${fenceLength},}[ \\t]*$`);

    if (closePattern.test(line)) {
      fenceChar = null;

      fenceLength = 0;
    }
  }

  return outsideLines.join('\n');
}

describe('normalizeMdxToMarkdown', () => {
  it('strips top-level ESM imports outside code fences while preserving imports inside fences', () => {
    const input = [
      "import Aside from '../../../../components/mdx/Aside.astro';",
      'import {',
      '  Card,',
      '  CardGrid,',
      "} from '../../../../components/mdx/cards';",
      '',
      'Intro paragraph.',
      '',
      '```ts',
      "import { formatProbeForAgent } from '@judexlabs/inquest-protocol';",
      'console.log(formatProbeForAgent);',
      '```',
      '',
      '~~~js',
      "import Aside from './keep-me';",
      '~~~',
    ].join('\n');

    const output = normalizeMdxToMarkdown(input);
    const outside = stripFencedCodeBlocks(output);

    expect(outside).not.toContain('import Aside');
    expect(outside).not.toContain('CardGrid');
    expect(output).toContain("import { formatProbeForAgent } from '@judexlabs/inquest-protocol';");
    expect(output).toContain("import Aside from './keep-me';");
  });

  it('unwraps Aside, Badge, Card, CardGrid, Steps, Tabs, and TabItem while preserving tables and code blocks', () => {
    const input = [
      "import Aside from '../../../../components/mdx/Aside.astro';",
      "import Badge from '../../../../components/mdx/Badge.astro';",
      "import Card from '../../../../components/mdx/Card.astro';",
      "import CardGrid from '../../../../components/mdx/CardGrid.astro';",
      "import Steps from '../../../../components/mdx/Steps.astro';",
      "import TabItem from '../../../../components/mdx/TabItem.astro';",
      "import Tabs from '../../../../components/mdx/Tabs.astro';",
      '',
      '<Badge text="0.1.0" />',
      '',
      '<Aside type="note" title="Browser compatibility">',
      '  The Inquest extension targets **Google Chrome** using Manifest V3.',
      '</Aside>',
      '',
      '<CardGrid>',
      '  <Card title="Popup" icon="rocket">',
      '    Quick actions from the toolbar. <Badge text="Veto" variant="danger" />',
      '  </Card>',
      '</CardGrid>',
      '',
      '<Steps>',
      '',
      '1. **First step**',
      '',
      '   Step details.',
      '',
      '</Steps>',
      '',
      '<Tabs',
      '  items={[',
      "    { value: 'antigravity', label: 'Antigravity' },",
      "    { value: 'other', label: 'Other' },",
      '  ]}',
      '>',
      '  <TabItem value="antigravity">',
      '    Run the CLI:',
      '',
      '    ```bash',
      '    agy plugin install inquest',
      '    ```',
      '  </TabItem>',
      '</Tabs>',
      '',
      '| Rule | Severity |',
      '| --- | --- |',
      '| `layout/horizontal-overflow` | <Badge text="Veto" variant="danger" /> |',
    ].join('\n');

    const output = normalizeMdxToMarkdown(input);

    expect(output).toContain('`0.1.0`');

    expect(output).toContain(
      '> **Browser compatibility:** The Inquest extension targets **Google Chrome** using Manifest V3.',
    );

    expect(output).toContain('### Popup\n\nQuick actions from the toolbar. `Veto`');
    expect(output).toContain('1. **First step**');
    expect(output).toContain('### Antigravity\n\nRun the CLI:');
    expect(output).not.toContain('### Other');
    expect(output).toContain('```bash\nagy plugin install inquest\n```');
    expect(output).toContain('| `layout/horizontal-overflow` | `Veto` |');
    expect(output).not.toMatch(/<\/?(Aside|Badge|Card|CardGrid|Steps|Tabs|TabItem)\b/);
  });

  it('expands ProductVersion, UpstreamCount, and RuleIndexTable tags outside code fences', () => {
    const input = [
      "import ProductVersion from '../../../../components/mdx/ProductVersion.astro';",
      "import UpstreamCount from '../../../../components/mdx/UpstreamCount.astro';",
      "import RuleIndexTable from '../../../../components/mdx/RuleIndexTable.astro';",
      '',
      'MCP: <ProductVersion product="inquest" artifact="mcp" />',
      'Live Chrome: <ProductVersion product="inquest" artifact="liveChrome"></ProductVersion>',
      'Remand CLI: <ProductVersion product="remand" artifact="cli" />',
      'Inquest Rules: <UpstreamCount source="inquest-mcp" metric="rules" />',
      'SEO/GEO Checks: <UpstreamCount source="inquest-mcp" metric="seoGeoChecks"></UpstreamCount>',
      'MCP Tools: <UpstreamCount source="inquest-mcp" metric="mcpTools" />',
      'Error Codes: <UpstreamCount source="inquest-mcp" metric="errorCodes" />',
      'Remand Built-in: <UpstreamCount source="remand" metric="remandBuiltInRules" />',
      'Remand Lint: <UpstreamCount source="remand" metric="remandLintRules" />',
      '',
      '<RuleIndexTable source="inquest-mcp" locale="en" />',
      '',
      '<RuleIndexTable source="remand" locale="en"></RuleIndexTable>',
      '',
      '```mdx',
      '<ProductVersion product="inquest" artifact="mcp" />',
      '<UpstreamCount source="inquest-mcp" metric="rules" />',
      '<RuleIndexTable source="inquest-mcp" locale="en" />',
      '```',
    ].join('\n');

    const output = normalizeMdxToMarkdown(input);
    const outside = stripFencedCodeBlocks(output);

    expect(outside).not.toMatch(/<\/?(ProductVersion|UpstreamCount|RuleIndexTable)\b/);
    expect(outside).not.toMatch(/^import\s+/m);
    expect(outside).toContain('MCP: 0.3.0');
    expect(outside).toContain('Live Chrome: 0.1.0');
    expect(outside).toContain('Remand CLI: 0.1.0');
    expect(outside).toContain('Inquest Rules: 22');
    expect(outside).toContain('SEO/GEO Checks: 17');
    expect(outside).toContain('MCP Tools: 16');
    expect(outside).toContain('Error Codes: 16');
    expect(outside).toContain('Remand Built-in: 20');
    expect(outside).toContain('Remand Lint: 15');

    expect(outside).toContain('| Rule ID | Group | Category | Severity | Scope |');
    expect(outside).toContain('design-drift/color-token-bypass');
    expect(outside).toContain('slop/heavy-ai-decoration');

    for (const rule of UPSTREAM_INQUEST_MCP.rules) {
      expect(outside, `expected inquest rule ${rule.id}`).toContain(rule.id);
    }

    expect(outside).toContain('| Rule ID | Domain | Engine | Default Action | Languages |');

    for (const rule of UPSTREAM_REMAND.rules) {
      expect(outside, `expected remand rule ${rule.id}`).toContain(rule.id);
    }

    expect(output).toContain('```mdx\n<ProductVersion product="inquest" artifact="mcp" />');
    expect(output).toContain('<UpstreamCount source="inquest-mcp" metric="rules" />');
    expect(output).toContain('<RuleIndexTable source="inquest-mcp" locale="en" />\n```');
  });

  it('expands dynamic upstream tags inside Aside and Card blocks and localizes RuleIndexTable headers', () => {
    const input = [
      '<Aside type="note" title="Release">',
      '  Inquest <ProductVersion product="inquest" artifact="mcp" /> checks <UpstreamCount source="inquest-mcp" metric="rules" /> rules.',
      '</Aside>',
      '',
      '<RuleIndexTable source="inquest-mcp" locale="zh-cn" />',
    ].join('\n');

    const output = normalizeMdxToMarkdown(input);

    expect(output).toContain('> **Release:** Inquest 0.3.0 checks 22 rules.');
    expect(output).toContain('| 规则 ID | 分组 | 类别 | 严重级别 | 作用域 |');
    expect(output).toContain('design-drift/color-token-bypass');
    expect(output).not.toMatch(/<\/?(ProductVersion|UpstreamCount|RuleIndexTable)\b/);
  });
});

describe('multi-product LLM corpora', () => {
  it('loads all 33 English MDX files in exact canonical registry and sidebar order', () => {
    const records = loadEnglishLlmsRecords();

    expect(records).toHaveLength(33);
    expect(records.map((record) => record.slug)).toEqual(ALL_DOC_SLUGS);

    for (const record of records) {
      expect(record.title.length).toBeGreaterThan(0);
      expect(record.description.length).toBeGreaterThan(0);
      expect(record.body.length).toBeGreaterThan(0);
    }
  });

  it('builds /llms.txt with per-product links, 9 product-group sections, 33 canonical URLs, and Optional links', () => {
    const records = loadEnglishLlmsRecords();
    const index = buildLlmsIndex(records);
    const lines = index.split('\n');

    expect(lines[0]).toBe('# Judex Labs Docs');
    expect(index).toMatch(/^>\s+\S+/m);
    expect(index).toContain(`${DOCS_CONFIG.siteUrl}/llms-full.txt`);
    expect(index).toContain(`${DOCS_CONFIG.siteUrl}/remand/llms-full.txt`);
    expect(index).toContain(`${DOCS_CONFIG.siteUrl}/inquest/llms-full.txt`);

    for (const product of PRODUCTS) {
      for (const group of getSidebarGroups(product.id)) {
        expect(index).toContain(`## ${product.name} — ${group.label.en}`);

        for (const item of group.items) {
          const canonicalUrl = getCanonicalUrl(toLocalePath(item.slug, 'en'));

          expect(canonicalUrl.endsWith('/')).toBe(false);
          expect(index).toContain(`](${canonicalUrl})`);
        }
      }
    }

    expect(index).toContain('## Optional');
    expect(index).toContain(DOCS_CONFIG.portalUrl);
    expect(index).toContain(DOCS_CONFIG.remandRepoUrl);
    expect(index).toContain(DOCS_CONFIG.privacyExtensionUrl);
    expect(index).toContain(DOCS_CONFIG.mcpRepoUrl);
  });

  it('builds /llms-full.txt across all 33 pages with zero leaked imports or MDX tags', () => {
    const records = loadEnglishLlmsRecords();
    const full = buildLlmsFull(records);

    let previousOffset = -1;

    for (const slug of ALL_DOC_SLUGS) {
      const canonicalUrl = getCanonicalUrl(toLocalePath(slug, 'en'));
      const offset = full.indexOf(canonicalUrl);

      expect(offset, `expected ${canonicalUrl} in llms-full.txt`).toBeGreaterThan(previousOffset);

      previousOffset = offset;
    }

    const outsideCodeFences = stripFencedCodeBlocks(full);

    expect(outsideCodeFences).not.toMatch(/^import\s+/m);
    expect(outsideCodeFences).not.toContain('import {');

    expect(outsideCodeFences).not.toMatch(
      /<\/?(Aside|Badge|Card|CardGrid|Steps|Tabs|TabItem|ProductVersion|UpstreamCount|RuleIndexTable)\b/,
    );
  });

  it('builds isolated per-product corpora for remand (12 pages) and inquest (21 pages)', () => {
    const records = loadEnglishLlmsRecords();
    const remandFull = buildProductLlmsFull('remand', records);
    const inquestFull = buildProductLlmsFull('inquest', records);

    const remandSlugs = getSidebarGroups('remand').flatMap((g) => g.items.map((i) => i.slug));
    const inquestSlugs = getSidebarGroups('inquest').flatMap((g) => g.items.map((i) => i.slug));

    expect(remandSlugs).toHaveLength(12);
    expect(inquestSlugs).toHaveLength(21);

    for (const slug of remandSlugs) {
      expect(remandFull).toContain(`URL: ${getCanonicalUrl(toLocalePath(slug, 'en'))}`);
    }

    expect(remandFull).not.toContain('URL: https://docs.judexlabs.com/inquest');

    expect(stripFencedCodeBlocks(remandFull)).not.toMatch(
      /<\/?(ProductVersion|UpstreamCount|RuleIndexTable)\b/,
    );

    for (const slug of inquestSlugs) {
      expect(inquestFull).toContain(`URL: ${getCanonicalUrl(toLocalePath(slug, 'en'))}`);
    }

    expect(inquestFull).not.toContain('URL: https://docs.judexlabs.com/remand');

    expect(stripFencedCodeBlocks(inquestFull)).not.toMatch(
      /<\/?(ProductVersion|UpstreamCount|RuleIndexTable)\b/,
    );
  });

  it('expands dynamic upstream tags inside buildLlmsFull and both buildProductLlmsFull outputs', () => {
    const syntheticRecords = [
      {
        slug: 'remand',
        title: 'Remand',
        description: 'Remand overview.',
        body: [
          'CLI <ProductVersion product="remand" artifact="cli" />',
          'Built-in <UpstreamCount source="remand" metric="remandBuiltInRules" />',
          '<RuleIndexTable source="remand" locale="en" />',
        ].join('\n\n'),
      },
      {
        slug: 'inquest',
        title: 'Inquest',
        description: 'Inquest overview.',
        body: [
          'MCP <ProductVersion product="inquest" artifact="mcp" />',
          'Rules <UpstreamCount source="inquest-mcp" metric="rules" />',
          '<RuleIndexTable source="inquest-mcp" locale="en" />',
        ].join('\n\n'),
      },
    ];

    const full = stripFencedCodeBlocks(buildLlmsFull(syntheticRecords));
    const remandFull = stripFencedCodeBlocks(buildProductLlmsFull('remand', syntheticRecords));
    const inquestFull = stripFencedCodeBlocks(buildProductLlmsFull('inquest', syntheticRecords));

    for (const corpus of [full, remandFull, inquestFull]) {
      expect(corpus).not.toMatch(/<\/?(ProductVersion|UpstreamCount|RuleIndexTable)\b/);
    }

    expect(remandFull).toContain('CLI 0.1.0');
    expect(remandFull).toContain('Built-in 20');
    expect(remandFull).toContain('RMD-CFG-001');
    expect(inquestFull).toContain('MCP 0.3.0');
    expect(inquestFull).toContain('Rules 22');
    expect(inquestFull).toContain('design-drift/color-token-bypass');
    expect(inquestFull).toContain('slop/heavy-ai-decoration');
  });
});
