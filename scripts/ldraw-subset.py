#!/usr/bin/env python3
"""Copie dans un dossier le sous-ensemble de la bibliothèque LDraw dont des modèles ont besoin (pièces, sous-pièces,
primitives, de façon récursive), avec LDConfig.ldr, les licences et le manifeste `ldraw-files.txt` du viewer.

  scripts/ldraw-subset.py <bibliothèque LDraw> <dossier de sortie> <modèle ou .tsra>...

Un .tsra est un zip : son modèle (model/*.mpd) est lu. Les fichiers déjà dans le modèle (0 FILE) ne sont pas copiés."""
import pathlib, re, shutil, sys, zipfile

lib, out, *models = sys.argv[1:] if len(sys.argv) > 3 else (sys.exit(__doc__))
lib, out = pathlib.Path(lib), pathlib.Path(out)
FOLDERS = ("parts", "p", "models")

def text_of(path):
    path = pathlib.Path(path)
    if path.suffix.lower() == ".tsra":
        with zipfile.ZipFile(path) as z:
            return "\n".join(z.read(n).decode("utf-8", "replace") for n in z.namelist() if n.startswith("model/"))
    return path.read_text(errors="replace")

def refs(text):
    return {m.group(1).strip().lower().replace("\\", "/") for m in re.finditer(r"^\s*1(?:\s+\S+){13}\s+(.+)$", text, re.M)}

embedded, todo = set(), set()
for m in models:
    t = text_of(m)
    embedded |= {n.strip().lower().replace("\\", "/") for n in re.findall(r"^0 FILE (.+)$", t, re.M)}
    todo |= refs(t)
todo -= embedded
found = {}  # "folder/name" -> chemin
while todo:
    name = todo.pop()
    for f in FOLDERS:
        p = lib / f / name
        if p.is_file():
            key = f"{f}/{name}"
            if key not in found:
                found[key] = p
                todo |= refs(p.read_text(errors="replace")) - embedded - {k.split("/", 1)[1] for k in found}
            break
shutil.rmtree(out / "parts", ignore_errors=True); shutil.rmtree(out / "p", ignore_errors=True)
for key, src in sorted(found.items()):
    dst = out / key; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)
for extra in ("LDConfig.ldr", "CAlicense.txt", "CAlicense4.txt", "CAreadme.txt"):
    if (lib / extra).is_file(): shutil.copyfile(lib / extra, out / extra)
(out / "ldraw-files.txt").write_text("\n".join(sorted(found)) + "\n")
size = sum(p.stat().st_size for p in found.values())
print(f"{len(found)} fichiers, {size / 1e6:.1f} Mo -> {out}")
