import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS_CONFIG } from '../config/docs';
import { getCanonicalUrl, toLocalePath } from '../i18n/locales';
import { ALL_DOC_SLUGS, SIDEBAR_GROUPS } from '../i18n/sidebar';

export interface LlmsDocRecord {
  slug: string;
  title: string;
  description: string;
  body: string;
}

interface FencedBlock {
  openingIndent: string;
  lines: string[];
}

const FENCE_TOKEN_PREFIX = '\u0000JUDEX_FENCE_';
const FENCE_TOKEN_SUFFIX = '\u0000';

function resolveEnglishDocsDir() {
  const cwdDir = path.resolve(process.cwd(), 'src/content/docs/en');

  return fs.existsSync(cwdDir)
    ? cwdDir
    : fileURLToPath(new URL('../content/docs/en', import.meta.url));
}

function unquoteYamlValue(raw: string) {
  const trimmed = raw.trim();

  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replaceAll('\\"', '"').replaceAll('\\\\', '\\');
  }

  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replaceAll("''", "'");
  }

  return trimmed;
}

function parseFrontmatter(source: string, filePath: string) {
  const normalized = source.replaceAll('\r\n', '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (match === null) {
    throw new Error(`Missing YAML frontmatter in ${filePath}.`);
  }

  const [, header, body] = match;
  const titleMatch = header.match(/^title:\s*(.+)$/m);
  const descMatch = header.match(/^description:\s*(.+)$/m);
  const title = titleMatch ? unquoteYamlValue(titleMatch[1]) : '';
  const description = descMatch ? unquoteYamlValue(descMatch[1]) : '';

  if (title === '' || description === '') {
    throw new Error(`Frontmatter in ${filePath} must define both title and description.`);
  }

  return { title, description, body };
}

function extractFencedBlocks(input: string) {
  const outLines: string[] = [];
  const blocks: FencedBlock[] = [];

  let active: { char: '`' | '~'; len: number; openingIndent: string; lines: string[] } | null =
    null;

  const flushActive = () => {
    if (active === null) {
      return;
    }

    const idx = blocks.length;

    blocks.push({ openingIndent: active.openingIndent, lines: active.lines });

    outLines.push(`${active.openingIndent}${FENCE_TOKEN_PREFIX}${idx}${FENCE_TOKEN_SUFFIX}`);

    active = null;
  };

  for (const line of input.split('\n')) {
    if (active === null) {
      const openMatch = line.match(/^([ \t]*)(`{3,}|~{3,})(.*)$/);

      if (openMatch !== null) {
        const [, openingIndent, marker, info] = openMatch;
        const char = marker[0] as '`' | '~';

        if (!(char === '`' && info.includes('`'))) {
          active = { char, len: marker.length, openingIndent, lines: [line] };

          continue;
        }
      }

      outLines.push(line);

      continue;
    }

    active.lines.push(line);

    if (new RegExp(`^[ \\t]*${active.char}{${active.len},}[ \\t]*$`).test(line)) {
      flushActive();
    }
  }

  flushActive();

  return { text: outLines.join('\n'), blocks };
}

function stripLeadingIndent(line: string, count: number) {
  if (count <= 0 || line === '') {
    return line;
  }

  let removed = 0;

  while (removed < count && (line[removed] === ' ' || line[removed] === '\t')) {
    removed += 1;
  }

  return line.slice(removed);
}

function restoreFencedBlocks(input: string, blocks: readonly FencedBlock[]) {
  const tokenPattern = new RegExp(`${FENCE_TOKEN_PREFIX}(\\d+)${FENCE_TOKEN_SUFFIX}`);

  return input
    .split('\n')
    .flatMap((line) => {
      const match = line.match(tokenPattern);

      if (match === null || match.index === undefined) {
        return [line];
      }

      const block = blocks[Number(match[1])];

      if (block === undefined) {
        return [line];
      }

      const prefix = line.slice(0, match.index);
      const quoteMatch = prefix.match(/^((?:[ \t]*>[ \t]?)+)/);
      const blockquotePrefix = quoteMatch?.[1] ?? '';
      const remainingIndent = prefix.slice(blockquotePrefix.length);
      const removedIndent = Math.max(0, block.openingIndent.length - remainingIndent.length);

      return block.lines.map((rawLine) => {
        const adjusted = stripLeadingIndent(rawLine, removedIndent);

        if (blockquotePrefix === '') {
          return adjusted;
        }

        return adjusted === '' ? blockquotePrefix.trimEnd() : `${blockquotePrefix}${adjusted}`;
      });
    })
    .join('\n');
}

function stripTopLevelImports(input: string) {
  const kept: string[] = [];
  let inMultilineImport = false;

  for (const line of input.split('\n')) {
    if (inMultilineImport) {
      inMultilineImport = !/from\s+['"][^'"]+['"]\s*;?\s*$/.test(line);

      continue;
    }

    if (/^import\s+(?:type\s+)?(?:[\w*{}$\s,]+from\s+)?['"][^'"]+['"]\s*;?\s*$/.test(line)) {
      continue;
    }

    if (/^import\s+(?:type\s+)?(?:\{|[\w*$]+,\s*\{)/.test(line)) {
      inMultilineImport = true;

      continue;
    }

    kept.push(line);
  }

  return kept.join('\n');
}

function dedentBlock(raw: string) {
  const lines = raw.split('\n');

  while (lines.length > 0 && lines[0].trim() === '') {
    lines.shift();
  }

  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }

  const indents = lines
    .filter((line) => line.trim() !== '')
    .map((line) => line.match(/^[ \t]*/)?.[0].length ?? 0);

  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;

  return lines.map((line) => (line.trim() === '' ? '' : line.slice(minIndent))).join('\n');
}

function extractAttr(attrs: string, name: string) {
  return (
    attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ??
    attrs.match(new RegExp(`\\b${name}='([^']*)'`))?.[1] ??
    ''
  );
}

function findTagEnd(source: string, openStart: number) {
  let braceDepth = 0;
  let quote: '"' | "'" | '`' | null = null;

  for (let i = openStart; i < source.length; i += 1) {
    const ch = source[i];

    if (quote !== null) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }

      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
    } else if (ch === '{') {
      braceDepth += 1;
    } else if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
    } else if (ch === '>' && braceDepth === 0) {
      return i;
    }
  }

  return -1;
}

function transformBalancedTag(
  input: string,
  tagName: string,
  paired: boolean,
  render?: (attrs: string, body: string) => string,
) {
  const openPattern = new RegExp(`[ \\t]*<${tagName}(?=[\\s>/])`, 'g');
  const closePattern = paired ? new RegExp(`[ \\t]*<\\/${tagName}>[ \\t]*`) : null;
  let result = input;
  let match = openPattern.exec(result);

  while (match !== null) {
    const start = match.index;
    const openEnd = findTagEnd(result, start);

    if (openEnd === -1) break;

    const attrs = result.slice(start, openEnd).replace(new RegExp(`^\\s*<${tagName}`), '');
    let replacement = '';
    let endOffset = openEnd + 1;

    if (closePattern !== null) {
      const closeMatch = result.slice(endOffset).match(closePattern);

      if (closeMatch === null || closeMatch.index === undefined) break;

      const rawReplacement = dedentBlock(result.slice(endOffset, endOffset + closeMatch.index));

      replacement = render
        ? render(attrs, rawReplacement)
        : rawReplacement
          ? `\n${rawReplacement}\n`
          : '';

      endOffset += closeMatch.index + closeMatch[0].length;
    } else {
      while (
        endOffset < result.length &&
        (result[endOffset] === ' ' || result[endOffset] === '\t')
      ) {
        endOffset += 1;
      }
    }

    result = `${result.slice(0, start)}${replacement}${result.slice(endOffset)}`;

    openPattern.lastIndex = start + replacement.length;

    match = openPattern.exec(result);
  }

  return result;
}

function parseTabLabels(attrs: string) {
  const items = attrs.match(/\bitems\s*=\s*\{\s*\[([\s\S]*?)\]\s*\}/)?.[1] ?? '';

  return new Map(
    [...items.matchAll(/\{([^{}]+)\}/g)]
      .map(
        (obj) =>
          [
            obj[1].match(/\bvalue\s*:\s*(['"])((?:\\.|(?!\1).)*)\1/)?.[2],
            obj[1]
              .match(/\blabel\s*:\s*(['"])((?:\\.|(?!\1).)*)\1/)?.[2]
              ?.replaceAll(/\\(['"])/g, '$1'),
          ] as const,
      )
      .filter((entry): entry is [string, string] => Boolean(entry[0] && entry[1])),
  );
}

function formatAside(attrs: string, inner: string) {
  const title = extractAttr(attrs, 'title');
  const body = dedentBlock(inner);
  const lines = body === '' ? [] : body.split('\n');

  if (title === '') {
    return lines.map((line) => (line === '' ? '>' : `> ${line}`)).join('\n');
  }

  if (lines.length === 0) {
    return `> **${title}**`;
  }

  const startsWithBlock = /^(?:[-*+]\s|\d+\.\s|>|#)/.test(lines[0]);

  if (lines.length === 1 && !startsWithBlock) {
    return `> **${title}:** ${lines[0]}`;
  }

  if (startsWithBlock) {
    return [`> **${title}:**`, ...lines.map((line) => (line === '' ? '>' : `> ${line}`))].join(
      '\n',
    );
  }

  return [
    `> **${title}:** ${lines[0]}`,
    ...lines.slice(1).map((line) => (line === '' ? '>' : `> ${line}`)),
  ].join('\n');
}

export function normalizeMdxToMarkdown(rawBody: string) {
  const { text: fencedText, blocks } = extractFencedBlocks(rawBody.replaceAll('\r\n', '\n'));
  const withoutImports = stripTopLevelImports(fencedText);

  const withBadges = withoutImports.replace(
    /<Badge\b([^>]*?)\s*(?:\/>|><\/Badge>)/g,
    (_m, attrs: string) => {
      const label = extractAttr(attrs, 'text');

      return label === '' ? '' : `\`${label}\``;
    },
  );

  const withAsides = withBadges.replace(
    /[ \t]*<Aside\b([^>]*)>([\s\S]*?)<\/Aside>[ \t]*/g,
    (_m, attrs: string, inner: string) => formatAside(attrs, inner),
  );

  const withCards = withAsides.replace(
    /[ \t]*<Card\b([^>]*)>([\s\S]*?)<\/Card>[ \t]*/g,
    (_m, attrs: string, inner: string) => {
      const title = extractAttr(attrs, 'title');
      const body = dedentBlock(inner);

      if (title === '') {
        return body === '' ? '' : `\n${body}\n`;
      }

      const content = body === '' ? `### ${title}` : `### ${title}\n\n${body}`;

      return `\n${content}\n`;
    },
  );

  const unwrapped = transformBalancedTag(withCards, 'Tabs', true, (tabsAttrs, tabsBody) => {
    const labels = parseTabLabels(tabsAttrs);

    const body = transformBalancedTag(tabsBody, 'TabItem', true, (itemAttrs, itemBody) => {
      const label = labels.get(extractAttr(itemAttrs, 'value')) ?? '';
      const content = [label ? `### ${label}` : '', itemBody].filter(Boolean).join('\n\n');

      return content ? `\n${content}\n` : '';
    });

    return body ? `\n${body}\n` : '';
  })
    .replace(/[ \t]*<\/?(?:Tabs|CardGrid|Steps)\b[^>]*>[ \t]*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return restoreFencedBlocks(unwrapped, blocks);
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
    `> Official public documentation for Judex Labs products, including the Judex Google Chrome (MV3) browser extension, ${DOCS_CONFIG.version} rule reference, loopback MCP server, and agent plugins.`,
    `For the complete single-file plain-text corpus, see [llms-full.txt](${DOCS_CONFIG.siteUrl}/llms-full.txt).`,
  ];

  for (const group of SIDEBAR_GROUPS) {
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
      sections.push(`## ${group.label.en}\n\n${lines.join('\n')}`);
    }
  }

  sections.push(
    [
      '## Optional',
      '',
      `- [Judex Labs Portal](${DOCS_CONFIG.portalUrl}): Product overview, Chrome Web Store status, and privacy commitments.`,
      `- [Browser Extension Privacy Policy](${DOCS_CONFIG.privacyExtensionUrl}): Chrome Web Store data disclosure, permissions breakdown, and local-first privacy guarantees.`,
      `- [Browser Extension MCP Repository](${DOCS_CONFIG.mcpRepoUrl}): Open-source MIT-licensed @judexlabs/browser-extension-mcp server, protocol package, and canonical judex agent skill.`,
    ].join('\n'),
  );

  return `${sections.join('\n\n')}\n`;
}

export function buildLlmsFull(records: readonly LlmsDocRecord[]) {
  const slugOrder = new Map(ALL_DOC_SLUGS.map((slug, index) => [slug, index]));

  const ordered = records.toSorted(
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
