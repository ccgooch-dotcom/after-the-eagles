# After the Eagles

Gaul, 486. The last courier of the imperial post walks south with a satchel of letters for a world that no longer has an emperor to send them.

A small narrative strategy game for one player, played on an Android phone.

- **Play:** https://ccgooch-dotcom.github.io/after-the-eagles/
- **The brief (source of truth):** [docs/BRIEF.md](docs/BRIEF.md)
- **Build log:** [docs/LOG.md](docs/LOG.md)

## For developers

- `npm install`, then `npm run dev` to run locally.
- `npm test` runs the automated checks; `npm run build` makes the published version in `dist/`.
- `npm run icons` redraws the app icons (needs Playwright).
- Merging into `main` publishes automatically through `.github/workflows/publish.yml`.

The typeface, EB Garamond, is used under the SIL Open Font License 1.1.
