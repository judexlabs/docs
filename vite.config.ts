import landminesAll from '@interfere/landmines/configs/all.json' with { type: 'json' };
import { defineConfig, type UserConfig } from 'vite-plus';

const ignorePatterns = ['dist/**', '.astro/**', '.wrangler/**', '**/*.astro', '**/*.mdx'];

export default defineConfig({
  fmt: {
    singleQuote: true,
    semi: true,
    sortPackageJson: true,
    ignorePatterns: [...ignorePatterns, 'src/data/upstream/*.json'],
  },
  lint: {
    extends: [landminesAll as NonNullable<UserConfig['lint']>],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    rules: {
      'landmines/package-scripts': [
        'warn',
        { names: ['prepack', 'check'], allow: { 'package.json': 1 } },
      ],
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    overrides: [
      {
        files: [
          'src/test/docs-contracts.test.ts',
          'src/test/mcp-contracts.test.ts',
          'src/test/remand-contracts.test.ts',
          'src/test/upstream-parity.test.ts',
        ],
        rules: {
          'landmines/test-dir-only-cross-functional': 'off',
        },
      },
      {
        files: ['scripts/build-pagefind.mjs', 'src/scripts/*.ts'],
        rules: {
          'landmines/no-scripts-directory': 'off',
        },
      },
    ],
    ignorePatterns,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tools/sync-upstream/**/*.test.ts'],
  },
});
