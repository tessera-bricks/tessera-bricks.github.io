import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tesseraTheme from '@tessera/docs-theme';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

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
      { label: 'Démarrer', translations: { en: 'Getting started' }, items: ['demarrer/experience', 'demarrer/composition', 'demarrer/presentation', 'demarrer/format-ldraw', 'demarrer/pieces-officielles', 'demarrer/installation', 'demarrer/ldraw', 'demarrer/premier-modele'] },
      { label: 'Pièces · dessiner', translations: { en: 'Parts · drawing' }, collapsed: true, items: ['logiciel/piece/dessin', 'logiciel/piece/guides', 'logiciel/piece/verifications'] },
      { label: 'Modèles · construire', translations: { en: 'Models · building' }, collapsed: true, items: ['logiciel/modele/pieces', 'logiciel/modele/couleurs', 'logiciel/modele/etapes', 'logiciel/modele/controle'] },
      { label: 'Viewer · animer', translations: { en: 'Viewer · animating' }, collapsed: true, items: ['logiciel/viewer/navigation', 'logiciel/viewer/decors', 'logiciel/viewer/cameras', 'logiciel/viewer/animation'] },
      { label: 'Notice', translations: { en: 'Instructions' }, collapsed: true, items: ['logiciel/notice/pages', 'logiciel/notice/garde', 'logiciel/notice/pieces', 'logiciel/notice/export'] },
      { label: 'API JavaScript', translations: { en: 'JavaScript API' }, collapsed: true, items: ['api/integration', 'api/attributs', 'api/evenements', 'api/methodes', 'api/iframe', 'api/classe-viewer'] },
      { label: 'Référence', translations: { en: 'Reference' }, collapsed: true, items: ['reference/raccourcis', 'reference/fichiers', 'reference/studio-web', 'reference/ligne-de-commande', 'reference/mcp', 'reference/licences'] },
      // Pages in English, generated from the repositories by tools/import-dev-docs.py (see the Makefile: `make import-docs`).
      { label: 'Développeur', translations: { en: 'Developer' }, collapsed: true, items: [
        'developer',
        { label: 'Core', collapsed: true, autogenerate: { directory: 'developer/core' } },
        { label: 'Engine', collapsed: true, autogenerate: { directory: 'developer/engine' } },
        { label: 'Studio', collapsed: true, autogenerate: { directory: 'developer/studio' } },
      ] },
    ],
  })],
});
