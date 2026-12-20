import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLlmsTxt from 'starlight-llms-txt';

const SITE_URL = 'https://docs.judexlabs.com';

const SITE_DESCRIPTION =
  'Official public documentation for Judex Labs products, including the Judex browser extension, audit rules, MCP server, and agent plugins.';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'never',
  integrations: [
    starlight({
      title: 'Judex Labs Docs',
      description: SITE_DESCRIPTION,
      favicon: '/favicon.svg',
      logo: {
        light: './src/assets/judex-mark-light.svg',
        dark: './src/assets/judex-mark-dark.svg',
        alt: 'Judex Labs',
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/judexlabs/browser-extension-mcp',
        },
        {
          icon: 'external',
          label: 'Judex Labs',
          href: 'https://judexlabs.com',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/judexlabs/docs/edit/main/',
      },
      head: [
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: `${SITE_URL}/og-image.png`,
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:width',
            content: '1200',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:height',
            content: '630',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:card',
            content: 'summary_large_image',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image',
            content: `${SITE_URL}/og-image.png`,
          },
        },
      ],
      customCss: [
        '@fontsource-variable/inter',
        '@fontsource-variable/jetbrains-mono',
        './src/styles/custom.css',
      ],
      components: {
        Footer: './src/components/Footer.astro',
      },
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Overview', slug: 'browser-extension' },
            { label: 'Installation', slug: 'browser-extension/installation' },
            { label: 'Quick Start', slug: 'browser-extension/quick-start' },
          ],
        },
        {
          label: 'Core Workflows',
          items: [
            { label: 'Inquest', slug: 'browser-extension/workflows/inquest' },
            { label: 'Element Probe', slug: 'browser-extension/workflows/element-probe' },
            { label: 'Theme Sandbox', slug: 'browser-extension/workflows/theme-sandbox' },
            { label: 'AI Critique', slug: 'browser-extension/workflows/ai-critique' },
          ],
        },
        {
          label: 'Rule Reference',
          items: [
            { label: 'Overview', slug: 'browser-extension/rules' },
            { label: 'Hard Defects', slug: 'browser-extension/rules/hard-defects' },
            { label: 'Visual Order', slug: 'browser-extension/rules/visual-order' },
            { label: 'Interaction Craft', slug: 'browser-extension/rules/interaction-craft' },
          ],
        },
        {
          label: 'MCP & Agent Plugins',
          items: [
            { label: 'Overview', slug: 'browser-extension/mcp' },
            { label: 'Installation', slug: 'browser-extension/mcp/installation' },
            { label: 'Bridge Pairing', slug: 'browser-extension/mcp/pairing' },
            { label: 'Tools Reference', slug: 'browser-extension/mcp/tools' },
            { label: 'Workflows', slug: 'browser-extension/mcp/workflows' },
            { label: 'Troubleshooting', slug: 'browser-extension/mcp/troubleshooting' },
          ],
        },
        {
          label: 'Security & Permissions',
          items: [
            { label: 'Security & Permissions', slug: 'browser-extension/security-and-permissions' },
          ],
        },
      ],
      plugins: [
        starlightLlmsTxt({
          projectName: 'Judex Labs Docs',
          description: SITE_DESCRIPTION,
          exclude: ['404'],
          customSets: [
            {
              label: 'Browser Extension',
              description:
                'Getting started guides, core workflows, audit rules, MCP integration, and security reference for the Judex browser extension.',
              paths: ['browser-extension/**'],
            },
          ],
          optionalLinks: [
            {
              label: 'Judex Labs Portal',
              url: 'https://judexlabs.com',
              description: 'Product overview, privacy policies, and legal notices.',
            },
            {
              label: 'Extension Privacy Policy',
              url: 'https://judexlabs.com/privacy/browser-extension',
              description: 'Privacy details for the Judex browser extension.',
            },
            {
              label: 'MCP & Agent Plugins Repository',
              url: 'https://github.com/judexlabs/browser-extension-mcp',
              description:
                'Open-source protocol contracts, local stdio MCP server, and multi-harness plugin.',
            },
          ],
        }),
      ],
    }),
  ],
});
