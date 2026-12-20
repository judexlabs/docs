# Judex Labs Docs

Official public documentation for Judex Labs products, hosted at [docs.judexlabs.com](https://docs.judexlabs.com).

Built with [Astro](https://astro.build), [Starlight](https://starlight.astro.build), and deployed as static assets on Cloudflare Workers.

## Local Development

Prerequisites: Node.js `>=22.18.0` and `pnpm`.

```bash
pnpm install
pnpm dev
```

Available commands:

| Command        | Description                                            |
| -------------- | ------------------------------------------------------ |
| `pnpm dev`     | Start local Astro dev server                           |
| `pnpm build`   | Build static site, Pagefind index, sitemap, & llms.txt |
| `pnpm preview` | Preview the built `dist/` bundle with Wrangler         |
| `pnpm check`   | Run `astro check` and `vp check --deny-warnings`       |
| `pnpm format`  | Format source and config files with `vp fmt`           |
| `pnpm test`    | Run Vitest contract tests against repository & `dist/` |

## Machine-Readable Endpoints

- [`/llms.txt`](https://docs.judexlabs.com/llms.txt) — concise documentation index for coding agents
- [`/llms-full.txt`](https://docs.judexlabs.com/llms-full.txt) — full documentation corpus
- [`/sitemap-index.xml`](https://docs.judexlabs.com/sitemap-index.xml) — XML sitemap

## Licensing & Trademarks

- **Documentation prose & content:** [Creative Commons Attribution 4.0 International (CC BY 4.0)](./LICENSE).
- **Code snippets, configuration examples, & site tooling:** [MIT License](./LICENSE-MIT).
- **Trademarks & brand assets:** **All Rights Reserved.** "Judex", "Judex Labs", logos, icons, and visual brand assets in `public/` and `src/assets/` are trademarks and proprietary brand assets of Judex Labs. They are **not** licensed under CC BY 4.0 or MIT, and may not be used without prior written permission except as required for reasonable, nominative attribution.

## Contact

- Portal: [judexlabs.com](https://judexlabs.com)
- Support: [support@judexlabs.com](mailto:support@judexlabs.com)
- MCP & Plugins Repository: [github.com/judexlabs/browser-extension-mcp](https://github.com/judexlabs/browser-extension-mcp)
