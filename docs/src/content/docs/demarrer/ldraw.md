---
title: Bibliothèque LDraw
description: "Où Tessera cherche les pièces, comment l'installer et la mettre à jour."
---

Tessera dessine les pièces à partir de la bibliothèque officielle de [LDraw](https://www.ldraw.org). Elle n'est pas livrée avec le logiciel : il faut l'installer une fois.

## Téléchargement intégré

La commande `tessera-studio setup` (ou la fenêtre de la bibliothèque au premier lancement) la télécharge et l'installe pour vous, dans :

- macOS : `~/Library/Application Support/Tessera/ldraw`

## Utiliser une bibliothèque existante

Si vous avez déjà une bibliothèque LDraw (celle d'un autre logiciel, par exemple), Tessera la trouve ou on la lui indique. Il la cherche dans cet ordre :

1. l'option `--ldraw DOSSIER` ;
2. la variable d'environnement `LDRAWDIR` ;
3. le dossier choisi dans les préférences ;
4. celui que Tessera a installé (voir ci-dessus) ;
5. un dossier `ldraw/` à côté du dossier courant ou de ses parents ;
6. les emplacements habituels du système.

## Mises à jour

La fenêtre de la bibliothèque propose les mises à jour. Elle garde l'ancienne version à côté (`<dossier>.bak`) ; si la mise à jour échoue ou est annulée, l'ancienne est remise en place.

En cas de doute, `tessera-tools doctor` vérifie l'installation et `tessera-tools ldraw status` indique la version trouvée (voir [Ligne de commande](/docs/reference/ligne-de-commande/)).
