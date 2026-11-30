# AGENTS.md — Plain-Language & First-Principles Standard

All architecture notes, factory design specs, and research briefs authored in `research-factory-template` (and any downstream repository bootstrapped from this template) must follow the **First-Principles Research + Mental-Model-Lab (MML) Standard**:

## 1. Evidence Pinning First
- Never summarize or claim behavior without pinning the exact source location (local file path, commit, or URL), SHA-256 hash (`source_sha256` auto-computed for local files), and honest `inspection_scope` (`selected_sections_read`, `complete_source_read`, or `unavailable`).
- Never invent numbers, titles, or benchmark outcomes.
- Keep `revision_data.review_status: "draft_awaiting_meaning_review"` and `revision_data.claims_allowed: false` on all drafts until a human completes Meaning Review (`Accept / Revise / Reject`).

## 2. The 5-Rung Why-Ladder (No Circular "Why" Answers)
Every technical explanation must descend all 5 rungs until it hits a concrete fundamental limit:
1. **`what_changed`** — The exact method, constraint, or design change.
2. **`why_it_helps`** — The immediate physical, data, or information cause. Never use circular non-explanations (*"more robust"*, *"more efficient"*, *"works better"*, *"better performance"*, *"improves performance"*, *"higher accuracy"*, *"more scalable"*).
3. **`why_that_matters` + `fundamental_limit`** — Name which of the 6 fundamental limits it removes or reduces:
   - `information`
   - `waiting_or_movement`
   - `feedback_or_delay`
   - `sample_support`
   - `boundary_constraint`
   - `incentive_or_proxy_gap`
4. **`simple_picture`** — A concrete everyday physical or human picture anyone can visualize.
5. **`disproof_test`** — The exact test or condition that would prove the explanation wrong.

## 3. MML 3-Layer Plain Language (Everyday Words First)
- **Layer 1 (`question_and_purpose` + `layer_1_plain_answer`):** Start with one everyday puzzle. Answer it and name the condition that changes the answer using **4–6 declared ordinary words** (`everyday_words`). Zero technical jargon, zero marketing clichés (*revolutionary, paradigm shift, state-of-the-art, holistic, unlocks, seamless, game-changer, synergy*), and short sentences (average ≤ 26 words).
- **Layer 2 (`familiar_situation` + `transfer` + `rubric`):** Provide a recognizable everyday analogy AND explicitly declare **`what_analogy_does_not_preserve`**. Include an unfamiliar transfer puzzle testing the same mechanism with `strong`, `partial`, and `misconception` rubric anchors.
- **Layer 3 (`precise_terms` + `evidence`):** Only *after* the plain-language mechanism is clear, attach technical names anchored to their everyday meanings, plus explicit evidence boundaries (`what_proof_does_not_establish`).

## 4. Automated Gate (Must Exit 0 Before Publishing)
Use `why_ladder.py` (from the `first-principles-research-mml` skill) for every brief:
```bash
python3 why_ladder.py scaffold --id "<kind>:<slug>" --title "<Plain question>" --source "<path-or-url>" --out docs/first-principles/<slug>.packet.json
python3 why_ladder.py validate docs/first-principles/<slug>.packet.json
python3 why_ladder.py render docs/first-principles/<slug>.packet.json --out docs/first-principles/<slug>.md
```
Do not ship a brief until `why_ladder.py validate` exits `0` (`PASS`).
