import type { SyncState, UpstreamManifest } from '../../../tools/sync-upstream/src/schema.ts';
import rawInquestExtension from './inquest-extension.json' with { type: 'json' };
import rawInquestMcp from './inquest-mcp.json' with { type: 'json' };
import rawRemand from './remand.json' with { type: 'json' };
import rawSyncState from './sync-state.json' with { type: 'json' };

export const UPSTREAM_INQUEST_MCP = rawInquestMcp as Extract<
  UpstreamManifest,
  { sourceId: 'inquest-mcp' }
>;

export const UPSTREAM_INQUEST_EXTENSION = rawInquestExtension as Extract<
  UpstreamManifest,
  { sourceId: 'inquest-extension' }
>;

export const UPSTREAM_REMAND = rawRemand as Extract<UpstreamManifest, { sourceId: 'remand' }>;

export const UPSTREAM_SYNC_STATE = rawSyncState as SyncState;
