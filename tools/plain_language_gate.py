"""Plain-Language Gate enforcing Mental-Model-Lab (MML) content-spec rules.

Checks:
  1. Zero marketing clichés or vague filler phrases in Layer 1 & questions.
  2. Zero technical jargon leaked into Layer 1 (technical names belong in Layer 3
     `precise_terms` only AFTER the everyday meaning is explained).
  3. Everyday word budget (4-6 declared ordinary words), short Layer 1 sentences,
     explicit analogy limits, counterexample boundary, transfer puzzle, rubric,
     and honest `draft_awaiting_meaning_review` / `claims_allowed: false` status.

Run from the repository root:
    python3 -m src.research_signals.plain_language_gate
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]

BANNED_CLICHES = [
    "revolutionary",
    "paradigm shift",
    "state-of-the-art",
    "holistic",
    "unlocks",
    "unlock",
    "seamless",
    "game-changer",
    "game changer",
    "synergy",
    "disruptive",
    "transformative",
    "cutting-edge",
    "unprecedented",
    "next-generation",
    "journey to mastery",
    "optimize operational efficiency",
    "everything is connected",
]

# Technical jargon forbidden in Layer 1 (must be introduced in Layer 3 `precise_terms` only)
LAYER1_FORBIDDEN_JARGON = [
    "covariate",
    "bellman",
    "lyapunov",
    "mnar",
    "propensity",
    "laplacian",
    "taubin",
    "roofline",
    "surrogate",
    "pde",
    "subgame",
    "spne",
    "goodhart",
    "vla",
    "quantization",
    "manifold",
    "stochastic",
    "heuristic",
    "idempotency",
    "backpropagation",
    "eigenvalue",
    "homomorphism",
    "markov",
]


def _word_match(term: str, text: str) -> bool:
    return re.search(rf"\b{re.escape(term)}\b", text, flags=re.IGNORECASE) is not None


def validate_mml_packet(packet: dict[str, Any]) -> list[str]:
    """Return a list of violation messages for one MML explanation packet."""
    errors: list[str] = []
    pid = packet.get("id", "<unknown>")

    required_fields = [
        "id",
        "domain_id",
        "question_and_purpose",
        "prior_understanding",
        "everyday_words",
        "layer_1_plain_answer",
        "familiar_situation",
        "concepts",
        "relationships",
        "mechanism",
        "boundary",
        "precise_terms",
        "evidence",
        "challenge",
        "transfer",
        "rubric",
        "revision_data",
    ]
    for field in required_fields:
        if field not in packet or packet[field] in (None, "", [], {}):
            errors.append(f"{pid}: missing required MML field {field!r}")

    if errors:
        return errors

    # 1. Everyday word budget (4 to 6 words)
    ew = packet["everyday_words"]
    if not (4 <= len(ew) <= 6):
        errors.append(f"{pid}: everyday_words must have 4-6 words (got {len(ew)})")

    # 2. Layer 1 plain-language & zero-jargon checks
    l1 = str(packet["layer_1_plain_answer"])
    q = str(packet["question_and_purpose"])
    combined_l1 = f"{q} {l1}"

    for cliché in BANNED_CLICHES:
        if _word_match(cliché, combined_l1):
            errors.append(f"{pid}: banned cliché {cliché!r} in Layer 1 / question")

    for jargon in LAYER1_FORBIDDEN_JARGON:
        if _word_match(jargon, combined_l1):
            errors.append(
                f"{pid}: technical jargon {jargon!r} leaked into Layer 1 (move to Layer 3 precise_terms)"
            )

    # Sentence length check on Layer 1 (average <= 26 words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", l1) if s.strip()]
    if sentences:
        avg_words = sum(len(s.split()) for s in sentences) / len(sentences)
        if avg_words > 26.0:
            errors.append(f"{pid}: Layer 1 sentences too long (avg {avg_words:.1f} words > 26)")

    # 3. Familiar situation must state what the analogy does NOT preserve
    fam = packet["familiar_situation"]
    if not isinstance(fam, dict) or not str(fam.get("what_analogy_does_not_preserve", "")).strip():
        errors.append(f"{pid}: familiar_situation must declare what_analogy_does_not_preserve")

    # 4. Honest draft / unproven status (MML contract)
    rev = packet["revision_data"]
    if rev.get("claims_allowed") is not False:
        errors.append(f"{pid}: revision_data.claims_allowed must be false until human review")
    if rev.get("review_status") != "draft_awaiting_meaning_review":
        errors.append(f"{pid}: revision_data.review_status must be 'draft_awaiting_meaning_review'")

    # 5. Transfer & rubric completeness
    tr = packet["transfer"]
    if not isinstance(tr, dict) or not str(tr.get("scenario", "")).strip() or not str(tr.get("question", "")).strip():
        errors.append(f"{pid}: transfer must include scenario and question")

    return errors


def validate_export(export_path: Path = ROOT / "domains" / "MML-EXPORT.json") -> list[str]:
    if not export_path.is_file():
        return [f"Missing MML export file: {export_path}"]
    data = json.loads(export_path.read_text(encoding="utf-8"))
    packets = data.get("lessons", [])
    if len(packets) != 10:
        return [f"Expected 10 domain MML lessons, found {len(packets)}"]
    errs: list[str] = []
    for pkt in packets:
        errs.extend(validate_mml_packet(pkt))
    return errs


def main() -> int:
    errs = validate_export()
    if errs:
        for e in errs:
            print("FAIL:", e, file=sys.stderr)
        return 1
    print("OK: all 10 MML plain-language lessons passed anti-jargon, anti-cliché, readability, and boundary gates.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
