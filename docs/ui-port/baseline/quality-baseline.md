# Quality Baseline

Commands ran in the P0-0 devcontainer on 2026-07-13. Failures below predate UI
port work. Phase 0 later applied only the functional blockers required to build
the authenticated baseline; no Pathfinder visual porting was started.

| Check | Exit | Result |
| --- | ---: | --- |
| `mix format --check-formatted` | 1 | 528 files reported |
| `mix compile --warnings-as-errors` | 1 | 6 warnings promoted to errors |
| `cd assets && yarn tsc --noEmit` | 1 | 97 TypeScript diagnostics; Yarn reported command exit 2 |
| `cd assets && yarn eslint . --ext .ts,.tsx` | 1 | Default formatter failed before reporting results |
| ESLint with JSON formatter | 1 | 314 errors and 63 warnings |
| `cd assets && yarn build` | 0 | 1,848 modules transformed; build completed in 35.70 s |
| `CI=true yarn test --runInBand` | 1 | Jest CLI failed before test discovery |

## Existing Source Findings

The six Elixir warnings are two unused module attributes in
`connections.ex`, one unused alias in `map_audit_api_controller.ex`, one unused
`connection` variable, and unused `assigns` and `event` variables in
`map_pings_event_handler.ex`.

TypeScript diagnostics by code: TS18046 (2), TS2322 (6), TS2339 (44), TS2345
(4), TS2352 (8), TS2459 (1), TS2531 (3), TS2538 (3), TS2740 (1), TS6133 (9),
TS7005 (3), TS7006 (7), TS7016 (1), TS7031 (2), TS7034 (2), and TS7053 (1).
Representative messages include missing LiveView hook properties, implicit
`any`, `unknown` result access, unused declarations, and incompatible map edge
types.

ESLint errors comprise `prettier/prettier` (237),
`@typescript-eslint/no-explicit-any` (53), unused variables (9), `no-this-alias`
(6), and nine other rule violations. Warnings are
`react-hooks/exhaustive-deps` (44) and
`react-refresh/only-export-components` (19).

## Environment-Specific Findings

The format failure is dominated by CRLF files from the Windows bind mount;
Elixir 1.17 formatting changes also appear. Repository-wide normalization is
out of scope for Phase 0. ESLint's default `stylish` formatter cannot require
the ESM `strip-ansi` package, although JSON output proves linting itself runs.
Jest stops in `cliui` because CommonJS code attempts to require the ESM
`string-width` package, so no suites or tests execute.

Dependency resolution also reported 45 advisories across 16 locked packages
and the retired `earmark` package. This baseline does not update dependencies;
security remediation should be handled separately.

## Functional-Fix Recheck

After baseline setup fixes, `mix compile` exited 0 with the same six warnings,
and Vite again built all 1,848 modules successfully. Targeted ESLint reported
zero findings for `useSolarSystemNode.ts`; `AddSystemDialog.tsx` retained its
pre-existing `no-explicit-any` finding. The full TypeScript run still failed on
the established diagnostics, including the existing `result is unknown` error
in `AddSystemDialog.tsx`; none were introduced by the form-submit change.
