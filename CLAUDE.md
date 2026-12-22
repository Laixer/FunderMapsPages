# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Static marketing site for FunderMaps (Dutch foundation-risk / asset-management product). A multi-page Parcel build of plain HTML pages enhanced with AlpineJS, Tailwind v4, and SCSS.

## Commands

Package manager is **pnpm 11**. Node ≥ 22.13 (pnpm 11 needs `node:sqlite`, added in Node 22.13). Pinned via `packageManager` in `package.json`.

- `pnpm install` — install dependencies.
- `pnpm start` — dev server on `http://localhost:8000` with HMR. Only the HTML entries listed in `package.json` are served (`index.html`, `artikelen.html`, `media-library.html`, `nationaal-herstelregister.html`, `privacy-statement.html`, `terms-conditions.html`, plus the static `llms.txt` / `llms-full.txt` / `robots.txt` / `sitemap.xml`). **Adding a new top-level page requires adding it to the `start` script** — Parcel will not pick it up otherwise.
- `pnpm build` — production build of `index.html` (plus the static text/xml files) into `dist/`. Other HTML entries reachable via `<a href="...">` are followed automatically by Parcel's link traversal, so they end up in `dist/` too — but the entry list in `start` is the authoritative full set. CI (`.github/workflows/node.js.yml`, `.gitlab-ci.yml`) runs `pnpm build`.
- `pnpm lint` — runs `eslint` on `src/**/*.{js,mjs}` then `stylelint` on `src/**/*.{css,scss}`. Lint is not wired into Parcel anymore (the old `@parcel/validator-eslint` and `parcel-validator-stylelint` were dropped — they peered `eslint ≤ 8` / `stylelint ^6` and are unmaintained). Run lint explicitly.
- `pnpm clean:output` — remove `dist/`.

Note on native build scripts: `package.json` lists `pnpm.onlyBuiltDependencies` for `@parcel/watcher`, `@swc/core`, `lmdb`, `msgpackr-extract`. Parcel runs fine if their post-install build scripts are skipped (it uses precompiled binaries / JS fallbacks), but the entry is there so they can run when allowed.

There are no tests.

## Architecture

### Build pipeline
Parcel 2 drives everything. Three transformer/plugin layers matter:

1. **PostHTML** (`.posthtmlrc`) — runs on every HTML file:
   - `posthtml-include` resolves `<include src="...">` tags from `./src/` (used to share fragments across pages).
   - `posthtml-inline-svg` inlines SVGs from `./src/resources/svg/` referenced via `<include>`. SVGO runs but `cleanupIDs` is disabled so referenced gradient/clip IDs survive.
2. **SCSS → PostCSS → Tailwind v4** — `src/resources/styles/app.scss` is compiled by `@parcel/transformer-sass` first, then PostCSS (`.postcssrc.json`) runs `postcss-import` followed by `@tailwindcss/postcss`.
3. **Tailwind v4 CSS-first config** — there is no `tailwind.config.js`. The theme lives in a `@theme {}` block in `styles/_theme.scss` (custom palette, `Greycliff CF` sans, clamp-based `--text-{size}` ramp with paired `--text-*--line-height` / `--text-*--letter-spacing`, and a set of named `--shadow-*` tokens). Tailwind v4's automatic source detection picks up classes from HTML and JS — no `content` array, no `safelist`. **Dynamically composed class names (string-built `bg-{color}-{shade}` etc.) won't survive purge unless they appear as literal substrings somewhere Tailwind scans.** Use `@source inline("...")` in CSS to safelist if needed.

### SCSS / Tailwind interop notes
- `app.scss` uses `@import url("tailwindcss")` (the `url(...)` form forces Sass to pass it through to PostCSS rather than try to resolve as a Sass partial).
- `@apply` works inside SCSS partials. The legacy v3 helpers `theme(spacing.X)` and `@screen md` are removed in v4 — use literal values (`0.75rem`) and plain `@media (min-width: 48rem)` instead. The codebase has been migrated.
- Stylelint enforces sass-guidelines + a BEM class pattern; `theme`/`source`/`utility`/`variant`/`reference` are added to the `scss/at-rule-no-unknown` allow-list. Note: there are pre-existing `selector-no-qualifying-type` and BEM-pattern errors in `_menu.scss` / `_section.scss` that the old `parcel-validator-stylelint` (peer-pinned to Stylelint 6, effectively broken) never surfaced. They aren't blocking; clean up when touching those files.

### Frontend runtime
Single JS entry `src/resources/scripts/app.js` boots Alpine with the `ui`, `collapse`, and `focus` plugins, then registers the `Alpine.data` component `mobileMenu` from `scripts/components/`. New interactive widgets should follow the same pattern: a file under `scripts/components/` exporting a function, registered in `app.js` via `Alpine.data(...)`, then referenced in HTML with `x-data="..."`.

### Pages
Each top-level file in `src/` is a standalone HTML page. There is no router — navigation between pages is plain `<a href="page.html">`. Shared chunks (header, footer, partials) are pulled in via `<include src="...">` PostHTML tags rather than a templating engine, so identical markup is often duplicated when an include hasn't been factored out.

### ESLint
Flat config in `eslint.config.js`: `@eslint/js` recommended + `eslint-config-prettier`, browser globals, double-quote preference. `airbnb-base` was dropped because it has no ESLint 9+ release. Quote rule is set to `warn`, not `error`, matching prior behaviour.

### Deployment
- GitHub Actions (`.github/workflows/node.js.yml`): uses `pnpm/action-setup@v4`, runs `pnpm install --frozen-lockfile && pnpm build` on push/PR to `main`. No deploy step — used as a build check only.
- GitLab CI (`.gitlab-ci.yml`): activates pnpm via `corepack`, builds and publishes to GitLab Pages from the `develop` branch. Caches `node_modules` and `.pnpm-store`.
- Production: a merge to `main` is built with `pnpm build` (Node 22) and published as a static site once the checks of that commit are green.

## Conventions

- **Quotes**: ESLint warns on single-quote JS; Stylelint requires double-quote SCSS.
- **Class naming in SCSS**: BEM (`block__element_modifier_value`). Tailwind utility classes in HTML are unconstrained.
- **Language**: page copy is Dutch; code identifiers and comments are English.

## Home page (`index.html`)
Styles in `components/_house.scss` and `_home.scss`: the house style (blue to navy with contour lines, Greycliff headings, Figtree text, viewfinder,
golden corners); sections meet in a soft edge (`home-edge`), like ground layers. One building runs through the page: the story follows
it in five steps, and the hero's picture returns at "De richting". The labels there are placed in shares of the picture, for two crops:
wide, and `straat-smal` below 40rem. They carry a meaning: green = today per building, white = on the map today, dashed = the direction,
not available yet. Keep what works today and the direction apart. The picture is an illustration, not a real street; the map screens are
real, from the public map as a guest sees it. A picture in a card stands free of the card's edges, with round corners.
**Speed:** the page has a stylesheet of its own, `styles/home.scss`, which the build puts inside the page (other pages use `app.scss`, which
does not hold the home styles). The hero's picture is preloaded: keep the phone crop under 35 KB, and the preload and the `<source>` the
same. The fonts are asked for in the body, since a preload in the head holds up the first paint. The script starts after `load`, from a
`<template>`. The shapes of the first screen are data URLs in `components/_shapes.scss`.
`data-illustration` keeps made-up examples out of llms-full.txt.

## The pages behind the home page
`demo.html`, `gemeenten.html`, `woningcorporaties.html`, `funderingsrisico-aankoop-verkoop.html` and `api.html` have the home page's
house style, quieter: `styles/pages.scss` (inside each page, as on the home page) with `components/_house.scss` (shared with the home
page: surface, soft edge, links, the application's screen, the closing section) and `components/_page.scss` (`<main class="home page">`,
a row of `band`s, cards, steps, letters). Light only. A new page of this kind: its own `<style>` and script line, a `@source` line in
`pages.scss`, and its slug in the condition in `_partials/meta.html`.
**Pictures** (`images/app/`, `_partials/screen.html`): real screens of the products. `kaart-type*` and `telefoon-type*` are the public
map as a guest sees it, without street and place names. The risk map, the building panel and the report show a town, an address and
figures that are made up, and the page says so ("Voorbeeldgegevens"). Never a signed-in screen with real data. The three risk colours
D, C and B carry dark letters: white does not have enough contrast on them.

## Stand van het Land (`stand-van-het-land.html`)

National figures page. The numbers come from `src/data/stand-van-het-land.json`, which Parcel bundles into
`scripts/standVanHetLand.js`; the page never talks to the database. Refresh the file with the read-only
query and commit it (a push to `main` deploys):

    psql "$DATABASE_URL" -X -A -t -v ON_ERROR_STOP=1 -f scripts/stand-van-het-land.sql > src/data/stand-van-het-land.json

The herstelde-panden figure and the AFM block are hand-maintained in the HTML, with source and date.

## Model page and information standard
`hoe-het-model-werkt.html` (how the model works; since 2026-09-25 the copy HERE is the source, it references site images) and `informatiestandaard.html` / `informatiestandaard-1-0.html`
(the standard, latest + fixed per-version URL) are standalone pages with their own inline styles. Their source
lives outside this repo (the standard is generated); replace the files as a whole, don't hand-edit here. A new
version of the standard gets its own `informatiestandaard-<x>-<y>.html` and `informatiestandaard.html` is overwritten.

## llms-full.txt
Generated: `pnpm build && python3 scripts/build-llms-full.py` rebuilds `src/llms-full.txt` from the built pages
(page list inside the script). Run it after copy changes, then build again. CI regenerates it after the build and
fails when the committed file differs, so a copy change without a regenerated `llms-full.txt` does not merge.
