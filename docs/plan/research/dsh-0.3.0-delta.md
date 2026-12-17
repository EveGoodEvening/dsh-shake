# Research: DSH 0.2.2-rc.5 → 0.3.0-rc.3 / Cordis 4.1.0 → 4.2.1 delta

Spike date: 2026-12-17. Node `v24.22.3`, pnpm `11.7.0` (via `corepack pnpm`), npm bundled with Node 24.
Prototype workspace (kept for reference): `/tmp/shake-compat` (created by `node scripts/prepare-compatibility.mjs /tmp/shake-compat`).
The complete prototype diff against the checkout is saved at `/tmp/shake-compat/PROTOTYPE.diff`. The pre-edit copies are in `/tmp/shake-orig/`.

## 1. Root cause of the `fixtures` failure

`@deepseek-ai/dsh-tool-executor-native` has no 0.3.x release. It was **renamed** to `@deepseek-ai/dsh-tool-registry-native` in 0.2.3-alpha.2, and its API changed from an executor to a root registry. The probe repins every `@deepseek-ai/dsh-*` name to the CLI version, so the fixture asks for a version that does not exist:

```
npm error code ETARGET
npm error notarget No matching version found for @deepseek-ai/dsh-tool-executor-native@0.3.0-rc.3.
```

Evidence:

- `npm view @deepseek-ai/dsh-tool-executor-native dist-tags` → `{ latest: '0.2.2-alpha.2', next: '0.2.2-rc.5', alpha: '0.2.3-alpha.2' }`. The last publication is `0.2.3-alpha.2` (2026-11-22), and it was never published at 0.3.x.
- `npm view @deepseek-ai/dsh-tool-registry-native versions` → `0.0.0-stage 0.2.3-alpha.3 0.2.3-alpha.4 0.3.0-alpha.1 0.3.0-rc.1 0.3.0-rc.2 0.3.0-rc.3`. Description: "Native tool registry plugin". Its peers are `@deepseek-ai/cordis ~4.2.1` and `@deepseek-ai/dsh-tools 0.3.0-rc.3`.
- The published upgrade guide `@deepseek-ai/dsh/docs/upgrade-guide/v0.2.3-alpha.2/tool-registry-roots/guide.md` says that `dsh-tool-executor-native` and `-ptc` become `dsh-tool-registry-native` and `-ptc`. The plugin name is `native-tool-registry`, and configuration fields are unchanged.
- `dsh-tool-executor-native` was never a dependency of the `@deepseek-ai/dsh` CLI, in 0.2.2-rc.5 or in 0.3.0-rc.3. The CLI reaches `dsh-tool-registry-native@0.3.0-rc.3` through `dsh-base` and other packages. The fixture imports it directly (`published-contract.mjs:20,142`).

Removing only that dependency makes the fixture install, with no ERESOLVE. The runtime tests then fail on the session/data split; see §4.

## 2. Package set changes (npm evidence)

### 2.1 Currently pinned packages at 0.3.0-rc.3

`npm view <pkg>@0.3.0-rc.3 version`:

| Package | rc.3 published | Notes |
|---|---|---|
| dsh, dsh-agent, dsh-agent-loop, dsh-agent-loop-testkit, dsh-commands, dsh-compaction, dsh-llm, dsh-llm-replay, dsh-session, dsh-session-persistence, dsh-session-persistence-jsonl, dsh-session-projection, dsh-session-query, dsh-session-query-sqlite, dsh-token-meter, dsh-tools | yes | `dsh-session` is now a library only (see below) |
| **dsh-tool-executor-native** | **no (ETARGET)** | renamed to `dsh-tool-registry-native` |
| dsh-compaction-basic, dsh-compaction-tool-result-pruner, dsh-system-prompt (imported by the fixture, not declared; resolved through hoisting) | yes | still hoisted from the `@deepseek-ai/dsh` dependency tree |

### 2.2 New family packages this repo now needs

| Package | Versions | Role |
|---|---|---|
| `@deepseek-ai/dsh-tool-registry-native` | 0.2.3-alpha.3 … 0.3.0-rc.3 | Replaces `dsh-tool-executor-native`; exports namespace `{ name: 'native-tool-registry', inject: ['tools'], Config, apply, NativeToolRegistry }` |
| `@deepseek-ai/dsh-session-store` | 0.3.0-rc.3 | The plugin that provides `ctx.sessions`. Default export `SessionStore`, plus the `Session` class (`Session.fromData`) |
| `@deepseek-ai/dsh-session-data` | 0.2.3-alpha.4 … 0.3.0-rc.3 | Data-layer library: abstract `SessionDataService` (`ctx.sessionData`), `ArraySessionData`, and the `prepare`/`readonlyView` augmentations |
| `@deepseek-ai/dsh-session-data-persisted` | 0.3.0-rc.3 | The shipped `ctx.sessionData` provider. Without a persistence backend it keeps data in memory |

Peer changes in the core packages this plugin uses (0.2.2-rc.5 → 0.3.0-rc.3, from `npm view … peerDependencies`):

- `dsh-agent` adds `dsh-session-data`.
- `dsh-agent-loop` adds `dsh-session-data` and `dsh-session-store`, and drops `dsh-session-persistence`.
- `dsh-session` drops `dsh-scope` and adds `dsh-llm`.
- `dsh-session-projection` adds `dsh-session-data`.
- `dsh-session-query` adds `dsh-session-data` and `dsh-session-store`, and drops `dsh-session-projection-cache` and `dsh-brand`.
- `dsh-token-meter` adds `dsh-session-store`.
- `dsh-tools` is unchanged.
- All of them peer on `@deepseek-ai/cordis ~4.2.1`. `dsh-tools`/`dsh-session-projection` used `~4.2.0` at rc.1/rc.2.

pnpm auto-installs these peers, so root `pnpm peers check` passes without declaring them.

### 2.3 Other family packages not published at 0.3.0-rc.3

From an `npm search` capped at 250 results, so the list may be incomplete:

`dsh-cua-bundle`, `dsh-experimental-agent-team-profile`, `dsh-invariants`, `dsh-office-to-pdf`, `dsh-personalized-recommendations`, `dsh-tool-executor-ptc` (→ `dsh-tool-registry-ptc`), `dsh-tool-office` (→ `dsh-tool-document`, per upgrade guide `office-tools-renamed-document`).

None of these is pinned here except `dsh-tool-executor-native`.

CLI dependency diff, `@deepseek-ai/dsh` 0.2.2-rc.5 → 0.3.0-rc.3 (91 → 98 dependencies):

- Removed: `dsh-cua-bundle`, `dsh-deepseek-chat-import`, `dsh-personalized-recommendations`.
- Added: `dsh-client-ui-connectors`, `dsh-client-ui-exec-host`, `dsh-cua-mcp`, `dsh-latest-reminder`, `dsh-office-frame-forwarding-bundle`, `dsh-read-aloud-bundle`, `dsh-sdk-preset`, `dsh-session-auto-resume`, `dsh-session-persistence-sqlite`, `dsh-timeline`.

### 2.4 Zod pin and Cordis

- `npm view @deepseek-ai/dsh-session-projection@0.3.0-rc.3 dependencies` → `{ zod: '4.6.6' }`. This is identical at 0.3.0-rc.1, rc.2 and rc.3, and to 0.2.2-rc.5. The root and fixture direct `zod` stays **4.6.6** (npm latest is 4.6.7; do not bump it independently). The fixture tree resolves a single `zod@4.6.6`, deduped 110×.
- `@deepseek-ai/cordis@4.2.1` is npm `latest`. Its peers are `cordis-plugin-loader ~1.2.1` and `cordis-plugin-include ~1.2.1`. All 0.3.0-rc.3 host services peer on `~4.2.1`. The source needed no Cordis API changes: typecheck of `src/` passed unchanged. Two Cordis 4.2 runtime changes are relevant, but no test depended on the old behaviour:
  - `ctx.emit()` now isolates listener errors into an `AggregateError`.
  - Listeners removed mid-dispatch are skipped.
- Engines: `@deepseek-ai/dsh@0.3.0-rc.3` declares `node: ^24.22.3 || >=26.13.1` (upgrade guide `v0.2.3-alpha.1/node-24-22-3`). The core service packages declare no engines, and the CLI has no runtime version gate. All CI workflows pin Node `24.22.1`, which only produces npm `EBADENGINE` warnings for the fixture. This is [INFERENCE]; it was not run on 24.22.1.

## 3. Exact manifest changes

### 3.1 Root `package.json`

- `devDependencies`:
  - `@deepseek-ai/cordis` `4.1.0` → `4.2.1`.
  - Every existing `@deepseek-ai/dsh-*` `0.2.2-rc.5` → `0.3.0-rc.3`.
  - **Add** `@deepseek-ai/dsh-session-store`, `@deepseek-ai/dsh-session-data` and `@deepseek-ai/dsh-session-data-persisted` at `0.3.0-rc.3`. Tests only use them: `ctx.plugin(SessionStore)`, `Session.fromData`, `ArraySessionData`, `ctx.sessionData`.
  - Keep `zod` at `4.6.6`.
- `peerDependencies` (repo convention: floor = first verified release):
  - `@deepseek-ai/cordis` `~4.1.0` → `~4.2.1`.
  - The 10 existing `dsh-*` peers `>=0.2.2-rc.1 <0.2.3-0` → `>=0.3.0-rc.3 <0.3.1-0`, unless rc.1/rc.2 are verified as well. The APIs this repo consumes changed in 0.2.3-alpha.x, so rc.1/rc.2 are plausible but unverified.
  - **No new peers.** `src/` only imports types from `@deepseek-ai/dsh-session` and calls `ctx.sessions.flush()`, which is still on the interface. Per the session-store README, a package that only reads/names Session data needs no `dsh-session-store` peer.
- Do **not** add `@deepseek-ai/dsh-agent-loop-testkit` at the root. I tried it: its `dsh-fs-local` peer pulls `koffi@3.1.1`, and `pnpm install` then exits 1 with `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: koffi@3.1.1`. `dsh-session-data-persisted` has no native dependencies.
- Checked with the checkout's strict `pnpm-workspace.yaml` (`minimumReleaseAge: 10080`, strict, `@deepseek-ai/*` excluded), a fresh lock and the ranged peers above: `pnpm install` exit 0 and `pnpm peers check` → `No peer dependency issues found`.
- `README.md:19` support table: update the range and the verified `0.3.0-rc.3`.
- `published-contract.mjs:74` default `SHAKE_COMPAT_DSH_VERSION` `'0.2.2-rc.5'` → `'0.3.0-rc.3'`. Without the env var the probe fails with `+ '0.3.0-rc.3' - '0.2.2-rc.5'`.

### 3.2 Fixture `.verification/contracts/package.json`

- Every `@deepseek-ai/dsh*` → `0.3.0-rc.3`, and `@deepseek-ai/cordis` → `4.2.1`.
- **Remove** `@deepseek-ai/dsh-tool-executor-native`.
- **Add** `@deepseek-ai/dsh-tool-registry-native`, `@deepseek-ai/dsh-session-store`, `@deepseek-ai/dsh-session-data` and `@deepseek-ai/dsh-session-data-persisted` at `0.3.0-rc.3`.
- Keep `zod 4.6.6`.
- Keep the security overrides (`@modelcontextprotocol/client 2.3.0`, `fflate 0.8.3`, `http-cache-semantics 4.3.0`); they still apply. `dsh-mcp-client@0.3.0-rc.3` requests MCP client `2.2.0`, and npm reports it `overridden` to 2.3.0. The Cordis overrides in the prototype come from the probe only; do not commit them.
- Regenerate `package-lock.json` in a fresh directory (AGENTS.md lesson), then `npm ci`.
- Optional (already true before this change): the fixture imports `dsh-system-prompt`, `dsh-compaction-basic` and `dsh-compaction-tool-result-pruner` without declaring them. They resolve only through hoisting from `@deepseek-ai/dsh`.

npm warns that install scripts were blocked for `dsh-subprocess-local`, `koffi`, `node-pty` and `protobufjs`. The fixture install still exits 0, and the contract does not need them.

## 4. API breaks and migrations

`src/` needed **no changes**: typecheck, build and all runtime paths pass unchanged. Every break is in tests and fixtures. Line numbers refer to the checkout.

| # | Where (checkout) | Break (0.3.0-rc.3) | Migration (prototyped, green) | Source |
|---|---|---|---|---|
| B1 | `.verification/contracts/package.json:29`, `published-contract.mjs:20,142` | `dsh-tool-executor-native` was renamed | `import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'`; compose it as `['nativeToolRegistry', NativeToolRegistry]` | guide `v0.2.3-alpha.2/tool-registry-roots` |
| B2 | `published-contract.mjs:9`, `tests/commands.test.ts:3`, `interfaces.mjs:3` | `@deepseek-ai/dsh-session` has no default export and no value `Session`/`SessionStore`. They moved to `@deepseek-ai/dsh-session-store`. Errors: TS2613 `has no default export`; at runtime `invalid plugin, expect function or object with an "apply" method, received undefined` | `import SessionStore from '@deepseek-ai/dsh-session-store'` and `import { Session } from '@deepseek-ai/dsh-session-store'` (value/`instanceof`). Keep `SessionId`, `SessionSeq` and types from `dsh-session` | guide `v0.2.3-alpha.3/session-store-package` |
| B3 | `published-contract.mjs:140-145`, `tests/commands.test.ts:26` | Agent loop and `SessionProjectionRegistry` inject `sessionData`; without a provider they never activate | Mount `PersistedSessionDataService` (default export of `@deepseek-ai/dsh-session-data-persisted`) as `['sessionData', …]` next to `SessionStore`. With no backend it stays in memory, and the JSONL backend is still picked up at call time | guides `session-data-package`, `session-state-map` |
| B4 | `published-contract.mjs:183` | `dsh-agent-loop` rejects the `agents` config (including `agents: []`) | `ctx.plugin(AgentLoop)` with no config; agents are already created through `ctx.agents.create/resume` | guide `v0.2.3-alpha.4/declarative-agent-config` |
| B5 | `tests/commands.test.ts:29` | `SessionStore.create(id)` was removed. Errors: TS2339 `Property 'create' does not exist on type 'SessionStore'`; at runtime `TypeError: Cannot read properties of undefined (reading 'create')` | `const data = await ctx.sessionData.create(SessionId(id)); const session = ctx.sessions.prepare(data, { mode: 'create' }); await data.flush();` then `ctx.effect(() => { const leave = ctx.sessions.enter(session); ctx.sessions.announce(session); return async () => { leave(); await data.close() } })` | guide `v0.2.3-alpha.3/session-construction-data` |
| B6 | `tests/regions.test.ts:4,30`; `tests/state.test.ts:2,46,59,69,79,85` | `Session.create` was removed, and `Session` from `dsh-session` is type-only (TS1484/TS2693) | New helper `tests/fixtures/session.ts`: `Session.fromData(new ArraySessionData(checkSessionLog(id, buildSessionHeader(id), [], undefined, 'snapshot'), service), { mode: 'create' })`, where `service = new PersistedSessionDataService(new Context())`. This is the construction the `session-data-service-binding` guide shows. It stays synchronous, so the ~20 `fixture()` call sites are unchanged | guides `session-construction-data`, `session-data-service-binding` |
| B7 | `interfaces.mjs:97,165` | `sessionProjections.checkpoint()` was removed (`TypeError: ctx.sessionProjections.checkpoint is not a function`) | `session.readonlyView().getStates([key]).meta[key].stateVersion`. For evidence, record `{ ver: meta.stateVersion, seq: meta.seq, val: states[key] }` | guide `v0.2.3-alpha.4/session-state-map` |
| B8 | `interfaces.mjs:96` | `sessionProjections.snapshot()` is deprecated (still works) | `getProjections(session)` | same guide |
| B9 | `tests/execute.test.ts:190,245` (`recovers an aborted rejected completion checkpoint (clear=true)`) | **Behavioural.** When a turn fails before `step/start` (the blocked clear flush in `agent/pre-step`), its claimed input now returns to the head of the queue (dsh-agent-loop README §returned-input; absent from 0.2.2-rc.5). The next `followup` then runs two steps, one per input. Error: `LlmError: llm-replay: script exhausted — session requested model call #4 but its script has only 3; re-record the scenario` | Give `history()` a `laterResponseCount` (the fixture already supports it) and use `2` when `clear`. Assert `before + (clear ? 2 : 1)` requests and that the last request carries `clear ? 2 : 1` "Continue naturally." user messages. The plugin's replay-safe gate still blocks the request during the failing flush (asserted unchanged) | `dsh-agent-loop` README "returned-input" |

The 0.2.2-rc.5 upgrade guide `session-query-inspect-session-removed` was checked: no `inspectSession` use here. The `tool-call-parent` change (`exec.parent` → `{ token, environment }`) was also checked: neither `src` nor `tests` uses `exec.parent`.

### Verbatim failures on the unmigrated tree (prepared workspace, repinned manifests)

- **install**: pass.
- **fixtures**: `ETARGET No matching version found for @deepseek-ai/dsh-tool-executor-native@0.3.0-rc.3` (B1).
- **peers**: pass (`No peer dependency issues found`).
- **types**: 10 errors:
  ```
  tests/commands.test.ts(3,8): error TS2613: Module '".../dsh-session/lib/types/index"' has no default export. Did you mean to use 'import { SessionStore } from ...' instead?
  tests/commands.test.ts(29,32): error TS2339: Property 'create' does not exist on type 'SessionStore'.
  tests/regions.test.ts(4,10): error TS1484: 'Session' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
  tests/regions.test.ts(30,19): error TS2693: 'Session' only refers to a type, but is being used as a value here.
  tests/state.test.ts(2,10): error TS1484: (same)
  tests/state.test.ts(46,21)/(59,21)/(69,20)/(79,19)/(85,21): error TS2693: 'Session' only refers to a type, but is being used as a value here.
  ```
- **build**: pass (only `src/`, which is unchanged).
- **tests**: unmigrated tests against the migrated fixture gave `37 failed | 56 passed (93)`:
  - commands: 4× `invalid plugin … received undefined`.
  - regions/state: 19× `TypeError: Cannot read properties of undefined (reading 'create')`; the remaining region cases cascade from those.
  - execute: `clear=true` failed with the replay-exhausted error (B9).
  - Against the unmigrated fixture, every runtime test fails at import because the fixture `node_modules` cannot install.
- **host** (`published-contract.mjs`): fails at the import of `dsh-tool-executor-native` (B1). Without `SHAKE_COMPAT_DSH_VERSION` it also hits the version assertion.
- **interfaces**: `TypeError: ctx.sessionProjections.checkpoint is not a function` (B7, after B1–B4 are fixed).

## 5. Final prototype run (`/tmp/shake-compat`, workflow order)

| Step | Command | Result |
|---|---|---|
| install | `corepack pnpm install --no-frozen-lockfile` | **pass** (exit 0) |
| fixtures | `npm install --prefix .verification/contracts --no-audit --no-fund` | **pass** (exit 0) |
| peers | `corepack pnpm peers check` | **pass**: No peer dependency issues found |
| types | `corepack pnpm run typecheck` | **pass** |
| build | `corepack pnpm run build` | **pass** (`lib/index.mjs` 41.46 kB) |
| tests | `corepack pnpm test` | **pass**: 8 files, 93/93 |
| host | `SHAKE_COMPAT_DSH_VERSION=0.3.0-rc.3 node .verification/contracts/published-contract.mjs` | **pass**: `publishedContract: PASS`, cliVersion `0.3.0-rc.3`, persistedReopen true |
| interfaces | `node .verification/contracts/interfaces.mjs` | **pass** (exit 0) |

Audits, kept separate from compatibility:

- Root `pnpm audit`: 2 findings, both in dev tooling unrelated to DSH. Critical `vite >=8.3.0 <8.3.7` via `vitest>@vitest/mocker`; moderate `semver <7.8.6` via `tsdown`.
- Fixture `npm audit`: 6 high, propagated from `tar <=8.0.1` and `@modelcontextprotocol/server 2.0.0-2.2.0` through `@deepseek-ai/dsh`.

The prototype ran with the probe's exact peer pins and `minimumReleaseAge: 0`. The ranged peers and strict cooldown were checked separately for root install and peers (§3.1).

## 6. Prototype changes in `/tmp/shake-compat`

Full unified diff: `/tmp/shake-compat/PROTOTYPE.diff`. Summary:

```
 package.json                                   devDeps → 0.3.0-rc.3/4.2.1; +dsh-session-store, +dsh-session-data, +dsh-session-data-persisted (peers repinned by probe)
 .verification/contracts/package.json           → 0.3.0-rc.3; −dsh-tool-executor-native; +dsh-tool-registry-native, +dsh-session-store, +dsh-session-data, +dsh-session-data-persisted
 .verification/contracts/published-contract.mjs SessionStore from dsh-session-store; +PersistedSessionDataService row; NativeToolRegistry row; AgentLoop without {agents: []}
 .verification/contracts/interfaces.mjs         Session from dsh-session-store; checkpoint() → readonlyView().getStates(); snapshot() → getProjections()
 tests/fixtures/session.ts (new)                detachedSession(id) over ArraySessionData bound to a PersistedSessionDataService
 tests/commands.test.ts                         SessionStore/PersistedSessionDataService plugins; create→prepare/flush/enter/announce + data.close on teardown
 tests/regions.test.ts, tests/state.test.ts     Session.create → detachedSession; Session import type-only
 tests/execute.test.ts                          history(usageAnchor, laterResponseCount); clear=true expects returned input → 2 natural requests
 src/                                           unchanged
```

Not done in the prototype, but required in the checkout:

- `published-contract.mjs:74` default version → `0.3.0-rc.3`.
- Ranged peers.
- README/CHANGELOG/AGENTS.md lessons.
- Fresh fixture lock plus `npm ci`.
- Consider bumping CI Node `24.22.1` → `24.22.3` (DSH engines).

## 7. Harness recommendation (`scripts/prepare-compatibility.mjs`)

The script maps every `@deepseek-ai/dsh-*` name to `dsh.version` and never checks that the name is published at that version. For a renamed or removed member, the probe fails at `fixtures` with an opaque ETARGET. Root `pnpm install` fails the same way if a root dependency disappears.

The failure itself is genuine: a migration is required, and the rename also brought an API change (executor → root registry). Do **not** auto-substitute renames or drop missing packages. There is no machine-readable rename map, and silently dropping a package would hide a required migration.

Recommended change: after computing `versions`, verify each DSH name exists at `dsh.version`, using `GET https://registry.npmjs.org/<name>/<version>` with the existing timeout and validation. If any are missing:

- fail in the `resolve` step with a clear message, e.g. `DSH family member(s) not published at 0.3.0-rc.3: @deepseek-ai/dsh-tool-executor-native — renamed or removed upstream; see @deepseek-ai/dsh docs/upgrade-guide`;
- record a `missingFamilyPackages` array in `upstream-versions.json` before throwing, so the evidence artifact and the incident report name the cause.

This moves the failure from `fixtures` to `resolve` with an actionable diagnosis. It adds no masking and costs about one registry request per pinned name, which can run in parallel with the existing `latestManifest` calls.

Keep the rest of the script as it is. Repinning both manifests, dropping the stale fixture lock and isolating `minimumReleaseAge: 0` all worked for this migration.
