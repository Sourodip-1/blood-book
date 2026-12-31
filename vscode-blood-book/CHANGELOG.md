# Changelog

## 0.1.3
- Prepared extension for VS Code Marketplace and Open VSX publishing (`LICENSE`, `CHANGELOG.md`, repository/homepage/bugs metadata, `keywords`, `galleryBanner`).
- Excluded `*.vsix` and `.git*` artifacts from packaged bundles.
- Handled spawn errors cleanly during `.md` / `.html` / `.blood` export when `blood-book` is missing.
- Updated documentation and removed redundant `activationEvents` (auto-inferred on VS Code `>= 1.90.0`).

## 0.1.2
- Redesigned `.bbook` file and extension icon with transparent red `.ipynb`-style outline and pixel-art Blood drop.

## 0.1.1
- Registered `blood-book-file` language icon for `.bbook` files without overriding `.blood` icons.

## 0.1.0
- Initial native `.bbook` notebook serializer, controller, Blood syntax grammar, exports, and Web UI launcher.
