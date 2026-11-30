"""Reusable 5-Rung Why-Ladder + MML Plain-Language Scaffold, Validator & Renderer.

Works from ANY directory or repository (auto-adds repo root to sys.path).
Enforces:
  1. Explicit 5-rung Why-Ladder (`what_changed` -> `why_it_helps` -> `why_that_matters`
     + `fundamental_limit` -> `simple_picture` -> `disproof_test`).
  2. Rejects circular non-explanations ("more robust", "more efficient", "works better",
     "improves performance", "higher accuracy") in Rung 2 and Rung 3.
  3. Rejects unfilled `REPLACE:` placeholders in any field.
  4. Auto-computes `source_sha256` when `--source` is a local file during `scaffold`.
  5. Enforces MML everyday-words-first Layer 1 (4-6 ordinary words, zero jargon,
     zero clichés, short sentences, analogy break point, transfer puzzle, honest draft status).

Usage (from ANY repo):
    python3 /path/to/research-signals/src/research_signals/why_ladder.py scaffold --id ... --title ... --source ... --out packet.json
    python3 /path/to/research-signals/src/research_signals/why_ladder.py validate packet.json
    python3 /path/to/research-signals/src/research_signals/why_ladder.py render packet.json --out lesson.md
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

# Ensure standalone execution works from ANY repo, with or without research-signals mounted.
_SCRIPT_DIR = str(Path(__file__).resolve().parent)
if _SCRIPT_DIR not in sys.path:
    sys.path.insert(0, _SCRIPT_DIR)
try:
    import plain_language_gate as gate
except ImportError:
    _REPO_ROOT = str(Path(__file__).resolve().parents[2])
    if _REPO_ROOT not in sys.path:
        sys.path.insert(0, _REPO_ROOT)
    from src.research_signals import plain_language_gate as gate

FUNDAMENTAL_LIMITS = {
    "information",
    "waiting_or_movement",
    "feedback_or_delay",
    "sample_support",
    "boundary_constraint",
    "incentive_or_proxy_gap",
}

CIRCULAR_NON_EXPLANATIONS = [
    "more robust",
    "more efficient",
    "works better",
    "better performance",
    "improves performance",
    "higher accuracy",
    "more accurate",
    "more scalable",
    "better generalization",
    "stronger representation",
]


def _has_phrase(phrase: str, text: str) -> bool:
    return re.search(rf"\b{re.escape(phrase)}\b", text, flags=re.IGNORECASE) is not None


def _find_placeholders(obj: Any, prefix: str = "") -> list[str]:
    hits: list[str] = []
    if isinstance(obj, str):
        if "REPLACE:" in obj or "REPLACE_WITH_" in obj:
            hits.append(f"unfilled placeholder at {prefix or '<root>'}")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            hits.extend(_find_placeholders(v, f"{prefix}.{k}" if prefix else k))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            hits.extend(_find_placeholders(v, f"{prefix}[{i}]"))
    return hits


def validate_why_ladder(ladder: dict[str, Any], label: str = "<packet>") -> list[str]:
    """Validate a 5-rung Why-Ladder block and reject circular 'fake why' answers."""
    errors: list[str] = []
    if not isinstance(ladder, dict):
        return [f"{label}: missing or non-object 'why_ladder'"]

    rungs = [
        "what_changed",
        "why_it_helps",
        "why_that_matters",
        "fundamental_limit",
        "simple_picture",
        "disproof_test",
    ]
    for key in rungs:
        val = ladder.get(key)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"{label}: why_ladder.{key} must be a non-empty string")

    if errors:
        return errors

    if ladder["fundamental_limit"] not in FUNDAMENTAL_LIMITS:
        errors.append(
            f"{label}: why_ladder.fundamental_limit {ladder['fundamental_limit']!r} must be one of {sorted(FUNDAMENTAL_LIMITS)}"
        )

    for key in ("why_it_helps", "why_that_matters"):
        txt = ladder[key]
        for phrase in CIRCULAR_NON_EXPLANATIONS:
            if _has_phrase(phrase, txt):
                errors.append(
                    f"{label}: why_ladder.{key} uses circular non-explanation {phrase!r} — name the concrete change in information, waiting, movement, feedback, or limits instead"
                )

    for cliché in gate.BANNED_CLICHES:
        for key in ("what_changed", "why_it_helps", "why_that_matters", "simple_picture", "disproof_test"):
            if _has_phrase(cliché, ladder[key]):
                errors.append(f"{label}: banned cliché {cliché!r} in why_ladder.{key}")

    return errors


def validate_full_packet(packet: dict[str, Any], allow_placeholders: bool = False) -> list[str]:
    """Validate MML plain-language contract, 5-rung Why-Ladder, and zero unfilled placeholders."""
    label = packet.get("id", "<packet>")
    errs = gate.validate_mml_packet(packet)
    errs.extend(validate_why_ladder(packet.get("why_ladder"), label=label))
    if not allow_placeholders:
        errs.extend(f"{label}: {h}" for h in _find_placeholders(packet))
    return errs


def make_scaffold(packet_id: str, title: str, source: str, kind: str = "research_paper") -> dict[str, Any]:
    """Return a clean blank template, auto-pinning SHA-256 if source is a local file."""
    evidence: dict[str, Any] = {
        "source": source,
        "inspection_scope": "selected_sections_read",
        "what_proof_does_not_establish": "REPLACE: Explicit boundary of what the source does not prove.",
    }
    src_path = Path(source)
    if src_path.is_file():
        evidence["source_sha256"] = hashlib.sha256(src_path.read_bytes()).hexdigest()

    return {
        "contract": "first_principles_mml_packet.v1",
        "id": packet_id,
        "kind": kind,
        "domain_id": "REPLACE_WITH_DOMAIN_SLUG",
        "title": title,
        "question_and_purpose": "REPLACE: One concrete everyday puzzle this source helps answer?",
        "prior_understanding": "unknown",
        "everyday_words": ["word1", "word2", "word3", "word4"],
        "layer_1_plain_answer": "REPLACE: 2-3 short everyday sentences answering the puzzle and naming the condition that changes the answer. Zero jargon.",
        "why_ladder": {
            "what_changed": "REPLACE: Concrete method or design change.",
            "why_it_helps": "REPLACE: Immediate physical, data, or information cause.",
            "why_that_matters": "REPLACE: Exact real-world limit this removes or reduces.",
            "fundamental_limit": "information",
            "simple_picture": "REPLACE: Everyday physical or human picture anyone can see.",
            "disproof_test": "REPLACE: Concrete test or condition that would prove this explanation wrong.",
        },
        "familiar_situation": {
            "example": "REPLACE: Recognizable everyday analogy.",
            "what_analogy_does_not_preserve": "REPLACE: Exact place where the analogy breaks down.",
        },
        "concepts": [{"word": "word1", "meaning": "Plain-language meaning."}],
        "relationships": ["REPLACE: Named causal connection (not 'related to')."],
        "mechanism": ["Step 1", "Step 2", "Step 3"],
        "boundary": "REPLACE: Counterexample or limiting assumption.",
        "precise_terms": [{"term": "Technical Term", "plain_anchor": "everyday meaning already explained above"}],
        "evidence": evidence,
        "challenge": "REPLACE: Plausible objection and what check resolves it.",
        "transfer": {
            "scenario": "REPLACE: Unfamiliar everyday scenario testing the same mechanism.",
            "question": "REPLACE: Ask the learner to predict the outcome and name the missing guard.",
        },
        "rubric": {
            "strong": "REPLACE: Predicts outcome from mechanism and names the boundary.",
            "partial": "REPLACE: Spots the symptom without explaining the cause.",
            "misconception": "REPLACE: Common wrong intuition.",
        },
        "revision_data": {
            "version": 1,
            "review_status": "draft_awaiting_meaning_review",
            "claims_allowed": False,
        },
    }


def render_markdown(packet: dict[str, Any]) -> str:
    """Render a validated packet into a clean 3-Layer + 5-Rung Markdown study sheet."""
    wl = packet["why_ladder"]
    terms = ", ".join(f"**{t['term']}** ({t['plain_anchor']})" for t in packet["precise_terms"])
    ev = packet["evidence"]
    lines = [
        f"# {packet.get('title', packet['id'])}",
        "",
        f"> **Status:** `{packet['revision_data']['review_status']}` · `claims_allowed: {str(packet['revision_data']['claims_allowed']).lower()}` · **Everyday words:** {', '.join(packet['everyday_words'])}",
        "",
        "## Layer 1 — Everyday Puzzle & Plain Answer",
        f"**Puzzle:** {packet['question_and_purpose']}",
        "",
        packet["layer_1_plain_answer"],
        "",
        f"## 5-Rung Why-Ladder (Fundamental Limit: `{wl['fundamental_limit']}`)",
        f"1. **What changed:** {wl['what_changed']}",
        f"2. **Why it helps:** {wl['why_it_helps']}",
        f"3. **Why that matters:** {wl['why_that_matters']}",
        f"4. **Simple picture:** {wl['simple_picture']}",
        f"5. **What would disprove it:** {wl['disproof_test']}",
        "",
        "## Layer 2 — Familiar Example, Break Point & Transfer Check",
        f"- **Familiar situation:** {packet['familiar_situation']['example']}",
        f"- **Where the analogy breaks:** {packet['familiar_situation']['what_analogy_does_not_preserve']}",
        f"- **Boundary / counterexample:** {packet['boundary']}",
        f"- **Transfer puzzle:** {packet['transfer']['scenario']} *{packet['transfer']['question']}*",
        f"  - *Strong answer:* {packet['rubric']['strong']}",
        f"  - *Common misconception:* {packet['rubric']['misconception']}",
        "",
        "## Layer 3 — Technical Names & Provenance",
        f"- **Technical names:** {terms}",
        f"- **Source:** `{ev.get('source', ev.get('experiment_path', 'see record'))}`"
        + (f" (SHA-256: `{ev['source_sha256'][:16]}…`)" if ev.get("source_sha256") else ""),
        f"- **What proof does not establish:** {ev.get('what_proof_does_not_establish', ev.get('zero_gpu_limit', ''))}",
        "",
    ]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Scaffold, validate, or render a 5-Rung Why-Ladder + MML packet.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sc = sub.add_parser("scaffold", help="Generate a blank packet template (auto-hashes local source files).")
    sc.add_argument("--id", required=True)
    sc.add_argument("--title", required=True)
    sc.add_argument("--source", required=True)
    sc.add_argument("--kind", default="research_paper", choices=["research_paper", "course_lecture", "conference_topic", "domain_synthesis"])
    sc.add_argument("--out", type=Path, required=True)

    val = sub.add_parser("validate", help="Validate a single packet JSON or an MML-EXPORT.json bundle.")
    val.add_argument("path", type=Path)

    ren = sub.add_parser("render", help="Render a validated packet JSON into a 3-Layer Markdown sheet.")
    ren.add_argument("path", type=Path)
    ren.add_argument("--out", type=Path, required=True)

    args = parser.parse_args(argv)
    if args.cmd == "scaffold":
        pkt = make_scaffold(args.id, args.title, args.source, args.kind)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(pkt, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote scaffold to {args.out}")
        return 0

    raw = json.loads(args.path.read_text(encoding="utf-8"))
    packets = raw["lessons"] if isinstance(raw, dict) and "lessons" in raw else [raw]
    all_errs: list[str] = []
    for p in packets:
        all_errs.extend(validate_full_packet(p))
    if all_errs:
        for e in all_errs:
            print("FAIL:", e, file=sys.stderr)
        return 1

    if args.cmd == "render":
        if len(packets) != 1:
            print("FAIL: render expects a single packet JSON", file=sys.stderr)
            return 1
        md = render_markdown(packets[0])
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(md, encoding="utf-8", newline="\n")
        print(f"Rendered Markdown study sheet to {args.out}")
        return 0

    print(f"OK: validated {len(packets)} packet(s) against 5-Rung Why-Ladder + MML Plain-Language gates.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
