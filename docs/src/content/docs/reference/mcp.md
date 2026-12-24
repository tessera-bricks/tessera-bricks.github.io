---
title: Pilotage par MCP
description: "Laisser un assistant (Claude Code…) piloter le studio Tessera : scène, animation, modèle, notice, captures."
---

Un assistant compatible MCP peut régler une scène, l'animer, modifier le modèle, composer la notice et regarder le résultat. Cette fonction existe **dans l'application de bureau seulement** (pas dans la version web).

## Activer le serveur

Deux façons de se connecter.

| Option | Usage |
|---|---|
| `--mcp` | Par l'entrée et la sortie standard : l'assistant lance lui-même le studio et lui parle par un tube. Rien à protéger. |
| `--mcp-http [--mcp-port N]` | Par HTTP sur `127.0.0.1` (port 7878 par défaut) : l'assistant se branche sur le studio déjà ouvert. |

Le mode HTTP s'active aussi depuis le menu **Aide → Serveur MCP…**. La fenêtre indique l'état (à l'écoute ou arrêté), le port et le jeton, et copie la commande à coller dans l'assistant. Pour Claude Code, elle ressemble à :

```sh
claude mcp add --transport http tessera http://127.0.0.1:7878/mcp \
  --header "Authorization: Bearer <jeton>"
```

L'option « Démarrer le serveur à l'ouverture du studio » le relance à chaque lancement.

### Sécurité

- Le serveur n'écoute que sur `127.0.0.1`.
- Chaque requête doit porter `Authorization: Bearer <jeton>`. Le jeton donne accès à votre studio : ne le partagez pas. Un bouton en génère un nouveau.
- Une requête qui porte un en-tête `Origin` (donc venant d'une page web) est refusée, tout comme un `Host` qui n'est pas un nom local.

## Ce que l'assistant peut toucher

- Il **lit** le dossier du modèle ouvert et les dossiers donnés par `--mcp-read` (ou ajoutés dans l'onglet *Dossiers* de la fenêtre MCP).
- Il **écrit** seulement dans les dossiers donnés par `--mcp-write` ; s'il n'y en a aucun, dans `tessera-shots/`. Seuls les fichiers `.json` et les images sont acceptés.

Un chemin qui sort de ces dossiers est refusé, même par un lien symbolique. L'onglet *Activité* montre les derniers appels ; le journal complet est `mcp.log`.

## Outils

Le mode affiché à l'écran est celui qui répond.

| Groupe | Outils |
|---|---|
| État et paramètres | `app_state`, `list_params`, `get_params`, `set_params`, `stage_preset` |
| Caméras | `add_camera`, `update_camera`, `remove_camera`, `look_through` |
| Animation | `set_key`, `remove_key`, `set_formula`, `add_cut`, `clear_timeline`, `set_timeline`, `set_time` |
| Images | `capture`, `contact_sheet`, `render_sequence` |
| Fichiers de scène | `save_scene`, `load_scene` |
| Éditeur de modèle | `edit_list`, `edit_select`, `edit_move`, `edit_rotate`, `edit_place`, `edit_add`, `edit_color`, `edit_delete`, `edit_duplicate`, `edit_clipboard`, `edit_step`, `edit_visibility`, `edit_open_file`, `edit_history`, `edit_options`, `edit_find_parts`, `edit_view`, `edit_save` |
| Notice | `notice_page_add`, `notice_page_remove`, `notice_block_set`, `notice_block_remove`, `notice_show_page`, `notice_export_pdf`, `notice_save` |

- Le **Viewer** accepte tous les outils sauf `edit_` et `notice_`.
- L'**éditeur de modèle** accepte les outils `edit_`, plus `app_state` et `capture`.
- La **Notice** accepte les outils `notice_`, plus `app_state` et `capture` (avec le paramètre `page`).
- L'éditeur de pièce n'est pas encore pilotable.
