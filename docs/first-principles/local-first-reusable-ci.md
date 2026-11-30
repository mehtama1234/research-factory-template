# Why do research portals break quietly when they rely on live web assets and manual checks?

> **Status:** `draft_awaiting_meaning_review` · `claims_allowed: false` · **Everyday words:** bundle, check, drift, receipt, delay

## Layer 1 — Everyday Puzzle & Plain Answer
**Puzzle:** Why do research websites look fine on launch day, then quietly show broken charts, missing fonts, or stale numbers months later?

External fonts and scripts change or disappear without warning, causing quiet drift after launch. Manual spot checks miss broken links and mobile overflows until readers complain. Bundling all assets locally and running automated checks on every push catches breaks immediately.

## 5-Rung Why-Ladder (Fundamental Limit: `feedback_or_delay`)
1. **What changed:** Bundled all fonts, math renderers, and scripts locally in `site/kit/`, drove site charts from deterministic local `experiments/`, and shared one reusable GitHub Actions workflow (`.github/workflows/reusable-site-ci.yml`) that checks manifest hashes and Playwright desktop/mobile layouts on every push.
2. **Why it helps:** Zero external runtime dependencies eliminate silent third-party breakage, while automated manifest hashing and headless browser checks turn weeks of undetected visual or link drift into an immediate CI failure before deployment.
3. **Why that matters:** Closing the feedback delay between a broken change and its detection prevents stale numbers, broken links, or layout overflows from ever reaching published pages.
4. **Simple picture:** A printed field manual whose diagrams are stapled inside and checked by a page-count machine before shipping never loses a figure, whereas a binder pointing to external web links breaks whenever a remote server moves a file.
5. **What would disprove it:** If a site pointing to external web assets with no automated link, hash, or layout checks stayed visually and numerically intact across a year of edits and upstream asset changes, this explanation would be wrong.

## Layer 2 — Familiar Example, Break Point & Transfer Check
- **Familiar situation:** A kitchen keeps its core recipes printed in a laminated binder and runs a pre-service checklist before opening, instead of looking up blog links on a tablet during dinner rush.
- **Where the analogy breaks:** A laminated kitchen binder does not automatically re-run experiments or verify every cross-reference when an ingredient changes, whereas reusable CI re-runs local experiments, rebuilds HTML, and checks SHA-256 manifests automatically.
- **Boundary / counterexample:** Automated layout and hash checks catch structural, link, and rendering regressions immediately, but they cannot verify whether the underlying scientific prose is accurate without human domain review.
- **Transfer puzzle:** A hospital publishes dosing reference cards as web pages that pull calculators from a third-party server and relies on staff to notice formatting glitches during shifts. *Why will this setup fail silently under load or upstream changes, and what two safeguards eliminate the delay?*
  - *Strong answer:* Explains that external scripts create silent upstream drift and manual shift checks delay detection until patient care is affected, and recommends bundling calculators locally plus automated pre-publish hash and layout checks.
  - *Common misconception:* Assumes checking the page once on a desktop browser at launch guarantees it stays working.

## Layer 3 — Technical Names & Provenance
- **Technical names:** **zero-CDN local-first reader** (bundling all fonts, math, and scripts locally so external servers cannot break the site), **SHA-256 site manifest** (file-by-file byte receipt proving built HTML and assets match the build output), **reusable workflow_call CI** (one shared automated check pipeline any repository can invoke in ~10 lines), **Playwright desktop/mobile audit** (automated browser check catching layout overflows and console errors before deploy)
- **Source:** `README.md` (SHA-256: `b92846e9e40be2a8…`)
- **What proof does not establish:** Reading `README.md` confirms the template's local-first architecture and reusable CI contract, but does not guarantee that a downstream repository's custom build scripts are bug-free until its own CI run passes.
