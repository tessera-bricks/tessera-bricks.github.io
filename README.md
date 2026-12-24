# tessera-bricks.github.io

Le site de Tessera, publié par GitHub Actions (`.github/workflows/pages.yml`) à chaque push sur `main`.

| Dossier | Contenu | Adresse publiée |
|---|---|---|
| `site/` | la vitrine : pages HTML, CSS, JS, images | `/` |
| `runtime/` | ce que la vitrine et la doc utilisent : viewer web (`viewer/`), modèle et pièces LDraw (`model/`) | `/runtime/` |
| `docs/` | la documentation (Astro Starlight), construite par `npm run build` | `/docs/` |
| `scripts/` | `build.sh` assemble le tout dans `dist/` ; `update-runtime.sh` recompile le viewer | |
| `dist/` | le site complet, généré, ignoré par git | |

- `make` liste les commandes : `install`, `build`, `build-fast`, `serve`, `docs-dev`, `update-runtime`, `clean`.
- Construire et assembler : `scripts/build.sh` (`--no-docs` pour reprendre la dernière doc construite).
- Mettre à jour le viewer depuis le moteur : `scripts/update-runtime.sh` (compile, copie, pose les mentions de droits), puis commiter `runtime/viewer`.
- Voir le résultat : `_design/serve-site.sh`, ou n'importe quel serveur statique sur `dist/`.
