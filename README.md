# alxtikhonov.github.io

Personal engineering portfolio for **Al Tikhonou** — Hands-on CTO, Principal Engineer and Software Architect.

Live site: https://alxtikhonov.github.io/

Pages: Home, Engineering Portfolio, Case Studies, Interactive Demos, Technical Articles, Experience, Contact, plus a printable résumé and PDF.

## Automatic open-source contributions

`scripts/sync_contributions.py` builds `data/contributions.json` from merged pull requests authored by `alxtikhonov` in external repositories. `.github/workflows/sync-contributions.yml` runs daily and on demand, commits updates, and triggers a Pages rebuild. The home page and `open-source.html` render the data via `site.js`.

## License

MIT License. See [`LICENSE`](LICENSE).
