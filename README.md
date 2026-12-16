# ejpo.io

Landing page: a little handheld SDR receiver with an avatar on its screen.
Built with [Svelte 5](https://svelte.dev) + [Vite](https://vite.dev), deployed to GitHub Pages by
`.github/workflows/deploy.yml`.

```sh
npm install
npm run dev      # local dev server
npm run build    # static output in dist/
```

- `src/lib/Avatar.svelte`: the SVG avatar (tweak hair, glasses and so on here)
- `src/lib/stations.js`: tunable frequencies and what the avatar does on each one
- `public/`: copied as-is (CNAME, favicons)

Pages must be set to deploy from **GitHub Actions** (Settings → Pages → Source).
