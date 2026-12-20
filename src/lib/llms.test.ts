import { describe, expect, it } from 'vite-plus/test';
import { DOCS_CONFIG } from '../config/docs';
import { getCanonicalUrl, toLocalePath } from '../i18n/locales';
import { ALL_DOC_SLUGS, SIDEBAR_GROUPS } from '../i18n/sidebar';
import {
  buildLlmsFull,
  buildLlmsIndex,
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
      "import { formatProbeForAgent } from '@judexlabs/browser-extension-protocol';",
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

    expect(output).toContain(
      "import { formatProbeForAgent } from '@judexlabs/browser-extension-protocol';",
    );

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
      '  The Judex extension targets **Google Chrome** using Manifest V3.',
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
      '    agy plugin install judex',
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
      '> **Browser compatibility:** The Judex extension targets **Google Chrome** using Manifest V3.',
    );

    expect(output).toContain('### Popup\n\nQuick actions from the toolbar. `Veto`');
    expect(output).toContain('1. **First step**');
    expect(output).toContain('### Antigravity\n\nRun the CLI:');
    expect(output).not.toContain('### Other');
    expect(output).toContain('```bash\nagy plugin install judex\n```');
    expect(output).toContain('| `layout/horizontal-overflow` | `Veto` |');
    expect(output).not.toMatch(/<\/?(Aside|Badge|Card|CardGrid|Steps|Tabs|TabItem)\b/);
  });
});

describe('loadEnglishLlmsRecords, buildLlmsIndex, and buildLlmsFull', () => {
  it('loads all 18 English MDX files in exact SIDEBAR_GROUPS order', () => {
    const records = loadEnglishLlmsRecords();

    expect(records).toHaveLength(18);
    expect(records.map((record) => record.slug)).toEqual(ALL_DOC_SLUGS);

    for (const record of records) {
      expect(record.title.length).toBeGreaterThan(0);
      expect(record.description.length).toBeGreaterThan(0);
      expect(record.body.length).toBeGreaterThan(0);
    }
  });

  it('builds /llms.txt following llmstxt.org structure with 5 sections, 18 canonical URLs, and Optional links', () => {
    const records = loadEnglishLlmsRecords();
    const index = buildLlmsIndex(records);
    const lines = index.split('\n');

    expect(lines[0]).toBe('# Judex Labs Docs');
    expect(index).toMatch(/^>\s+\S+/m);
    expect(index).toContain(`${DOCS_CONFIG.siteUrl}/llms-full.txt`);

    for (const group of SIDEBAR_GROUPS) {
      expect(index).toContain(`## ${group.label.en}`);

      for (const item of group.items) {
        const canonicalUrl = getCanonicalUrl(toLocalePath(item.slug, 'en'));

        expect(canonicalUrl.endsWith('/')).toBe(false);
        expect(index).toContain(`](${canonicalUrl})`);
      }
    }

    expect(index).toContain('## Optional');
    expect(index).toContain(DOCS_CONFIG.portalUrl);
    expect(index).toContain(DOCS_CONFIG.privacyExtensionUrl);
    expect(index).toContain(DOCS_CONFIG.mcpRepoUrl);
  });

  it('builds /llms-full.txt in SIDEBAR_GROUPS order with canonical URL headers and zero leaked imports', () => {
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
    expect(outsideCodeFences).not.toMatch(/<\/?(Aside|Badge|Card|CardGrid|Steps|Tabs|TabItem)\b/);

    for (const heading of [
      '### Antigravity',
      '### Claude Code',
      '### Codex',
      '### DeepSeek Harness (dsh)',
      '### Other MCP Clients',
    ]) {
      expect(full, `expected ${heading} in llms-full.txt`).toContain(heading);
    }
  });
});
