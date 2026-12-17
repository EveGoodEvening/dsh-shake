# Goal: fix issue #5 (Dependency audit failed)

## Control summary
- Proactive adaptive orchestrator: ASSESS → CHOOSE → EXECUTE (delegate) → EVALUATE → UPDATE; never ask the user.
- Workers implement and review; orchestrator edits only this ledger, runs gates, commits. Implementer ≠ reviewer.
- No silent scope shrink; blockers only for causes outside the repo. Never commit red; Conventional Commits; commit at green checkpoints.
- Single-slice goal (Proportionality): one implementer + one independent REVIEW-LOOP on the diff.
- Final gate: every AC has verified evidence or valid blocker; no open decision; no open Fix/Replan finding; final whole-change REVIEW-LOOP converged; full gates rerun on final tree pass: `corepack pnpm install --frozen-lockfile`, `corepack pnpm typecheck`, `corepack pnpm build`, `npm ci --prefix .verification/contracts`, `corepack pnpm test`, `corepack pnpm audit --audit-level=high`, `npm audit --package-lock-only --audit-level=high` in `.verification/contracts`.

## Acceptance criteria
1. `corepack pnpm audit --audit-level=high` exits 0 against `pnpm-lock.yaml` (was: vite critical GHSA-p4f5-76q4-ffq7 `>=8.3.0 <8.3.7` via vitest; semver moderate).
2. `npm audit --package-lock-only --audit-level=high` in `.verification/contracts` exits 0 (was: tar `<=8.0.1` via dsh-upstream-skills; `@modelcontextprotocol/server` `2.0.0 - 2.2.0` via dsh-cua-mcp).
3. No regression: frozen installs, typecheck, build, all tests pass; pnpm `minimumReleaseAge` policy (7 days, strict) kept; no `--force`/`--legacy-peer-deps`; DSH host pins unchanged unless required.
4. AGENTS.md Lessons updated with the reusable outcome.

## Plan (firm, single slice; PLAN-REVIEW skipped per Proportionality)
- Root: patch vite (and semver if feasible) via pnpm overrides in `pnpm-workspace.yaml` or vitest bump, respecting release age.
- Fixture: add npm `overrides` for `tar` and `@modelcontextprotocol/server` to patched versions; regenerate lock in a fresh temp dir per Lessons.

## Work items
| id | kind | AC | status |
|----|------|----|--------|
| W1 | impl | 1-4 | done (AC2 partially blocked, see D1) |
| W2 | review | 1-4 | done (converged round 2) |

## Decision log
- D1 (2026-12-17) Fixture `tar` advisories. Options: (A) npm override tar 8.0.2 — audit green, but tar 8 is an API rewrite; AuditFix reproduced `t({strict,onReadEntry})` without input rejecting ("list needs input") → `pipeline` ERR_MISSING_ARGS in dsh-upstream-skills archive reading; (B) leave tar on 7.5.24 (latest 7.x; no 7.x fix exists, all GHSAs patched only in >=8.0.2) and record an upstream blocker. Evidence: `npm view @deepseek-ai/dsh-upstream-skills` — newest 0.3.0-rc.3, all versions declare `tar ^7.5.22`. Choice: B. Rationale: A is a fake fix that breaks host runtime outside our test coverage. AC2 is narrowed to "only the tar → dsh-upstream-skills → dsh-base → dsh chain remains"; full AC2 blocked on upstream DSH migrating to tar >=8.0.2 (external dependency).

## Findings and open questions
- F1 (review round 1) AGENTS.md lesson wording: tar advisories fixed in 8.0.0 except GHSA-7c32 (8.0.2); vitest vite range is `^6||^7||^8`. Triage Fix (durable lesson must be accurate). Status: fixed, confirmed round 2.
- F2 (round 1) No CHANGELOG entry; repo convention records dev-dependency/audit changes under Unreleased (e.g. 0.0.7 entries). Triage Fix. Status: fixed, confirmed round 2.
- Round 2 (AuditReview2): no findings; REVIEW-LOOP converged.
- Blocker B1 (AC2 full): fixture `tar` 7.5.24 advisories need tar >=8.0.2; requires upstream `@deepseek-ai/dsh-upstream-skills` to migrate off `tar ^7.5.22` (external). Issue #5 will stay open until then; CI auto-closes on a passing run.
- Round 1 otherwise confirmed: overrides exact, lock diffs limited to vite 8.3.8 requirements, release-age policy intact, server 2.3.0 API-compatible, D1 independently verified (tar 8.1.9 `t()` without input rejects).

## Iteration log
- 2026-12-17: ASSESS ran both audits locally (reproduced). CHOOSE: single impl worker (W1); rejected fan-out (two small manifests, shared verification). Plan changes if patched versions violate the 7-day release-age policy or break the DSH host at runtime.
- 2026-12-17: W1 done; tar 8 incompatibility → D1 (B). REVIEW-LOOP round 1: F1/F2 Fix; round 2 clean. Final gates on final tree: frozen install, typecheck, build, fixture `npm ci`, 93/93 tests, root audit exit 0 pass; fixture audit exits 1 only on tar → dsh-upstream-skills → dsh-base → dsh (B1).
