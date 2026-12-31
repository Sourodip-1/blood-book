<div align="center">

<img src="vscode-blood-book/images/icon.svg" width="72" alt="Blood-Book icon" />

# Blood-Book

**Compiled, Jupyter-style notebooks (`.bbook`) for the [Blood](https://blood-lang.org/) programming language.**  
Zero Python · Zero Node kernel · Zero Electron.

[![Blood](https://img.shields.io/badge/Blood-0.0.28%2B-dc2626?style=flat-square)](https://blood-lang.org/)
[![License](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](LICENSE)
[![VS Code](https://img.shields.io/badge/Extension-VS%20Code%20%2F%20Open%20VSX-0070f3?style=flat-square)](vscode-blood-book/README.md)

</div>

---

## Features
- **`.bbook` JSON format:** Stores Markdown and Blood code cells, execution counts, timings, prefix hashes, and rich cached outputs.
- **Prefix-hash caching + checkpoints:** Reuses unchanged upstream cells via `xxh64` hashes; `book_ckpt_save_f64` / `book_ckpt_load_f64` and `book_ckpt_save_u64` / `book_ckpt_load_u64` persist arrays across runs.
- **Local & Git dependencies:** Stages local `path` deps into `.blood-book/deps/` inside a generated Blood workspace, or emits `.Git` deps directly.
- **Line-accurate diagnostics:** Maps compiler errors in generated sessions back to `[Cell N, line M]`.
- **Rich inline outputs:** `book_md`, `book_table`, `book_svg`, `book_png`, `book_html`, and `book_json`.
- **Tokenized localhost Web UI:** Pure `std.sys.Net` HTTP/1.1 server (`127.0.0.1` only) styled with [Vercel Geist](DESIGN_SYSTEM.md) tokens, light/dark toggle, `Shift+Enter` execution, dev vs `BLOOD_CPU=native --release` mode, and `.md` / `.html` / `.blood` exports.
- **VS Code / Antigravity extension:** Native `.bbook` notebook editor with Blood syntax highlighting — see [vscode-blood-book/README.md](vscode-blood-book/README.md).

## How It Uses Blood
The CLI, session code generator, `xxh64` cache, checkpoint helpers, HTML/Markdown/Blood exporters, and tokenized HTTP/1.1 server are all written in pure Blood (`book/*.blood`) with **zero external package dependencies**. Only the optional editor integration (`vscode-blood-book/`) uses TypeScript + the VS Code Notebook API to drive the compiled `blood-book` binary.

## Build & Quickstart

Requires [Blood](https://blood-lang.org/) (`0.0.28+`).

```bash
git clone https://github.com/Sourodip-1/blood-book.git && cd blood-book

# Run unit tests
blood test book

# Build native release binary
BLOOD_CPU=native blood build book.main --release -o ./blood-book

# Create, run, export, or open a notebook
./blood-book new demo.bbook "My Experiment"
./blood-book run examples/starter.bbook
./blood-book export examples/starter.bbook --to html -o starter.html
./blood-book serve examples/starter.bbook --port 8888   # open printed ?t=<token> URL
```

## VS Code / Antigravity / Cursor Extension

```bash
cd vscode-blood-book
npm install && npm run build && npm test && npm run package
```

Install the generated `blood-book-0.1.3.vsix` via **Extensions → `⋯` → Install from VSIX…** (or `code --install-extension blood-book-0.1.3.vsix`).

## License

[MIT](LICENSE) © 2026 Sourodip Roy
