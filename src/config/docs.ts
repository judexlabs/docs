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
  privacyExtensionUrl: 'https://judexlabs.com/privacy/inquest',
  mcpRepoUrl: 'https://github.com/judexlabs/inquest-mcp',
  remandRepoUrl: 'https://github.com/judexlabs/remand',
  docsRepoUrl: 'https://github.com/judexlabs/docs',
  mcpInstallUrl: 'https://github.com/judexlabs/inquest-mcp/blob/release/INSTALL.md',
  mcpInstallFallbackUrl:
    'https://github.com/judexlabs/inquest-mcp/blob/release/INSTALL.md#4-pre-release--local-checkout-fallback-contributors',
  mcpPackageStatus: 'published',
  version: '0.1.0',
  remandVersion: '0.1.0',
  remandLintPackageName: '@judexlabs/remand-lint',
  supportEmail: 'support@judexlabs.com',
  stores: {
    chrome: {
      status: 'live',
      url: 'https://chromewebstore.google.com/detail/inquest/copoohfadmcdadhdghbckfnhaocpniid',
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
  remandVersion: string;
  remandLintPackageName: string;
  supportEmail: string;
  stores: Record<'chrome', StoreInfo>;
};
