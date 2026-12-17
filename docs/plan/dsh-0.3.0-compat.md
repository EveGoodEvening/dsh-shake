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

- P1 Research 0.3.0-rc.3 delta — done; report [research/dsh-0.3.0-delta.md](research/dsh-0.3.0-delta.md).
- P2 Single migration slice (W2): manifests/locks, fixture packages, test migrations per report, `published-contract.mjs` default version, CI Node 24.22.3, harness missing-version check, README/CHANGELOG/AGENTS.md — firm, single-slice (Proportionality: PLAN-REVIEW skipped; independent REVIEW-LOOP on the diff is the final review).
- P3 Local probe verification against migrated tree (W3) — firm.

## 4. Work items

| ID | Kind | AC | Status | Notes |
|---|---|---|---|---|
| W1 | research | AC1, AC2, AC3 | done | Report: research/dsh-0.3.0-delta.md; prototype 93/93 green in /tmp/shake-compat |
| W2 | impl | AC2, AC3, AC4, AC5 | done | Orchestrator gates green: frozen install, fixture npm ci, peers, types, build, 93/93 tests, published-contract, interfaces. Worker: latest probe chain green; missing-name error path demonstrated |
| W3 | review | all | done | Round 1 (2 reviewers: test correctness; manifests/harness/CI/docs) @bbb03a2: no findings → converged. Orchestrator reran probe chain vs latest: all steps pass |

## 5. Decision log

- D1 (2026-12-17) Ledger location: `docs/plan/` (repo's plan directory). Existing `docs/plan/CHECKLIST.md`/`DESIGN.md` describe the original plugin delivery (C01–C12, all done) and are not plans for this goal; not adopted.
- D2 Root cause (AC1): `dsh-tool-executor-native` was renamed to `dsh-tool-registry-native` in 0.2.3-alpha.2 and is not published at 0.3.x; the probe repins every pinned `dsh-*` name to the CLI version → ETARGET. Real upstream change, not a runner failure. Evidence: research report §package set.
- D3 Peer range: `>=0.3.0-rc.3 <0.3.1-0`, Cordis `~4.2.1`. Options: (a) keep 0.2.2 and widen to `<0.3.1-0`; (b) move to 0.3.0 family only. Host services peer on Cordis `~4.2.1`, so a single plugin install cannot serve both families' Cordis; tests now need 0.3.0-only packages (`dsh-session-store`, …) so 0.2.2 would no longer be verified. Choose (b), matching AGENTS.md "widen peers only after migrating the next family" convention.
- D4 Harness: do not auto-map renames. `prepare-compatibility.mjs` checks each repinned `dsh-*` name exists at the target version and fails at the resolve step with a clear "renamed or removed upstream" message (names recorded in `upstream-versions.json`). Rationale: renames need human migration; a clear resolve-step failure beats an opaque `fixtures` ETARGET.
- D5 Node: `@deepseek-ai/dsh@0.3.0-rc.3` requires Node `^24.22.3 || >=26.13.1`; bump CI workflow pins to `24.22.3` and the 24/26 engines floors (`^24.22.3`, `>=26.13.1`) so CI runs a supported runtime. Node 22 floor retained only if dev deps permit; implementer verifies.
- D6 Audit failures (root vite/semver via vitest/tsdown; fixture tar/@modelcontextprotocol/server via dsh) are outside this compat issue (tracked by `audit.yml`); not fixed here, recorded as F2.

## 6. Findings and open questions

- F1 Local repro: `node scripts/prepare-compatibility.mjs /tmp/shake-compat` then fixture `npm install` → `ETARGET No matching version found for @deepseek-ai/dsh-tool-executor-native@0.3.0-rc.3`. Triage: Fix (in scope, drives W1). Root cause found (D2); fixed in W2. Closed.
- F2 Audits fail on the migrated tree (see D6). Triage: Discard (out of scope for issue #10; separate audit workflow). Closed.
- F3 Behaviour change in 0.3.0: a turn failing before its first step re-queues its input; `clear=true` checkpoint test sees two follow-up requests. Triage: Fix (update test to assert both requests; host behaviour, not plugin bug). Reviewer confirmed in dsh-agent-loop `inbox.returnClaims`. Closed.

## 7. Iteration log

- I1 Created ledger; reproduced failure (ETARGET on tool-executor-native). Next: W1 research spike. Rejected: direct implementation (0.3.0 is a minor-family bump; API breaks likely, unknown).
- I3 W2 done and gates green; engines keep `^22.23.4` (plugin/dev toolchain allow 22; DSH CLI never supported 22; README states CLI requirement) — refines D5. Next: REVIEW-LOOP round 1 (2 reviewers: correctness/tests; harness/manifests/docs). Rejected: single reviewer (manifests + harness + test semantics are distinct lenses).
- I4 REVIEW-LOOP R1 converged (no Fix/Replan, no Discards). Final gate: orchestrator ran on bbb03a2 frozen install, fixture `npm ci`, peers, typecheck, build, 93/93 tests, published-contract, interfaces — all pass; latest probe chain (prepare → install → fixtures → peers → types → build → tests 93/93 → host → interfaces) against DSH 0.3.0-rc.3/Cordis 4.2.1 passes. AC1–AC5 verified. Goal closed; not pushed (issue closes when the default-branch scheduled check passes after merge).
- I2 W1 done: no src changes needed; tests/fixture/manifests break. Next: single implementer W2 (Proportionality). Rejected: splitting harness and migration into parallel worktrees (both touch AGENTS/CHANGELOG; small). Would change plan: src-level break found during W2.
