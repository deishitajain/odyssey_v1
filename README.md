# Odyssey static edition

This project builds the existing Odyssey encyclopedia into static pages. It uses Node.js 20 or newer with no package installation.

## Edit the catalog

- `data/roles.json` holds each role's profile, sector examples, workday and any custom progression or reviewer links.
- `data/sectors.json` holds each sector, featured branches and contextual department information.
- `data/departments.json` and `data/fields.json` hold department and field profiles.
- `data/worlds.json` holds workplace scenarios and their role handoffs. New profiles and references for this release are in `data/world-roles.json` and `data/world-sources.json`.
- `data/reference.json` holds shared sources, organisation branches, named career paths and search aliases.

Use the existing URL IDs when editing entries. The build checks references between records and checks that every internal link has a generated destination.

## Build and preview

Run `node build.mjs` from this folder. The build recreates `dist/`. The included `dist/` is ready for a static preview. To serve it locally, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000/`. For example, the banking Treasury Analyst page is at `/roles/treasury-analyst/banking/`.

## Publish

On Vercel, use this project folder as the Root Directory. The included configuration builds into `dist/`. On GitHub Pages, publish the **contents** of `dist/` as the site's publish directory, including `.nojekyll`.

Set `SITE_URL` to the exact public base URL when building for the live site, including the repository folder for a GitHub Pages project site. This adds absolute canonical and social metadata and a sitemap. For example:

```sh
SITE_URL=https://example.com/odyssey/ node build.mjs
```

On Vercel, set `SITE_URL` in the project's environment for the production deployment. Role pages have individual share titles and descriptions, with a shared Odyssey preview image. Sector-specific role pages retain their direct URLs and use the main role as their canonical URL. Older `#/` links forward to the corresponding new paths when visitors open them on the static site.
