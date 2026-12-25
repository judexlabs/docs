> [!IMPORTANT]
> **Migrated to [`judexlabs/website`](https://github.com/judexlabs/website)**
>
> Judex Labs documentation now lives at **[judexlabs.com/docs](https://judexlabs.com/docs)** (Simplified Chinese: **[judexlabs.com/zh-cn/docs](https://judexlabs.com/zh-cn/docs)**) and is maintained in **[github.com/judexlabs/website](https://github.com/judexlabs/website)**.
>
> This repository is being archived read-only after migration.

# Judex Labs Docs

Official public documentation for Judex Labs products, hosted at [docs.judexlabs.com](https://docs.judexlabs.com).

Built with Astro 7, Tailwind CSS v4, `@hamur/ui-web`, Expressive Code, and pruned Pagefind with bilingual English (`/`) and Simplified Chinese (`/zh-cn`) documentation routes, deployed as static assets on Cloudflare Workers.

## Local Development

Prerequisites: Node.js `>=22.18.0` and `pnpm`.

```bash
pnpm install
pnpm dev
```

Available commands:

| Command        | Description                                                                        |
| -------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`     | Start local Astro dev server                                                       |
| `pnpm build`   | Run `astro build && node scripts/build-pagefind.mjs` (HTML, sitemap, llms, search) |
| `pnpm preview` | Preview the built `dist/` bundle with Wrangler                                     |
| `pnpm check`   | Run `astro check` and `vp check --deny-warnings`                                   |
| `pnpm format`  | Format source and config files with `vp fmt`                                       |
| `pnpm test`    | Run Vitest contract tests against repository & `dist/`                             |

## Architecture

- **Framework & styling:** Astro 7 static output (`trailingSlash: 'never'`) with Tailwind CSS v4 and self-hosted fonts (`@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`).
- **UI primitives & code blocks:** `@hamur/ui-web` accessible dialogs, menus, drawers, and tabs paired with Expressive Code syntax highlighting (Obsidian Dark & Paper Light).
- **Search:** Pruned Pagefind index (`scripts/build-pagefind.mjs`) serving both `en` and `zh-cn` indexes without shipping unused Pagefind UI bundles.
- **Localization:** Full bilingual EN (`/`) and Simplified Chinese (`/zh-cn`) docs with `hreflang` alternates (`en`, `zh-Hans`, `x-default`).

## Machine-Readable Endpoints

- [`/llms.txt`](https://docs.judexlabs.com/llms.txt) — concise documentation index for coding agents
- [`/llms-full.txt`](https://docs.judexlabs.com/llms-full.txt) — full documentation corpus
- [`/sitemap-index.xml`](https://docs.judexlabs.com/sitemap-index.xml) — XML sitemap covering all EN and ZH-CN canonical URLs

## Licensing & Trademarks

- **Documentation prose & content:** [Creative Commons Attribution 4.0 International (CC BY 4.0)](./LICENSE).
- **Code snippets, configuration examples, & site tooling:** [MIT License](./LICENSE-MIT).
- **Trademarks & brand assets:** **All Rights Reserved.** "Judex", "Judex Labs", logos, icons, and visual brand assets in `public/` and `src/assets/` are trademarks and proprietary brand assets of Judex Labs. They are **not** licensed under CC BY 4.0 or MIT, and may not be used without prior written permission except as required for reasonable, nominative attribution.

## Contact

- Portal: [judexlabs.com](https://judexlabs.com)
- Support: [support@judexlabs.com](mailto:support@judexlabs.com)
- MCP & Plugins Repository: [github.com/judexlabs/inquest-mcp](https://github.com/judexlabs/inquest-mcp)
