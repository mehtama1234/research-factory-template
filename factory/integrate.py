#!/usr/bin/env python3
"""Orchestrator 2: Factory Manifest Verifier & Integrator.

Commands:
  python3 factory/integrate.py --verify-only   Validate manifest, state, schema, disjoint path
                                               ownership, and report wave readiness (runs in CI).
  python3 factory/integrate.py --full-gate     Run verify-only + full 5-step repo CI gate.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
FACTORY_DIR = Path(__file__).resolve().parent


def verify_factory() -> list[str]:
    errors: list[str] = []
    for req in ("manifest.json", "state.json", "worker_schema.json", "run_factory.py"):
        if not (FACTORY_DIR / req).exists():
            errors.append(f"Missing factory/{req}")
    if errors:
        return errors

    manifest = json.loads((FACTORY_DIR / "manifest.json").read_text(encoding="utf-8"))
    state = json.loads((FACTORY_DIR / "state.json").read_text(encoding="utf-8"))
    schema = json.loads((FACTORY_DIR / "worker_schema.json").read_text(encoding="utf-8"))

    if "properties" not in schema or "required" not in schema:
        errors.append("factory/worker_schema.json missing properties or required fields")

    projects = manifest.get("projects", [])
    if len(projects) != manifest.get("project_count"):
        errors.append(f"project_count mismatch: {len(projects)} != {manifest.get('project_count')}")

    # Enforce strict disjoint path ownership so parallel workers never collide
    seen_ids: set[str] = set()
    seen_paths: set[str] = set()
    seen_branches: set[str] = set()
    for p in projects:
        pid = p["id"]
        path = p["owned_path"]
        br = p["branch"]
        if pid in seen_ids:
            errors.append(f"Duplicate project id: {pid}")
        seen_ids.add(pid)
        if path in seen_paths:
            errors.append(f"Colliding owned_path: {path}")
        seen_paths.add(path)
        if br in seen_branches:
            errors.append(f"Duplicate branch: {br}")
        seen_branches.add(br)
        if path.startswith("site/"):
            errors.append(f"Worker {pid} must not own shared site/ path: {path}")
        if pid not in state.get("by_id", {}):
            errors.append(f"Project {pid} missing from factory/state.json")

    if not errors:
        counts = Counter(v["status"] for v in state["by_id"].values())
        print(
            f"Factory Verify PASS: {len(projects)} projects "
            f"(research={manifest['tracks']['research']}, lab={manifest['tracks']['lab']}, pipeline={manifest['tracks']['pipeline']}) | "
            f"batch_size={manifest['batch_size']} | state={dict(counts)}"
        )
    return errors


def run_full_gate() -> int:
    cmds = [
        ["python3", "experiments/run_all.py"],
        ["python3", "pipeline/run_pipeline.py", "--mode", "cpu-smoke"],
        ["python3", "scripts/ingest_report.py", "validate"],
        ["python3", "scripts/build_site.py"],
        ["python3", "scripts/verify_site.py"],
    ]
    for cmd in cmds:
        print(f"==> {' '.join(cmd)}")
        r = subprocess.run(cmd, cwd=str(REPO_ROOT), check=False)
        if r.returncode != 0:
            return r.returncode
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Orchestrator 2: Factory verifier & integrator")
    ap.add_argument("--verify-only", action="store_true", help="Verify manifest, state, schema, and disjoint paths")
    ap.add_argument("--full-gate", action="store_true", help="Verify factory and run full 5-step repo CI gate")
    args = ap.parse_args()

    errs = verify_factory()
    if errs:
        print("Factory Verify FAILED:")
        for e in errs:
            print(f"  - {e}")
        return 1
    if args.full_gate:
        return run_full_gate()
    return 0


if __name__ == "__main__":
    sys.exit(main())
