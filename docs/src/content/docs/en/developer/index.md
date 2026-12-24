---
title: Developer documentation
description: How Tessera is built, repository by repository.
---

Tessera is three Rust projects that depend on each other in one direction only.

```text
tessera-core  ←  tessera-engine  ←  tessera-studio
```

- **[Core](/docs/en/developer/core/)** reads, edits, measures and exports LDraw models. No GPU, no interface.
- **[Engine](/docs/en/developer/engine/)** shows a model in a setting, animated, with wgpu, on the desktop or in a web page. It also holds the standalone web viewer and its JavaScript API.
- **[Studio](/docs/en/developer/studio/)** is the editor: a desktop application and a web page, built with egui.

These pages are generated from the documentation kept in each repository, where the Rust examples are
tested with `cargo test`. They are in English. For using the software, see the other sections of this
documentation.
