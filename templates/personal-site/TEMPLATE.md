# Run Samuel's complete personal site

This archive contains the original runtime files and public assets, byte for byte, from commit 247c600bb163d3275cead23e6629cb25ccf78335. The package name and private flag are preserved; private prevents accidental npm publication and does not restrict this MIT source release.

Use Node.js 24 with npm and pnpm 11.26.0. The commands below invoke the pinned pnpm version without a global install or Corepack. From the personal-site directory:

```sh
npx --yes pnpm@11.26.0 install --frozen-lockfile
npx --yes pnpm@11.26.0 dev
```

Open http://localhost:3000. For production, run `npx --yes pnpm@11.26.0 build` then `npx --yes pnpm@11.26.0 start`, or build the original Dockerfile. No secrets or environment files are needed. Optional NEXT_PUBLIC_SITE_URL changes the metadata origin. The original layout uses Google-hosted fonts, so building requires network access to retrieve them.

All original Writing entries and public media are preserved. This snapshot does not manufacture missing original source documents. A link to an unavailable PDF remains as in the original site. Replace personal content and credited assets deliberately before publishing your own version; see NOTICE.md.

Component downloads are source packages, not isolated runnable apps. They include a transitive local dependency closure, referenced public assets (including dynamic directory prefixes), original dependencies and lockfile, original global styles, and integration documentation. If a root dynamic asset prefix cannot be narrowed, all public assets are included conservatively. The original layout and providers remain required integration context; retrieve them from the full-site archive or source browser. Merge them into the complete site or adapt the original providers, aliases, layout, DOM roots and CSS in your Next.js app. Download the full site for a directly runnable project.
