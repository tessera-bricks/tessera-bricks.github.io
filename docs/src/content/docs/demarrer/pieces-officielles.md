---
title: Pièces officielles et non officielles
description: D'où vient une pièce LDraw, comment la reconnaître, et ce que Tessera en fait
---

| | Officielle | Non officielle |
|---|---|---|
| Où elle en est | relue et publiée dans la bibliothèque LDraw | proposée, pas encore validée |
| Dans la bibliothèque | `parts/`, `p/` | `Unofficial/parts/`, `Unofficial/p/` |
| Ligne `!LDRAW_ORG` | `Part`, `Subpart`, `Primitive`… | `Unofficial_Part`, `Unofficial_Subpart`… |
| Stabilité | référence | peut encore changer |

## Le chemin d'une pièce

1. Quelqu'un la dessine.
2. Il la soumet au **Parts Tracker** de LDraw : elle est alors non officielle.
3. Elle est relue et corrigée.
4. Elle paraît dans une mise à jour de la bibliothèque : elle devient officielle.

## La reconnaître

Tout est dans l'en-tête du `.dat`. Une pièce officielle :

```text
0 Brick  2 x  4
0 Name: 3001.dat
0 Author: James Jessiman
0 !LDRAW_ORG Part UPDATE 2026-11
0 !LICENSE Licensed under CC BY 4.0 : see CAreadme.txt
0 BFC CERTIFY CCW
```

Une pièce non officielle (exemple inventé) :

```text
0 Ma pièce
0 Name: mapiece.dat
0 Author: Prénom Nom
0 !LDRAW_ORG Unofficial_Part
0 !LICENSE Licensed under CC BY 4.0 : see CAreadme.txt
0 BFC CERTIFY CCW
```

Au début de la description, `~` marque une sous-pièce ou une pièce obsolète, `=` un alias et `|` une pièce d'un autre fabricant.

## Dans Tessera Studio

- La bibliothèque non officielle se télécharge avec l'outil intégré, dans un dossier `Unofficial`.
- Une pièce est **non officielle** si son en-tête le dit ou si elle vient de ce dossier.
- Quand un même nom existe des deux côtés, **l'officielle l'emporte**.
- Les pièces non officielles d'un modèle peuvent être **mises en surbrillance** ou **masquées**.
- Une pièce peut aussi venir **du modèle** lui-même (un bloc d'un `.mpd`), ou être **introuvable**.
- Tessera ne soumet rien au Parts Tracker et ne change ni l'auteur ni la licence d'une pièce.

:::caution[Viewer web]
Il ne cherche que dans `parts/`, `p/` et `models/`. Pour afficher une pièce non officielle, incluez-la dans le `.mpd` ou servez-la depuis l'un de ces dossiers.
:::

## Une « couleur non officielle » ?

C'est autre chose : la pièce est officielle, mais elle n'a jamais été produite dans cette couleur. Le contrôle qualité du Studio le signale, à partir des données Rebrickable quand elles sont installées.

## La référence

La bibliothèque et ses règles sont publiées sur [library.ldraw.org](https://library.ldraw.org/).
