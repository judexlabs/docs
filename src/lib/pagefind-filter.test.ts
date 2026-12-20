import { describe, expect, it } from 'vite-plus/test';
import { isUnusedPagefindUiAsset } from './pagefind-filter';

describe('isUnusedPagefindUiAsset', () => {
  it('excludes unused prebuilt Pagefind UI bundles and highlight helper', () => {
    for (const file of [
      'pagefind-ui.js',
      'pagefind-ui.css',
      'pagefind-modular-ui.js',
      'pagefind-modular-ui.css',
      'pagefind-component-ui.js',
      'pagefind-component-ui.css',
      'pagefind-highlight.js',
      '/pagefind-ui.js',
    ]) {
      expect(isUnusedPagefindUiAsset(file), file).toBe(true);
    }
  });

  it('keeps core Pagefind runtime, worker, wasm, entry metadata, and shard files', () => {
    for (const file of [
      'pagefind.js',
      'pagefind-worker.js',
      'pagefind-entry.json',
      'wasm.en.pagefind',
      'wasm.zh-cn.pagefind',
      'pagefind.en_1234.pf_meta',
      'fragment/en_abcd.pf_fragment',
      'index/zh-cn_abcd.pf_index',
    ]) {
      expect(isUnusedPagefindUiAsset(file), file).toBe(false);
    }
  });
});
