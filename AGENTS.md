# AGENTS.md — Judex Labs Docs

## Visibility & Dual Licensing

`judexlabs/docs` is a **PUBLIC** repository published at `https://docs.judexlabs.com`. Every file, comment, test fixture, and commit message is publicly visible.

- **Documentation prose & guides:** Creative Commons Attribution 4.0 International (`CC BY 4.0`, see `LICENSE`).
- **Code snippets, examples, & site tooling:** MIT License (`MIT`, see `LICENSE-MIT`).
- **Trademarks & brand assets:** **All Rights Reserved.** "Judex", "Judex Labs", logos, icons, and brand marks (`public/favicon.svg`, `public/icon-512.png`, `public/og-image.png`, `src/assets/judex-mark-*.svg`) are excluded from CC BY 4.0 and MIT and require written permission for reuse beyond nominative attribution.

## Architecture

- **Site engine:** Astro 7 static output (`output: 'static'`, `trailingSlash: 'never'`) with Tailwind CSS v4, `@hamur/ui-web`, and Expressive Code.
- **Localization:** Bilingual English (`/`) and Simplified Chinese (`/zh-cn`) content under `src/content/docs/en/` and `src/content/docs/zh-cn/`, with `hreflang` alternates (`en`, `zh-Hans`, `x-default`).
- **Search:** Pruned Pagefind build (`scripts/build-pagefind.mjs`) indexing both `en` and `zh-cn` without shipping unused `pagefind-ui.*`, `pagefind-modular-ui.*`, `pagefind-component-ui.*`, or `pagefind-highlight.js` assets.
- **Interactive controls:** Use `@hamur/ui-web` primitives (dialogs, menus, drawers, tabs) instead of OS-native `<select>` controls.
- **Machine-readable outputs:** Static `/llms.txt` and `/llms-full.txt` routes emitted alongside `sitemap-index.xml` and `sitemap-0.xml`.

## Public Hygiene & Security Boundaries

- **Strictly self-contained:** never add relative `file:../` dependencies, sibling imports, or references to private repositories.
- **Public documentation only:** document published user-facing behavior, public wire contracts, rule metadata, and supported workflows. Do not include proprietary engine internals, internal design specs, private roadmaps, or unpublished credentials.
- **No secrets or local paths:** never commit tokens, `.env` files (other than `.env.example`), API keys, pairing configs, or local absolute filesystem paths.
- **No tracking or external CDNs:** keep fonts self-hosted (`@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`), omit tracking cookies and third-party analytics, and preserve `prefers-reduced-motion` accessibility.
- **Valid links only:** never ship placeholder links (`href="#"` or `javascript:void(0)`).

## Development & Verification

Prerequisites: Node.js `>=22.18.0` and `pnpm`.

```bash
pnpm install
pnpm build
pnpm check
pnpm lint
pnpm format
pnpm test
```

- `pnpm build` runs `astro build && node scripts/build-pagefind.mjs` to emit static HTML, sitemaps, `llms.txt`/`llms-full.txt`, and the pruned bilingual Pagefind index.
- `pnpm lint` runs `vp check --deny-warnings` using `@judexlabs/remand-lint` and `vite-plus` rules; `pnpm format` runs `vp fmt`.
- `.vite-hooks/pre-commit` runs `vp staged` (`vp check --fix` on staged `*.{ts,tsx,js,jsx,mjs,json}` files); enable hooks locally with `pnpm exec vp hooks enable`.
- Always run `pnpm build` before `pnpm test`, because `src/test/docs-contracts.test.ts` and `src/test/mcp-contracts.test.ts` validate built artifacts under `dist/`.
- Keep `trailingSlash: 'never'` in `astro.config.mjs` aligned with `"html_handling": "drop-trailing-slash"` and `"not_found_handling": "404-page"` in `wrangler.jsonc`.
- Verify `git status` and `git diff` before committing to ensure no unintended files, secrets, or local paths are staged.
