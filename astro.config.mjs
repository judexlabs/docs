import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import expressiveCode from 'astro-expressive-code';
import { defineConfig } from 'astro/config';

const SITE_URL = 'https://docs.judexlabs.com';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'never',
  integrations: [
    expressiveCode({
      themes: ['github-dark-default', 'github-light-default'],
      useDarkModeMediaQuery: true,
      themeCssSelector: (theme) => `[data-theme='${theme.type}']`,
      styleOverrides: {
        borderRadius: '0.5rem',
        borderColor: 'var(--color-hairline)',
        codeBackground: 'var(--color-surface)',
        codeFontFamily:
          "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
        uiFontFamily:
          "'Inter Variable', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif",
        frames: {
          editorBackground: 'var(--color-surface)',
          editorTabBarBackground: 'var(--color-surface-elevated)',
          editorActiveTabBackground: 'var(--color-surface)',
          editorActiveTabIndicatorTopColor: 'var(--color-accent)',
          terminalBackground: 'var(--color-surface)',
          terminalTitlebarBackground: 'var(--color-surface-elevated)',
          shadowColor: 'transparent',
        },
      },
    }),
    mdx(),
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en',
          'zh-cn': 'zh-Hans',
        },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
