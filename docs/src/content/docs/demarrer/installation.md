---
title: Installation
description: "Installer Tessera sur macOS, ouvrir ses fichiers depuis le Finder."
---

:::note
Aucune version n’est encore proposée au téléchargement : bientôt disponible.
:::

## Application macOS

L'application s'installe dans `/Applications`. Elle reconnaît deux familles de fichiers dans le Finder :

- les compositions **`.tsra`** (un modèle avec son décor, ses caméras et son animation) ;
- les modèles **`.mpd`** et **`.ldr`**. Si un autre programme LDraw est installé, il reste le programme par défaut de ces modèles.

Un double-clic ouvre le fichier dans le studio, une fenêtre par fichier. L'application ouverte seule affiche l'éditeur de modèle vide.

## Aperçu dans le Finder

La barre d'espace montre une page de présentation, sans lancer le programme :

- pour un `.tsra` : son image, ce qu'il contient, les caméras et l'animation ;
- pour un `.mpd` : le nom, l'auteur, les sous-modèles, les pièces et les étapes.

L'image 3D d'un modèle est préparée par le studio la première fois qu'il l'ouvre. Pour préparer celles d'un dossier à l'avance : `tessera-studio thumbnail <modèle|dossier>` (voir [Ligne de commande](/docs/reference/ligne-de-commande/)).

Un `.tsra` enregistré par **Fichier › Enregistrer sous** contient une image de la vue 3D.

## Si les icônes ne changent pas

Après une installation, le Finder peut garder les anciennes icônes génériques. Videz son cache :

```sh
sudo rm -rf /Library/Caches/com.apple.iconservices.store; killall Dock Finder
```
