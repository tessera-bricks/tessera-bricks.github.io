import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tesseraTheme from '@tessera/docs-theme';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Les docs des deux produits ont leur propre site, à côté de celui-ci (adresses surchargeables pour le développement local).
const studioUrl = process.env.PUBLIC_TESSERA_STUDIO_URL ?? 'https://tessera-bricks.github.io/tessera-studio/';
const engineUrl = process.env.PUBLIC_TESSERA_ENGINE_URL ?? 'https://tessera-bricks.github.io/tessera-engine/';

// En dev, sert ../runtime sous /runtime/ (en production, scripts/build.sh l'assemble dans dist/).
const runtimeDir = fileURLToPath(new URL('../runtime', import.meta.url));
const mime = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.mpd': 'text/plain', '.ldr': 'text/plain', '.dat': 'text/plain', '.jpg': 'image/jpeg', '.png': 'image/png' };
const serveRuntime = {
  name: 'tessera-serve-runtime',
  configureServer(server) {
    server.middlewares.use('/runtime', (req, res, next) => {
      const file = normalize(join(runtimeDir, decodeURIComponent(req.url.split('?')[0])));
      if (!file.startsWith(runtimeDir) || !existsSync(file) || !statSync(file).isFile()) return next();
      res.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
      createReadStream(file).pipe(res);
    });
  },
};

export default defineConfig({
  base: '/docs',
  vite: { plugins: [serveRuntime] },
  integrations: [starlight({
    title: 'Tessera',
    logo: { src: './src/assets/logo.png' },
    favicon: '/favicon.png',
    customCss: ['./src/styles/tessera.css'],
    plugins: [tesseraTheme({ product: 'tessera' })],
    defaultLocale: 'root',
    locales: { root: { label: 'Français', lang: 'fr' }, en: { label: 'English', lang: 'en' } },
    sidebar: [
      { label: 'Découvrir', translations: { en: 'Discover' }, items: ['demarrer/experience', 'demarrer/composition', 'demarrer/format-ldraw'] },
      // the documentation of each product has its own site
      { label: 'Documentation du Studio', translations: { en: 'Studio documentation' }, link: studioUrl },
      { label: 'Documentation du viewer', translations: { en: 'Viewer documentation' }, link: engineUrl },
    ],
  })],
});
