# Research Factory Template

Repeatable GitHub Template Repository & central reusable GitHub Actions CI for turning any research or engineering monorepo into:

1. **First-Principles Signal Desk Editorial Reader (`site/kit/` + `site/reader.css`)** — 100% local-only fonts (Fraunces, Source Serif 4, IBM Plex Sans Condensed, Latin Modern Math, KaTeX), automatic light/dark theming, zero CDN runtime dependencies, and a 4-layer reading spine.
2. **Zero-GPU Local Verification Lab (`experiments/`, planned)** — Planned deterministic, dependency-free Python experiments whose JSON outputs would drive site charts and the Reading-Depth Ladder; the `experiments/` folder is not yet present in this template.
3. **50–60 Project Bounded-Wave Monorepo Factory (`factory/`)** — Manifest-driven `run_workflow` script (`BATCH_SIZE=8`, `workspace="share"`, `model="flash"`, strict `worker_schema.json`, per-project `try/except` failure isolation) plus Orchestrator 2 (`factory/integrate.py`) enforcing strictly disjoint path ownership.
4. **Central Reusable GitHub Actions CI & Pages Deploy (`.github/workflows/reusable-site-ci.yml`)** — One shared `workflow_call` pipeline that any repository can invoke in ~10 lines.

---

## Use in Any Existing Repo (10-Line Reusable CI)

Add `.github/workflows/site-ci.yml` in your target repo:

```yaml
name: Site, Lab & Factory CI
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
permissions: { contents: read, pages: write, id-token: write }
jobs:
  ci:
    uses: mehtama1234/research-factory-template/.github/workflows/reusable-site-ci.yml@main
    with:
      run_experiments_cmd: "python3 experiments/run_all.py"
      verify_factory_cmd: "python3 factory/integrate.py --verify-only"
      build_site_cmd: "python3 scripts/build_site.py"
      verify_site_cmd: "python3 scripts/verify_site.py"
      deploy_pages: true
```

## Use for a Brand-New Repo

1. Click **Use this template** on GitHub (or clone this repo).
2. Add your domain's `scripts/editorial_content.py`, `scripts/svg_diagrams.py`, `scripts/build_site.py`, and `factory/generate_manifest.py` (or ask Antigravity to run the `monorepo-factory-reader` skill).
3. Push to `main` — CI is set up to run experiments, check disjoint factory paths (the template ships an empty `factory/manifest.json` and `factory/state.json` with 0 projects; replace them with your own), check manifest hashes, and run Playwright desktop/mobile light/dark layout checks on up to 10 top-level `site/*.html` pages, then publish `site/` to GitHub Pages.
