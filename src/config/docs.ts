import {
  UPSTREAM_INQUEST_EXTENSION,
  UPSTREAM_INQUEST_MCP,
  UPSTREAM_REMAND,
} from '../data/upstream';

export type StoreStatus = 'review-pending' | 'live' | 'unlisted';

export interface StoreInfo {
  status: StoreStatus;
  url: string | null;
  label: string;
}

function resolveStoreStatus(raw: string) {
  if (raw === 'live' || raw === 'review-pending' || raw === 'unlisted') {
    return raw;
  }

  throw new Error(`Unsupported store status "${raw}".`);
}

function resolveMcpPackageStatus(raw: string | undefined) {
  if (raw === 'published' || raw === 'unpublished') {
    return raw;
  }

  return 'unpublished';
}

export const DOCS_CONFIG = {
  siteUrl: 'https://docs.judexlabs.com',
  portalUrl: 'https://judexlabs.com',
  privacyUrl: 'https://judexlabs.com/privacy',
  privacyExtensionUrl: 'https://judexlabs.com/privacy/inquest',
  mcpRepoUrl: `https://github.com/${UPSTREAM_INQUEST_MCP.repo}`,
  remandRepoUrl: `https://github.com/${UPSTREAM_REMAND.repo}`,
  docsRepoUrl: 'https://github.com/judexlabs/docs',
  mcpInstallUrl: 'https://github.com/judexlabs/inquest-mcp/blob/release/INSTALL.md',
  mcpInstallFallbackUrl: UPSTREAM_INQUEST_MCP.install.fallbackInstallUrl,
  mcpPackageStatus: resolveMcpPackageStatus(UPSTREAM_INQUEST_MCP.artifacts.mcp.status),
  version: UPSTREAM_INQUEST_MCP.artifacts.mcp.version,
  liveChromeVersion: UPSTREAM_INQUEST_EXTENSION.stores.chrome.liveVersion,
  remandVersion: UPSTREAM_REMAND.artifacts.cli.version,
  remandLintPackageName: UPSTREAM_REMAND.artifacts.lint.name,
  supportEmail: 'support@judexlabs.com',
  stores: {
    chrome: {
      status: resolveStoreStatus(UPSTREAM_INQUEST_EXTENSION.stores.chrome.status),
      url: UPSTREAM_INQUEST_EXTENSION.stores.chrome.url,
      label: 'Chrome Web Store',
    },
  },
} as const satisfies {
  siteUrl: string;
  portalUrl: string;
  privacyUrl: string;
  privacyExtensionUrl: string;
  mcpRepoUrl: string;
  remandRepoUrl: string;
  docsRepoUrl: string;
  mcpInstallUrl: string;
  mcpInstallFallbackUrl: string;
  mcpPackageStatus: 'unpublished' | 'published';
  version: string;
  liveChromeVersion: string | null;
  remandVersion: string;
  remandLintPackageName: string;
  supportEmail: string;
  stores: Record<'chrome', StoreInfo>;
};
