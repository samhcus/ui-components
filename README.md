# Samuel’s UI Components

Open-source React components, motion primitives, assets, and complete examples.

Browse the live library at [ui.samhc.us](https://ui.samhc.us). Every catalog item has an interactive preview, source, dependencies, and a downloadable registry entry.

## Complete personal-site template

[Preview, browse source and download the whole site](https://ui.samhc.us/templates/personal-site).
The frozen project lives in [`templates/personal-site`](./templates/personal-site),
with the original source, routes, writing and public media. Its manifest records
SHA-256 hashes and the exact personal-site Git commit. The component inventory
includes every original TSX component and downloads its local support files.
The full ZIP is a runnable project; component ZIPs are source packages for use
in the original Next.js/provider/style context.

`pnpm template:build` regenerates the deterministic ZIP and manifest from this
frozen snapshot. Refreshing it is an explicit operation, never an implicit pull
from a mutable working tree. `pnpm template:verify` checks source/archive integrity.
The isolated site preview uses the `site-preview` Docker target; its only adapter
changes framing/CORS headers inside the disposable build. The full-site iframe
retains its own origin for storage, canvas and routing; its preview host must
remain different from the library host. The original toolbar example remains
opaque and unchanged. Snapshot source and
archives retain the original headers. See `templates/personal-site/TEMPLATE.md`.

## Install a component

The registry works with the shadcn CLI:

```bash
pnpm dlx shadcn@latest add https://ui.samhc.us/r/pill-toggle.json
```

Replace `pill-toggle` with any item from [`registry.json`](./registry.json). The generated files are in [`public/r`](./public/r), so the registry can also be self-hosted.

## Run the library locally

```bash
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The site uses the same root routes as the public domain:

- `/` — components and live previews
- `/assets` — reusable marks, wordmarks, gradients, and sound feedback
- `/notes` — implementation notes
- `/r/<name>.json` — shadcn registry items

## Build and verify

```bash
pnpm typecheck
pnpm lint
pnpm build
```

`pnpm build` regenerates the registry JSON and the downloadable example archives before the Next.js build. The toolbar example is loaded from the production toolbar source in an opaque sandboxed iframe so its effects stay inside the example.

## Project layout

- `app/` — library pages and isolated examples
- `components/components/` — catalog gallery, previews, and source drawer
- `components/library/` — library shell, navigation, asset previews, and example window
- `registry/samuel/` — installable component source
- `public/r/` — generated registry items and example archives
- `scripts/` — registry and archive generation
- `tests/` — browser acceptance checks

## Contributing

Keep previews interactive, keep descriptions concrete, and preserve reduced-motion and keyboard behavior. When a component needs support files or assets, add them to the registry item and verify the generated download before opening a pull request.

## License

MIT. See [`LICENSE`](./LICENSE).
