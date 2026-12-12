# samhc.us

Samuel's personal site: writing, design work, the reading panel, Pixel Pals,
the sandbox, the whiteboard panel, and the production toolbar.

The other public projects are separate repositories and deployments:

- [UI Components](https://ui.samhc.us) — source: `samhcus/ui-components`
- [Pixelpaper](https://pixelpaper.samhc.us) — source: `samhcus/pixelpaper`

The personal site may link to those projects, but it does not contain their
catalogs, registry output, or example applications. Legacy `/ui`, `/components`,
and library example URLs redirect to the standalone UI Components site.

## Run locally

```sh
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Check the personal site

```sh
pnpm exec tsc --noEmit
node --test tests/playground-config.test.mjs
node --check scripts/verify-site-release.mjs
node scripts/verify-site-release.mjs motion desktop http://localhost:3000
```

The UI Components browser suite and registry build run from
`/home/s4676/Projects/ui-components`. Pixelpaper's build and download checks
run from `/home/s4676/Projects/pixelpaper`.
