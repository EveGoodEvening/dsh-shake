# Goal ledger: DSH 0.3.0-rc.3 / Cordis 4.2.1 compatibility (issue #10)

Goal: fix https://github.com/EveGoodEvening/dsh-shake/issues/10#issuecomment-7776113230 — the latest-upstream
compatibility probe fails at **fixtures** for DSH `0.3.0-rc.3`, Cordis `4.2.1`.

## 1. Control summary

- Adaptive loop: ASSESS → CHOOSE (log an iteration line) → EXECUTE (delegate) → EVALUATE → UPDATE (ledger + commit). Mode: proactive, never ask the user.
- Orchestrator does not implement; workers implement; different workers review. Worker output is evidence, not truth.
- Scope = AC below. No silent scope shrink; items leave only via Replan (superseded/invalidated with decision citation).
- Never commit a red tree; Conventional Commits; commit at every green checkpoint; no push unless required.
- Implement only firm + reviewed plan sections (single-slice goals exempt from PLAN-REVIEW).
- Final gate: every AC has verified evidence or a valid blocker/deferral; every dropped/weakened/superseded AC or item cites a decision; no open decision; no open Fix/Replan finding; no unknown-until section unless blocked; final whole-change REVIEW-LOOP converged; full project gates (frozen installs, `pnpm peers check`, typecheck, build, tests) rerun on the final tree and pass.
- Pause only for missing tools/credentials/external state, unverifiable checks outside the work, or changes outside the repo.

## 2. Acceptance criteria

1. AC1 — Root cause of the `fixtures` failure is identified with evidence (reproduced locally: `npm install` of the repinned fixture fails with `ETARGET` for `@deepseek-ai/dsh-tool-executor-native@0.3.0-rc.3`).
2. AC2 — Root manifest and `.verification/contracts` fixture are migrated to DSH `0.3.0-rc.3` / Cordis `4.2.1` (exact dev/fixture pins, both lockfiles regenerated without `--force`/`--legacy-peer-deps`, security overrides preserved), and peer ranges cover the newly verified family per the repo's peer-range convention.
3. AC3 — Source and tests are migrated to any 0.3.0 API breaks without casts/private imports/weakened host checks; frozen root install, fixture `npm ci`, `pnpm peers check`, typecheck, build and the full test suite pass on the migrated tree.
4. AC4 — The latest-upstream probe (`scripts/prepare-compatibility.mjs` + the workflow's install/fixtures/peers/types/build/test steps) passes locally against the migrated tree, and the probe harness itself handles any package rename/removal that caused the false failure, if applicable.
5. AC5 — Changelog/README/AGENTS.md lessons updated for user-visible support-range change and reusable lessons.

## 3. Plan

- P1 Research 0.3.0-rc.3 delta (package set, renamed/removed packages, API breaks, Zod pin) — firm, unreviewed.
- P2 Migration slice(s) — unknown-until(P1 research result).
- P3 Probe verification + docs — tentative.

## 4. Work items

| ID | Kind | AC | Status | Notes |
|---|---|---|---|---|
| W1 | research | AC1, AC2, AC3 | active | Spike in isolated /tmp workspace; catalogue 0.3.0-rc.3 breaks |

## 5. Decision log

- D1 (2026-12-17) Ledger location: `docs/plan/` (repo's plan directory). Existing `docs/plan/CHECKLIST.md`/`DESIGN.md` describe the original plugin delivery (C01–C12, all done) and are not plans for this goal; not adopted.

## 6. Findings and open questions

- F1 Local repro: `node scripts/prepare-compatibility.mjs /tmp/shake-compat` then fixture `npm install` → `ETARGET No matching version found for @deepseek-ai/dsh-tool-executor-native@0.3.0-rc.3`. Triage: Fix (in scope, drives W1). Open.

## 7. Iteration log

- I1 Created ledger; reproduced failure (ETARGET on tool-executor-native). Next: W1 research spike. Rejected: direct implementation (0.3.0 is a minor-family bump; API breaks likely, unknown).
