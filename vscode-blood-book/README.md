# Blood-Book (`.bbook`)

Native Jupyter-style notebooks for the **Blood** programming language in **VS Code**, **Antigravity IDE**, **Cursor**, and **VSCodium** — zero Python, zero Node kernel, zero Electron wrapper.

## Features
- **Native `.bbook` editor** (`NotebookSerializer` + `NotebookController`) with execution order, timings, and prefix-hash caching
- **Blood syntax highlighting** (`source.blood`) inside code cells without overriding existing `.blood` file icons
- **Rich inline outputs:** stdout, stderr, Markdown, SVG (`image/svg+xml`), PNG, JSON, Geist-styled HTML tables, and `[Cell N, line M]` error diagnostics
- **Toolbar actions:** Toggle **Release Native Mode** (`BLOOD_CPU=native --release`), export to **`.md` / `.html` / `.blood`**, open in **Blood-Book Web UI**, and create new `.bbook` notebooks

## Requirements
- [Blood](https://blood-lang.org/) (`0.0.28+`)
- The `blood-book` CLI on `PATH` (or in the workspace / parent folder, or configured via `bloodBook.binaryPath`)

## Commands
| Command | Description |
|---|---|
| `Blood-Book: New Notebook (.bbook)` | Create and open a starter notebook |
| `Blood-Book: Toggle Release Native Mode` | Switch between fast dev compile and `BLOOD_CPU=native --release` |
| `Blood-Book: Export to Markdown (.md)` | Export notebook with outputs to Markdown |
| `Blood-Book: Export to HTML (.html)` | Export standalone light/dark HTML report |
| `Blood-Book: Export to Blood Script (.blood)` | Export code cells as a runnable `.blood` script |
| `Blood-Book: Open in Blood-Book Web UI` | Launch the local tokenized web UI server |

## Settings
| Setting | Default | Description |
|---|---|---|
| `bloodBook.binaryPath` | `"blood-book"` | Path to the `blood-book` executable |
| `bloodBook.useCache` | `true` | Reuse cached cell outputs when prefix hashes match |

## Install
- **VS Code / Antigravity / Open VSX:** search for **Blood-Book** (`sourodip.blood-book`) once published.
- **From `.vsix`:** **Extensions → `⋯` → Install from VSIX…** (or `code --install-extension blood-book-0.1.3.vsix`).

## Build & Package
```bash
npm install
npm run build
npm test
npm run package
```

## License
[MIT](LICENSE) © 2026 Sourodip Roy
