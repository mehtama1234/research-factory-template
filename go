#!/usr/bin/env bash
# Single-command entrypoint for any repo built from research-factory-template.
# Runs every enabled stage in order: experiments -> pipeline -> reports -> factory -> site build -> Playwright verify.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

run_if_exists() {
  local label="$1"
  local file="$2"
  shift 2
  if [[ -f "$file" ]]; then
    echo "==> $label"
    "$@"
  fi
}

run_if_exists "1/6 Zero-GPU local experiments" "experiments/run_all.py" python3 experiments/run_all.py
run_if_exists "2/6 Reference pipeline (CPU smoke gates)" "pipeline/run_pipeline.py" python3 pipeline/run_pipeline.py --mode cpu-smoke
run_if_exists "3/6 Report ingestion validation" "scripts/ingest_report.py" python3 scripts/ingest_report.py validate
run_if_exists "4/6 Factory manifest & disjoint path check" "factory/integrate.py" python3 factory/integrate.py --verify-only
run_if_exists "5/6 Build Signal Desk editorial site" "scripts/build_site.py" python3 scripts/build_site.py
run_if_exists "6/6 Verify links, hashes & Playwright layout" "scripts/verify_site.py" python3 scripts/verify_site.py

echo ""
echo "ALL GREEN."
