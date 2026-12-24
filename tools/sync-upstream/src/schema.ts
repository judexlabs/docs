import type {
  DocketManifest,
  InquestExtensionManifest,
  InquestMcpManifest,
  RemandManifest,
  SourceId,
  SyncState,
} from './schema-types.ts';
import { compareSemver, parseSemver } from './semver.ts';

export type { SourceId, SyncState };

export const PUBLIC_REPO_ALLOWLIST: Record<'inquest-mcp' | 'remand' | 'docket', string> = {
  'inquest-mcp': 'judexlabs/inquest-mcp',
  remand: 'judexlabs/remand',
  docket: 'judexlabs/docket',
};

export type UpstreamManifest =
  | InquestMcpManifest
  | InquestExtensionManifest
  | RemandManifest
  | DocketManifest;

const PRIVATE_REPO_PATTERN = new RegExp(
  `${['judexlabs', 'inquest'].join('/')}(?!(?:-mcp|-protocol)(?=$|[^a-zA-Z0-9_-]))`,
  'i',
);

const WCAG_GUARD_PATTERN = new RegExp(`${['wcag', 'guard'].join('-')}(?![a-z])`, 'i');

const FORBIDDEN_LITERALS: readonly string[] = [
  ['@judexlabs', 'inquest-extension'].join('/'),
  ['@judexlabs', 'inquest-core'].join('/'),
  ['@judexlabs', 'core'].join('/'),
  ['apps', 'extension'].join('/'),
  ['packages', 'core'].join('/'),
  ['normalize', 'ThemePatch'].join(''),
  ['docs', 'superpowers', ''].join('/'),
  ['', 'Users', ''].join('/'),
  ['', 'home', ''].join('/'),
  ['file:..', ''].join('/'),
  ['litingyes', 'judex'].join('/'),
  ['browser-extension-mcp', 'blob', 'main', ''].join('/'),
  ['inquest-mcp', 'blob', 'main', ''].join('/'),
  ['href=', '"#"'].join(''),
  ['javascript:', 'void(0)'].join(''),
  ['animate', 'pulse'].join('-'),
];

const FORBIDDEN_CHECKS = FORBIDDEN_LITERALS.map((token) => ({
  token,
  lower: token.toLowerCase(),
}));

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}(?:T.*)?$/;

function assertRecord(value: unknown, label: string) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }

  return value as Record<string, unknown>;
}

function assertNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label} must be a non-empty string`);
  }

  return value;
}

function assertStringFields(record: Record<string, unknown>, label: string, fields: string[]) {
  for (const field of fields) {
    assertNonEmptyString(record[field], `${label}.${field}`);
  }
}

function assertHttpsUrl(value: unknown, label: string) {
  const str = assertNonEmptyString(value, label);
  let parsed: URL;

  try {
    parsed = new URL(str);
  } catch {
    throw new Error(`${label} must be a valid URL`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`${label} must use https:`);
  }

  return str;
}

function assertStringArray(value: unknown, label: string, allowEmpty = false) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }

  return value.map((item, idx) => {
    if (allowEmpty) {
      if (typeof item !== 'string') {
        throw new Error(`${label}[${idx}] must be a string`);
      }

      return item;
    }

    return assertNonEmptyString(item, `${label}[${idx}]`);
  });
}

function assertInteger(value: unknown, label: string, min: number, max?: number) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new Error(`${label} must be an integer >= ${min}`);
  }

  if (max !== undefined && value > max) {
    throw new Error(`${label} must be an integer <= ${max}`);
  }
}

function assertSemverField(value: unknown, label: string) {
  const str = assertNonEmptyString(value, label);

  parseSemver(str);

  return str;
}

function scanForForbiddenTokens(value: unknown, pathLabel: string): void {
  if (typeof value === 'string') {
    if (PRIVATE_REPO_PATTERN.test(value)) {
      throw new Error(`Forbidden private repository reference detected at ${pathLabel}`);
    }

    if (WCAG_GUARD_PATTERN.test(value)) {
      throw new Error(`Forbidden internal guard reference detected at ${pathLabel}`);
    }

    const lowerValue = value.toLowerCase();

    for (const { token, lower } of FORBIDDEN_CHECKS) {
      if (lowerValue.includes(lower)) {
        throw new Error(`Forbidden token "${token}" detected at ${pathLabel}`);
      }
    }

    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      scanForForbiddenTokens(value[i], `${pathLabel}[${i}]`);
    }

    return;
  }

  if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      scanForForbiddenTokens(key, `${pathLabel}.<key:${key}>`);

      scanForForbiddenTokens(entry, `${pathLabel}.${key}`);
    }
  }
}

function assertArrayItems(
  value: unknown,
  label: string,
  check: (item: Record<string, unknown>, itemLabel: string) => void,
) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }

  for (let i = 0; i < value.length; i += 1) {
    const itemLabel = `${label}[${i}]`;

    check(assertRecord(value[i], itemLabel), itemLabel);
  }
}

function validateStandards(value: unknown, label: string) {
  assertArrayItems(value, label, (std, itemLabel) => {
    assertStringFields(std, itemLabel, ['source', 'title']);

    assertHttpsUrl(std.url, `${itemLabel}.url`);

    if (std.code !== undefined) {
      assertNonEmptyString(std.code, `${itemLabel}.code`);
    }
  });
}

function validateMcpTools(value: unknown, label: string) {
  assertArrayItems(value, label, (tool, itemLabel) => {
    assertStringFields(tool, itemLabel, ['name', 'description']);

    if (tool.inputKeys !== undefined) {
      assertStringArray(tool.inputKeys, `${itemLabel}.inputKeys`, true);
    }
  });
}

function validateArtifact(value: unknown, label: string) {
  const artifact = assertRecord(value, label);

  assertStringFields(artifact, label, ['name', 'registry']);

  assertSemverField(artifact.version, `${label}.version`);

  if (artifact.status !== undefined) {
    assertNonEmptyString(artifact.status, `${label}.status`);
  }

  return artifact;
}

function validatePublicHeader(
  record: Record<string, unknown>,
  sourceId: 'inquest-mcp' | 'remand' | 'docket',
) {
  const expectedRepo = PUBLIC_REPO_ALLOWLIST[sourceId];

  if (record.repo !== expectedRepo) {
    throw new Error(`Disallowed repo for ${sourceId}: expected ${expectedRepo}`);
  }

  assertStringFields(record, 'manifest', ['productId', 'tag']);

  assertHttpsUrl(record.releaseUrl, 'releaseUrl');

  assertHttpsUrl(record.changelogUrl, 'changelogUrl');
}

function validateInquestMcp(record: Record<string, unknown>) {
  validatePublicHeader(record, 'inquest-mcp');

  const artifacts = assertRecord(record.artifacts, 'artifacts');

  validateArtifact(artifacts.mcp, 'artifacts.mcp');

  validateArtifact(artifacts.protocol, 'artifacts.protocol');

  const install = assertRecord(record.install, 'install');

  assertHttpsUrl(install.universalInstallUrl, 'install.universalInstallUrl');

  assertHttpsUrl(install.fallbackInstallUrl, 'install.fallbackInstallUrl');

  assertNonEmptyString(install.pluginPath, 'install.pluginPath');

  validateMcpTools(record.mcpTools, 'mcpTools');

  const protocol = assertRecord(record.protocol, 'protocol');

  assertInteger(protocol.bridgeProtocolVersion, 'protocol.bridgeProtocolVersion', 1);

  assertInteger(protocol.defaultBridgePort, 'protocol.defaultBridgePort', 1, 65535);

  assertStringArray(protocol.capabilities, 'protocol.capabilities');

  assertStringArray(protocol.errorCodes, 'protocol.errorCodes');

  assertStringArray(protocol.runtimeExports, 'protocol.runtimeExports');

  assertStringArray(protocol.typeExports, 'protocol.typeExports');

  const wsCloseCodes = assertRecord(protocol.wsCloseCodes, 'protocol.wsCloseCodes');

  assertInteger(wsCloseCodes.authFailed, 'protocol.wsCloseCodes.authFailed', 1000, 4999);

  assertInteger(wsCloseCodes.pairingLocked, 'protocol.wsCloseCodes.pairingLocked', 1000, 4999);

  assertStringArray(record.ruleGroups, 'ruleGroups');

  assertArrayItems(record.rules, 'rules', (rule, itemLabel) => {
    assertStringFields(rule, itemLabel, ['id', 'group', 'category', 'defaultSeverity', 'scope']);

    validateStandards(rule.standards, `${itemLabel}.standards`);
  });

  assertArrayItems(record.seoGeoChecks, 'seoGeoChecks', (check, itemLabel) => {
    assertStringFields(check, itemLabel, ['id', 'dimension']);

    if (typeof check.requiresNetwork !== 'boolean') {
      throw new Error(`${itemLabel}.requiresNetwork must be a boolean`);
    }

    assertStringArray(check.targets, `${itemLabel}.targets`);

    validateStandards(check.standards, `${itemLabel}.standards`);
  });
}

function validateInquestExtension(record: Record<string, unknown>) {
  if (record.repo !== undefined) {
    throw new Error('inquest-extension manifest must not include repo');
  }

  assertNonEmptyString(record.productId, 'productId');

  const version = assertSemverField(record.version, 'version');
  const releasedAt = assertNonEmptyString(record.releasedAt, 'releasedAt');

  if (!ISO_DATE_PREFIX.test(releasedAt)) {
    throw new Error('releasedAt must be an ISO date string');
  }

  assertStringArray(record.chromeDataUseCertifications, 'chromeDataUseCertifications');

  assertArrayItems(record.dataDisclosures, 'dataDisclosures', (row, itemLabel) => {
    assertStringFields(row, itemLabel, [
      'dataProcessed',
      'destination',
      'featureMode',
      'transmittedOffDevice',
    ]);
  });

  assertArrayItems(record.permissions, 'permissions', (row, itemLabel) => {
    assertStringFields(row, itemLabel, ['permission', 'type', 'justification']);
  });

  assertStringArray(record.themePresets, 'themePresets');

  const chrome = assertRecord(assertRecord(record.stores, 'stores').chrome, 'stores.chrome');

  assertNonEmptyString(chrome.extensionId, 'stores.chrome.extensionId');

  const status = assertNonEmptyString(chrome.status, 'stores.chrome.status');

  if (status === 'live') {
    if (typeof chrome.liveVersion !== 'string' || typeof chrome.url !== 'string') {
      throw new Error('stores.chrome must define liveVersion and url when status is "live"');
    }

    const liveVersion = assertSemverField(chrome.liveVersion, 'stores.chrome.liveVersion');

    assertHttpsUrl(chrome.url, 'stores.chrome.url');

    if (compareSemver(liveVersion, version) > 0) {
      throw new Error(
        `stores.chrome.liveVersion (${liveVersion}) cannot exceed version (${version})`,
      );
    }
  } else if (chrome.liveVersion !== null || chrome.url !== null) {
    throw new Error('stores.chrome must set liveVersion and url to null when status is not "live"');
  }
}

function validateRemand(record: Record<string, unknown>) {
  validatePublicHeader(record, 'remand');

  const artifacts = assertRecord(record.artifacts, 'artifacts');
  const cli = validateArtifact(artifacts.cli, 'artifacts.cli');

  assertNonEmptyString(cli.binary, 'artifacts.cli.binary');

  assertHttpsUrl(cli.installScriptUrl, 'artifacts.cli.installScriptUrl');

  validateArtifact(artifacts.lint, 'artifacts.lint');

  assertStringArray(record.cliSubcommands, 'cliSubcommands');

  validateMcpTools(record.mcpTools, 'mcpTools');

  assertStringArray(record.supportedStacks, 'supportedStacks');

  assertArrayItems(record.rules, 'rules', (rule, itemLabel) => {
    assertStringFields(rule, itemLabel, ['id', 'domain', 'engine', 'defaultAction', 'summary']);

    assertStringArray(rule.languages, `${itemLabel}.languages`);

    if (rule.lintRule !== null) {
      assertNonEmptyString(rule.lintRule, `${itemLabel}.lintRule`);
    }

    if (typeof rule.waivable !== 'boolean') {
      throw new Error(`${itemLabel}.waivable must be a boolean`);
    }
  });
}

function validateDocket(record: Record<string, unknown>) {
  validatePublicHeader(record, 'docket');

  if (record.version !== undefined) {
    assertSemverField(record.version, 'version');
  }

  if (record.artifacts !== undefined) {
    const artifacts = assertRecord(record.artifacts, 'artifacts');

    for (const [key, entry] of Object.entries(artifacts)) {
      validateArtifact(entry, `artifacts.${key}`);
    }
  }
}

export function validateManifest(raw: unknown) {
  const record = assertRecord(raw, 'manifest');

  if (record.schemaVersion !== 1) {
    throw new Error(`Unsupported schemaVersion: expected 1, got ${String(record.schemaVersion)}`);
  }

  scanForForbiddenTokens(record, 'manifest');

  switch (record.sourceId) {
    case 'inquest-mcp':
      validateInquestMcp(record);

      return record as unknown as InquestMcpManifest;
    case 'inquest-extension':
      validateInquestExtension(record);

      return record as unknown as InquestExtensionManifest;
    case 'remand':
      validateRemand(record);

      return record as unknown as RemandManifest;
    case 'docket':
      validateDocket(record);

      return record as unknown as DocketManifest;
    default:
      throw new Error(`Unknown sourceId: ${String(record.sourceId)}`);
  }
}

export function getManifestVersion(manifest: UpstreamManifest) {
  switch (manifest.sourceId) {
    case 'inquest-mcp':
      return manifest.artifacts.mcp.version;
    case 'inquest-extension':
      return manifest.version;
    case 'remand':
      return manifest.artifacts.cli.version;
    case 'docket': {
      if (manifest.version) {
        return manifest.version;
      }

      const atIdx = manifest.tag.lastIndexOf('@');
      const candidate = atIdx >= 0 ? manifest.tag.slice(atIdx + 1) : manifest.tag.replace(/^v/, '');

      parseSemver(candidate);

      return candidate;
    }
  }
}
