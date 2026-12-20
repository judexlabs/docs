export type StoreStatus = 'review-pending' | 'live' | 'unlisted';

export interface StoreInfo {
  status: StoreStatus;
  url: string | null;
  label: string;
}

export const DOCS_CONFIG = {
  siteUrl: 'https://docs.judexlabs.com',
  portalUrl: 'https://judexlabs.com',
  privacyUrl: 'https://judexlabs.com/privacy',
  privacyExtensionUrl: 'https://judexlabs.com/privacy/browser-extension',
  mcpRepoUrl: 'https://github.com/judexlabs/browser-extension-mcp',
  docsRepoUrl: 'https://github.com/judexlabs/docs',
  mcpInstallUrl: 'https://github.com/judexlabs/browser-extension-mcp/blob/main/INSTALL.md',
  mcpInstallFallbackUrl:
    'https://github.com/judexlabs/browser-extension-mcp/blob/main/INSTALL.md#4-pre-release--local-checkout-fallback-contributors',
  mcpPackageStatus: 'unpublished',
  version: '0.1.0',
  supportEmail: 'support@judexlabs.com',
  stores: {
    chrome: {
      status: 'review-pending',
      url: null,
      label: 'Chrome Web Store (review pending)',
    },
    edge: {
      status: 'review-pending',
      url: null,
      label: 'Microsoft Edge Add-ons (review pending)',
    },
    firefox: {
      status: 'review-pending',
      url: null,
      label: 'Firefox Add-ons (review pending)',
    },
  },
} as const satisfies {
  siteUrl: string;
  portalUrl: string;
  privacyUrl: string;
  privacyExtensionUrl: string;
  mcpRepoUrl: string;
  docsRepoUrl: string;
  mcpInstallUrl: string;
  mcpInstallFallbackUrl: string;
  mcpPackageStatus: 'unpublished' | 'published';
  version: string;
  supportEmail: string;
  stores: Record<'chrome' | 'edge' | 'firefox', StoreInfo>;
};
