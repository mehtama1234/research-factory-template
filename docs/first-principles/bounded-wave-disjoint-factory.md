# Why do parallel worker runs collide unless each worker owns a separate folder?

> **Status:** `draft_awaiting_meaning_review` · `claims_allowed: false` · **Everyday words:** lane, batch, crash, checkpoint, merge

## Layer 1 — Everyday Puzzle & Plain Answer
**Puzzle:** When you launch dozens of coding workers at once on one repository, why do edits overwrite each other and one crash cancel the whole batch?

When two workers edit the same shared file at once, their changes collide at merge time. Without crash walls and saved checkpoints, one failed worker wipes out its neighbors' progress. Giving each worker its own folder lane and running small batches keeps failures isolated.

## 5-Rung Why-Ladder (Fundamental Limit: `boundary_constraint`)
1. **What changed:** Enforced disjoint owned paths per project, separate branches (`workspace="share"`), bounded wave batches (`BATCH_SIZE = 8`), per-project `try/except` isolation, and durable `factory/state.json` checkpoints verified by `factory/integrate.py`.
2. **Why it helps:** Disjoint path ownership eliminates write-write conflicts on shared registries like `site/`, bounded waves cap active concurrency at 8, and `try/except` returns a structured failed JSON record instead of aborting sibling tasks in the wave.
3. **Why that matters:** Enforcing strict folder and error boundaries lets 50+ independent deliverables finish and integrate cleanly without merge collisions or cascading wave aborts.
4. **Simple picture:** Eight carpenters building separate cabinets in their own marked floor bays can work in parallel and log each finished bay, whereas eight people sawing the same workbench collide and stop everyone when one blade jams.
5. **What would disprove it:** If 50 unconstrained parallel workers editing shared files like `site/` with no path locks, batch cap, or error isolation merged cleanly with zero conflicts and zero lost work on repeated runs, this explanation would be wrong.

## Layer 2 — Familiar Example, Break Point & Transfer Check
- **Familiar situation:** A newspaper assigns each reporter a separate section file and collects finished stories in waves of eight at the copy desk instead of letting fifty reporters edit the front page at the same time.
- **Where the analogy breaks:** Reporters can negotiate headline overlaps in real time, whereas isolated automated workers cannot coordinate mid-run and rely on a pre-checked manifest and a separate integration step.
- **Boundary / counterexample:** Disjoint path ownership prevents file-level merge conflicts, but cross-package API changes or shared schema updates still require a sequential integration wave.
- **Transfer puzzle:** A warehouse automates 40 robots to restock shelves simultaneously, but all 40 robots update the same single paper clipboard at the loading dock and halt the entire floor whenever one robot drops a box. *What two bottlenecks will stall the warehouse, and what lane and isolation rules fix them?*
  - *Strong answer:* Identifies shared-clipboard write collisions and cascading floor-wide halts, and recommends assigning each robot a disjoint aisle/log lane, capping active waves, and isolating single-robot faults with saved checkpoints.
  - *Common misconception:* Assumes running all 40 robots at once without lanes finishes 40 times faster.

## Layer 3 — Technical Names & Provenance
- **Technical names:** **disjoint path ownership** (giving every parallel worker its own non-overlapping folder lane), **bounded-wave concurrency (BATCH_SIZE=8)** (running capped batches of 8 workers at a time with saved checkpoints), **per-project try/except failure isolation** (catching one worker crash as structured JSON so sibling workers keep running), **factory/integrate.py verifier** (pre-merge check proving zero colliding paths, duplicate branches, or shared site/ edits)
- **Source:** `factory/run_factory.py` (SHA-256: `ee0db1a0f452b836…`)
- **What proof does not establish:** Inspecting `factory/run_factory.py` and `factory/integrate.py` verifies the 6 structural guardrails in code, but does not by itself measure wall-clock throughput or retry rates across arbitrary external LLM model providers.
