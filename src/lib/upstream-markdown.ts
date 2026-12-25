import {
  UPSTREAM_INQUEST_EXTENSION,
  UPSTREAM_INQUEST_MCP,
  UPSTREAM_REMAND,
} from '../data/upstream';
import { toLocalePath, type Locale } from '../i18n/locales';
import { getSidebarGroups } from '../i18n/sidebar';

type ProductKey = 'inquest' | 'remand';

type ProductArtifact = 'extension' | 'liveChrome' | 'mcp' | 'protocol' | 'cli' | 'lint';

type UpstreamSource = 'inquest-mcp' | 'remand';

type UpstreamMetric =
  | 'rules'
  | 'seoGeoChecks'
  | 'mcpTools'
  | 'errorCodes'
  | 'remandBuiltInRules'
  | 'remandLintRules';

interface RuleIndexRow {
  id: string;
  groupOrDomain: string;
  meta: string;
  badgeOrAction: string;
  scopeOrLanguages: string;
  href?: string;
}

function toAnchorId(ruleId: string) {
  return ruleId.replace(/[^a-z0-9-]/gi, '').toLowerCase();
}

function formatInquestSeverity(severity: string) {
  if (severity === 'veto') {
    return 'Veto';
  }

  if (severity === 'warn') {
    return 'Warn';
  }

  return severity;
}

export function resolveProductVersion(product: ProductKey, artifact?: ProductArtifact) {
  if (product === 'inquest') {
    switch (artifact ?? 'mcp') {
      case 'mcp':
        return UPSTREAM_INQUEST_MCP.artifacts.mcp.version;
      case 'protocol':
        return UPSTREAM_INQUEST_MCP.artifacts.protocol.version;
      case 'extension':
        return UPSTREAM_INQUEST_EXTENSION.version;
      case 'liveChrome': {
        const liveVersion = UPSTREAM_INQUEST_EXTENSION.stores.chrome.liveVersion;

        if (liveVersion === null) {
          throw new Error(
            `No live Chrome Web Store version is published (status: "${UPSTREAM_INQUEST_EXTENSION.stores.chrome.status}").`,
          );
        }

        return liveVersion;
      }
      default:
        throw new Error(`Unsupported artifact "${artifact}" for product "inquest".`);
    }
  }

  switch (artifact ?? 'cli') {
    case 'cli':
      return UPSTREAM_REMAND.artifacts.cli.version;
    case 'lint':
      return UPSTREAM_REMAND.artifacts.lint.version;
    default:
      throw new Error(`Unsupported artifact "${artifact}" for product "remand".`);
  }
}

export function resolveUpstreamCount(source: UpstreamSource, metric: UpstreamMetric) {
  if (source === 'inquest-mcp') {
    switch (metric) {
      case 'rules':
        return UPSTREAM_INQUEST_MCP.rules.length;
      case 'seoGeoChecks':
        return UPSTREAM_INQUEST_MCP.seoGeoChecks.length;
      case 'mcpTools':
        return UPSTREAM_INQUEST_MCP.mcpTools.length;
      case 'errorCodes':
        return UPSTREAM_INQUEST_MCP.protocol.errorCodes.length;
      default:
        throw new Error(`Unsupported metric "${metric}" for source "inquest-mcp".`);
    }
  }

  switch (metric) {
    case 'rules':
      return UPSTREAM_REMAND.rules.length;
    case 'mcpTools':
      return UPSTREAM_REMAND.mcpTools.length;
    case 'remandBuiltInRules':
      return UPSTREAM_REMAND.rules.filter((rule) => rule.engine !== 'remand-lint').length;
    case 'remandLintRules':
      return UPSTREAM_REMAND.rules.filter((rule) => rule.engine === 'remand-lint').length;
    default:
      throw new Error(`Unsupported metric "${metric}" for source "remand".`);
  }
}

export function getRuleIndexHeaders(source: UpstreamSource, locale: Locale) {
  if (source === 'inquest-mcp') {
    return (
      locale === 'zh-cn'
        ? ['规则 ID', '分组', '类别', '严重级别', '作用域']
        : ['Rule ID', 'Group', 'Category', 'Severity', 'Scope']
    ) as readonly [string, string, string, string, string];
  }

  return (
    locale === 'zh-cn'
      ? ['规则 ID', '域', '引擎', '默认动作', '语言']
      : ['Rule ID', 'Domain', 'Engine', 'Default Action', 'Languages']
  ) as readonly [string, string, string, string, string];
}

export function renderRuleIndexRows(source: UpstreamSource, locale: Locale) {
  if (source === 'inquest-mcp') {
    const inquestSlugs = new Set<string>(
      getSidebarGroups('inquest').flatMap((group) => group.items.map((item) => item.slug)),
    );

    return UPSTREAM_INQUEST_MCP.rules.map((rule) => {
      const targetSlug = `inquest/rules/${rule.group}`;

      const row: RuleIndexRow = {
        id: rule.id,
        groupOrDomain: rule.group,
        meta: rule.category,
        badgeOrAction: formatInquestSeverity(rule.defaultSeverity),
        scopeOrLanguages: rule.scope,
      };

      if (inquestSlugs.has(targetSlug)) {
        row.href = `${toLocalePath(targetSlug, locale)}#${toAnchorId(rule.id)}`;
      }

      return row;
    }) satisfies ReadonlyArray<RuleIndexRow>;
  }

  const remandSlugs = new Set<string>(
    getSidebarGroups('remand').flatMap((group) => group.items.map((item) => item.slug)),
  );

  return UPSTREAM_REMAND.rules.map((rule) => {
    const targetSlug =
      rule.engine === 'remand-lint' ? 'remand/rules/remand-lint' : 'remand/rules/built-in';

    const row: RuleIndexRow = {
      id: rule.id,
      groupOrDomain: rule.domain,
      meta: rule.engine,
      badgeOrAction: rule.defaultAction.toUpperCase(),
      scopeOrLanguages: rule.languages.join(', '),
    };

    if (remandSlugs.has(targetSlug)) {
      row.href = `${toLocalePath(targetSlug, locale)}#${toAnchorId(rule.id)}`;
    }

    return row;
  }) satisfies ReadonlyArray<RuleIndexRow>;
}

export function renderRuleIndexMarkdown(source: UpstreamSource, locale: Locale) {
  const headers = getRuleIndexHeaders(source, locale);
  const rows = renderRuleIndexRows(source, locale);

  const lines = [
    `| ${headers.join(' | ')} |`,
    '| --- | --- | --- | --- | --- |',
    ...rows.map((row) => {
      const idCell = row.href ? `[\`${row.id}\`](${row.href})` : `\`${row.id}\``;

      return `| ${idCell} | \`${row.groupOrDomain}\` | \`${row.meta}\` | \`${row.badgeOrAction}\` | \`${row.scopeOrLanguages}\` |`;
    }),
  ];

  return lines.join('\n');
}
