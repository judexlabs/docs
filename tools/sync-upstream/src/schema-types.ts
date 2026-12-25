export type SourceId = 'inquest-mcp' | 'inquest-extension' | 'remand' | 'docket';

interface StandardRef {
  source: string;
  title: string;
  url: string;
  code?: string;
}

interface McpToolEntry {
  name: string;
  description: string;
  inputKeys?: string[];
}

interface ArtifactEntry {
  name: string;
  registry: string;
  version: string;
  status?: string;
}

export interface InquestMcpManifest {
  schemaVersion: 1;
  sourceId: 'inquest-mcp';
  productId: string;
  repo: 'judexlabs/inquest-mcp';
  tag: string;
  releaseUrl: string;
  changelogUrl: string;
  artifacts: {
    mcp: ArtifactEntry;
    protocol: ArtifactEntry;
  };
  install: {
    universalInstallUrl: string;
    fallbackInstallUrl: string;
    pluginPath: string;
  };
  mcpTools: McpToolEntry[];
  protocol: {
    bridgeProtocolVersion: number;
    defaultBridgePort: number;
    capabilities: string[];
    errorCodes: string[];
    runtimeExports: string[];
    typeExports: string[];
    wsCloseCodes: {
      authFailed: number;
      pairingLocked: number;
    };
  };
  ruleGroups: string[];
  rules: Array<{
    id: string;
    group: string;
    category: string;
    defaultSeverity: string;
    scope: string;
    standards: StandardRef[];
  }>;
  seoGeoChecks: Array<{
    id: string;
    dimension: string;
    requiresNetwork: boolean;
    targets: string[];
    standards: StandardRef[];
  }>;
}

export interface InquestExtensionManifest {
  schemaVersion: 1;
  sourceId: 'inquest-extension';
  productId: string;
  version: string;
  releasedAt: string;
  chromeDataUseCertifications: string[];
  dataDisclosures: Array<{
    dataProcessed: string;
    destination: string;
    featureMode: string;
    transmittedOffDevice: string;
  }>;
  permissions: Array<{
    permission: string;
    type: string;
    justification: string;
  }>;
  themePresets: string[];
  stores: {
    chrome: {
      extensionId: string;
      status: string;
      liveVersion: string | null;
      url: string | null;
    };
  };
}

export interface RemandManifest {
  schemaVersion: 1;
  sourceId: 'remand';
  productId: string;
  repo: 'judexlabs/remand';
  tag: string;
  releaseUrl: string;
  changelogUrl: string;
  artifacts: {
    cli: ArtifactEntry & {
      binary: string;
      installScriptUrl: string;
    };
    lint: ArtifactEntry;
  };
  cliSubcommands: string[];
  mcpTools: McpToolEntry[];
  supportedStacks: string[];
  rules: Array<{
    id: string;
    domain: string;
    engine: string;
    defaultAction: string;
    languages: string[];
    lintRule: string | null;
    summary: string;
    waivable: boolean;
  }>;
}

export interface DocketManifest {
  schemaVersion: 1;
  sourceId: 'docket';
  productId: string;
  repo: 'judexlabs/docket';
  tag: string;
  releaseUrl: string;
  changelogUrl: string;
  version?: string;
  artifacts?: Record<string, ArtifactEntry>;
}

export interface SyncState {
  schemaVersion: 1;
  sources: Record<
    string,
    {
      syncedMajorMinor: string;
      lastReviewedVersion: string;
      lastReviewedAt: string;
    }
  >;
}
