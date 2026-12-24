---
title: Fichiers et dossiers
description: "Ce que Tessera lit et écrit, et où."
---

Tout fichier important est écrit à côté de sa destination, puis renommé par-dessus l'ancien : un enregistrement qui échoue laisse la version précédente intacte. Un lien est suivi ; un fichier en lecture seule est refusé.

## Modèles

Les formats `.ldr`, `.mpd` et `.dat`, tels que LDraw les définit. À côté d'un modèle, avec le même nom :

| Fichier | Contenu |
|---|---|
| `<nom>.notice.json` | Les réglages de la notice de montage |
| `<nom>.stock.csv` | Les pièces avec lesquelles construire |
| `<nom>.stock-links.txt` | La pièce de la bibliothèque qui correspond à chaque ligne inconnue du stock |

Une scène (décor, caméras, animation) est un fichier `.json` ; les images de ses fonds sont dans le même dossier.

## Archives `.tsra`

Une archive contient un modèle et, au choix, son décor, ses caméras, son animation, sa notice, son stock et des images.

Le studio travaille sur une copie du modèle dans le dossier temporaire du système (`tessera-archives/`) et réécrit l'archive à l'enregistrement. Les réglages de notice modifiés là sont conservés quand la même archive est rouverte, tant que la notice de l'archive elle-même ne change pas.

## Le dossier de l'utilisateur

`~/Library/Application Support/Tessera` sur macOS, `~/.config/tessera` (ou `$XDG_CONFIG_HOME/tessera`) ailleurs. La variable `TESSERA_CONFIG_DIR` le remplace.

| Fichier | Contenu |
|---|---|
| `settings.txt` | Les préférences |
| `layout-<mode>.txt` | La place des panneaux |
| `mcp-token` | Le jeton du serveur MCP en HTTP |
| `ldraw/` | La bibliothèque installée par Tessera (macOS) |

Les images d'aperçu sont gardées dans `~/Library/Caches/Tessera/thumbnails` (`~/.cache/tessera/thumbnails` ailleurs) ; `TESSERA_NO_THUMBNAILS` les désactive.

## Sorties

Les captures et séquences vont dans `tessera-shots/`, sous le dossier de travail (`~/Pictures/Tessera` quand l'application est ouverte depuis le Finder).
