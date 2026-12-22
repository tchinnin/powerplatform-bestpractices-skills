# Reviewing a Code App

**Read-only.** A review judges an app; it never changes one. Fixes come afterwards,
with the user's confirmation.

## What a review adds

Lint and the compiler catch mechanical errors. This review covers the **judgement**
they can't make: whether data work runs on the server, whether a write must be
atomic, whether an error can be mistaken for "not found", whether logic leaks into
pages, whether a component already exists elsewhere.

**Rule source:** this skill is the only corpus. Read the references you need before
reviewing, and don't invent rules:

| Area | Source |
|---|---|
| Mandatory rules, defaults | `SKILL.md` |
| Error model, result module, channels, boundaries | [`errors.md`](errors.md) |
| Server-side delegation, Query conventions, writes, cache | [`data.md`](data.md), [`fetchxml.md`](fetchxml.md), [`custom-api.md`](custom-api.md) |
| Call map | [`call-map.md`](call-map.md) |
| Layers, split thresholds | [`architecture.md`](architecture.md) |
| State placement, stores | [`state.md`](state.md) |
| Routing, deep links | [`routing.md`](routing.md) |
| Reuse, `DataTable` / `AsyncState`, forms, accessibility | [`components.md`](components.md) |
| Generic React / TypeScript | [`react.md`](react.md) |
| Tooling, bundle, publishing | [`setup.md`](setup.md) |
| Design and branding | [`design.md`](design.md) |

A real problem no rule covers is reported as a finding marked "(no rule yet)", with a
suggestion to add the rule to the right reference.

## Procedure

1. **Scope.** Resolve the app (the folder with `power.config.json`, or the path or PR given). If
   several apps exist and none is named, ask. Announce:
   *"Reviewing <app-name>: N features, M services, K query modules."*
2. **Map the layers.** List `src/app/`, `src/features/*/` and `src/shared/`, or the app's own folders if it
   keeps an older structure, and the workspace packages it imports: neither is a finding. Read the providers (`QueryClient`
   config), the result / error modules and every service first — P1 findings live there.
3. **Inventory the Dataverse calls.** For each service function: table, channel
   (native, FetchXML, Custom API), bound, columns, calls per user action. Compare with
   `docs/<app-name>/dataverse-calls.md` — a missing or stale call map is a finding.
4. **Walk the checklist** below,
   P1 to P3, using its sweeps to find candidates, then **read each candidate** before
   reporting it.
5. **Check the tooling** from files only: `package.json`, `eslint.config.js`,
   `tsconfig.app.json`, Prettier config. Run `npm run build` / `npm run lint` only if
   the user agrees — the review itself is read-only.
6. **Report** in the format below:
   one table per priority, numbered findings, file and line range, observable
   consequence, one concrete fix with its source reference, then a suggested order of work.
7. **Hand off.** Offer to fix findings in the suggested order, one group at a time, with
   the user's confirmation. Proposed Custom APIs go through `ppbp-dataverse-plugins`.

## Priorities

| Priority | Meaning | Typical findings |
|---|---|---|
| 🔴 P1 | Wrong behaviour, data integrity, or Dataverse load | Swallowed errors, duplicated error logic, unbounded or client-side data work, non-atomic multi-row writes, no global error channel |
| 🟠 P2 | Maintainability, consistency, UX | Query conventions, state misplaced (filters in `useState`, server data in a store), oversized pages / dialogs, duplicated UI, missing states, accessibility gaps, N+1 or extra calls |
| 🟡 P3 | Quality and tooling | Lint / Prettier / tsconfig baseline, Devtools, bundle size, file splits, small duplications, missing comments |

Accessibility blockers (an action impossible with the keyboard) may be raised to P1
with that reason.

## Checklist

Each group names the reference that holds the rule. Default priority: **P1** = correctness,
data integrity or Dataverse load; **P2** = maintainability, consistency, UX;
**P3** = quality and tooling. Raise or lower a finding only with a stated reason
(scale, user impact).

Useful sweeps are given in `code` — run them from the app's folder.

## P1 — errors and data layer

### Errors ([`errors.md`](errors.md))

- [ ] No service swallows errors: no `catch { return null }` / `catch { return [] }`; `null` only via `runOrNull` for `notFound`.
      `grep -rn "catch" src --include=*.service.ts --include=dataverse-*.ts`
- [ ] One `shared/dataverse/dataverse-result.ts`; no `toError` / `unwrap` / `call` / `check` redefined per service.
      `grep -rn "function \(toError\|unwrap\|call\|check\)" src --include=*.service.ts`
- [ ] Errors classified by Dataverse code / HTTP status in `shared/lib/errors.ts`, never by regex on message words.
      `grep -rn "test(.*message\|/duplicate\|/already\|in progress" src`
- [ ] `MutationCache` / `QueryCache` `onError` configured; no `toast.error` inside mutation hooks or components.
      `grep -rn "toast.error" src --include=*.ts --include=*.tsx`

### Data ([`data.md`](data.md))

- [ ] No `queryFn` / service loops over pages (`while (skipToken)`, `do … while`, recursive paging).
      `grep -rn "skipToken\|while (" src --include=*.ts --include=*.tsx --exclude-dir=generated`
- [ ] Every `getAll` / `listRecords` / FetchXML is bounded (`maxPageSize` paging or `top` + order); no "load up to 5000".
- [ ] No filtering, sorting, counting or aggregating of server data in the browser (`.filter(` / `.reduce(` / `.length` on full loads).
- [ ] No N+1 (a call per row, per lookup, per child).
- [ ] No set of writes for one user action sent from the browser when it must be atomic → Custom API proposed.
      `grep -rn "Promise.all\|forEachConcurrent" src`
- [ ] No find-then-create on a natural key (alternate key + `duplicate` handling, or server-side upsert).
- [ ] FetchXML / OData values escaped through `shared/lib/fetchxml.ts` / `shared/lib/odata.ts`.
- [ ] `docs/<app-name>/dataverse-calls.md` exists and matches the services and query keys.
- [ ] Nothing edited under `src/generated/`; no import from `.power/`.

## P2 — TanStack Query, state, architecture, components

### TanStack Query ([`data.md`](data.md))

- [ ] Every query built with `queryOptions` / `infiniteQueryOptions`; no inline `{ queryKey, queryFn }` duplicates (including in `fetchQuery`).
      `grep -rn "queryKey:" src --include=*.tsx`
- [ ] Every key from a factory, polling and mutation keys included; no string or hand-built keys.
- [ ] Conditional queries use TanStack `skipToken`; no "idle" keys, no `!`, no throw for a missing input.
- [ ] Writes through `useMutation` with a `mutationKey`; no write queue outside it; `mutate` with callbacks, no `mutateAsync` + `try/catch`.
      `grep -rn "mutateAsync" src`
- [ ] No state mirroring `isPending` (`submitting`, `saving`).
- [ ] One cache strategy per mutation (no `setQueryData` + `invalidateQueries`); no manual `refetch()` after a write.
- [ ] `staleTime` chosen per query (reference data `∞`, edited lists short); `isPending` not `isLoading`.
- [ ] One query per data need (no duplicate queries for initial vs typed value); count not refired per keystroke.
- [ ] Hidden infinite lists trimmed to page 1 (`meta.firstPageOnly`).

### Architecture and state ([`architecture.md`](architecture.md), [`state.md`](state.md))

- [ ] No component / page / handler calls a service or a generated service.
      `grep -rnE "@/services/|\.service\"|generated/services" src --include=*.tsx --exclude-dir=generated`
- [ ] No business rule inside a page or JSX; rules in `<feature>.rules.ts`, tested.
- [ ] Pages: layout only — no more than 2 mutations, no confirmation logic → `use<Feature>Actions`.
- [ ] State placed by the decision tree: server data in Query, screen / record identity in route params, forms in React Hook Form, local state local, shared or cross-screen client state in a Zustand store, injected values in Context.
- [ ] Screen filters, tabs and search in the filters store indexed by business scope — not `useState`, not search params.
      `grep -rn "useSearchParams" src`
- [ ] No server data in a store (`set({ rows`, `set({ data`); stores hold ids and filters only.
      `grep -rn "set(" src --include=*-store.ts`
- [ ] Stores: one per domain, in its feature or in `shared/stores/`; read through exported hooks; one primitive per selector or `useShallow`; no whole-store destructuring; immutable updates (new `Set`).
      `grep -rn "Store()" src --include=*.tsx`
- [ ] Keystrokes kept local, only committed values in stores; changing filters clears the scope's selection.
- [ ] `persist`: namespaced key, `version` + `migrate`, `partialize`; selection not persisted.
- [ ] No second state library (Redux, Jotai, Valtio, MobX, Context store).
- [ ] Imports go `app` → `features` → `shared`; features don't import each other; shared pieces promoted.
      `grep -rn "@/features/\|@/app/" src/features src/shared`

### Components ([`components.md`](components.md))

- [ ] Every list / grid is a `DataTable`; every other async block an `AsyncState`.
- [ ] Each async view handles loading, error (with Retry), empty **and** no-results (with Clear filters).
- [ ] No raw `error.message` displayed.
      `grep -rn "error.message\|error?.message" src --include=*.tsx`
- [ ] No duplicated UI piece (search input, label + control, dialog classes, infinite-scroll observer, formatter).
- [ ] No `@radix-ui/*` import outside `shared/ui/`.
      `grep -rln "@radix-ui" src | grep -v "/ui/"`
- [ ] Providers mounted once (no `TooltipProvider` per instance).
- [ ] Forms with RHF + Zod in a `use<X>Form`; one component per mode; server errors mapped to fields.
- [ ] Accessibility: no clickable `div` / `span` / `tr`, every pointer action has a keyboard path, composite widgets from Radix / cmdk, icon buttons labelled.
      `grep -rn "onClick" src --include=*.tsx | grep -v "<Button\|<button\|<Link"`

### React ([`react.md`](react.md))

- [ ] No fetching or action logic in `useEffect`; effects clean up.
- [ ] No copied props / server data in state; reset with `key`.
- [ ] No component defined inside another; stable keys; no `{n && …}`.
- [ ] No `list.find` per row / render where a `Map` would do.

## P3 — quality and tooling

### Setup ([`setup.md`](setup.md))

- [ ] `eslint-plugin-react-hooks` v7+, `jsx-a11y`, `@tanstack/eslint-plugin-query`, layer rules, `ecmaVersion: "latest"`.
- [ ] Prettier configured (with the Tailwind plugin); formatting consistent.
- [ ] `noUncheckedIndexedAccess` on; no unjustified `!`.
      `grep -rn "[a-zA-Z)]\!\.\|[a-zA-Z)]\![,;)]" src --include=*.ts --include=*.tsx`
- [ ] React Query Devtools, lazy and dev-only.
- [ ] No chunk over 500 kB (`npm run build` output).
- [ ] `npm run lint`, `npm run build`, `npm run test` green.

### Code quality

- [ ] One component per file; no file over ~200 lines with several components.
- [ ] Shared formatters in `shared/lib/format.ts`; no raw `<button>` for a link-style action.
- [ ] Unusual choices documented in a comment (e.g. a download implemented as a mutation).
- [ ] No `console.*` outside the logging sink.

## Report format

One table per priority, findings numbered continuously across the tables, then a
suggested order of work. Each finding names a file and line range, states the
observable consequence, and gives one concrete fix tied to a rule.

### Template

````markdown
# Code App review — <app-name>

Scope: <app path>/src — <N> features, <M> services, <K> query modules.
Call map: docs/<app-name>/dataverse-calls.md — <present / missing / out of date>.

## 🔴 P1 — fix first

| # | Category | Finding | Recommendation |
|---|---|---|---|
| 1 | Errors | `samplesService.get` (`features/samples/samples.service.ts` l.40-48) catches every error and returns `null`: a network or privilege failure shows "sample not found". | Use `runOrNull` — `null` only for `notFound`; let every other error propagate. (`errors.md`) |
| 2 | Dataverse data | `ordersService.listAll` loops on `skipToken` (up to 30 × 500 rows) to compute the dashboard totals in the browser. | FetchXML `aggregate` with `groupby` (one call), or an unbound Custom API if the logic exceeds FetchXML. (`data.md`) |

## 🟠 P2 — important improvements

| # | Category | Finding | Recommendation |
|---|---|---|---|
| 3 | TanStack Query | `pickSample` (`sample-dialog.tsx` l.120-130) rewrites the `queryKey` / `queryFn` of `sampleDetailOptions`. | `queryClient.fetchQuery(sampleDetailOptions(id))`. (`data.md`) |

## 🟡 P3 — quality and tooling

| # | Category | Finding | Recommendation |
|---|---|---|---|
| 4 | Tooling | ESLint uses `eslint-plugin-react-hooks` v5, no `jsx-a11y`, no Query plugin; no Prettier. | Apply the tooling baseline. (`setup.md`) |

## Suggested order

1. Findings 1, … — unify the error and data layers first: later fixes build on them.
2. …
3. Tooling last.

Summary: 2 P1, 1 P2, 1 P3.
````

### Categories

Use these labels so reports can be compared across apps:

`Errors` · `Dataverse data` · `TanStack Query` · `State` · `Architecture` ·
`Components` · `Forms` · `Accessibility` · `Performance` · `Bundle` · `Typing` ·
`Tooling` · `Documentation`

### Writing rules

- **Observable consequence first** ("a privilege failure shows 'not found'"), not
  just the rule broken.
- **Location precise** — file and line range; several locations in one finding when
  it is the same defect (e.g. "copied in 6 services: …").
- **One fix per finding**, concrete (names the helper, hook or component to create),
  with the source reference in parentheses.
- **No false positives**: a respected convention is not a finding. A justified
  exception (documented in a comment or in the call map) is not a finding.
- **Group duplicates**: one finding for a pattern repeated in N places, listing them.
- **Order of work**: errors and data-layer foundations first (other fixes reuse
  them), then Query conventions, state, component splits, UI factorisation, tooling.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Editing code during the review. | Read-only; offer fixes afterwards, with confirmation. |
| Reporting a sweep hit without reading the code. | Every finding is read and confirmed. |
| Reporting respected conventions or documented, justified exceptions. | Real deviations only — no false positives. |
| One finding per occurrence of the same defect. | One finding listing every location. |
| A finding without consequence or without a concrete fix. | Consequence + one fix + source reference. |
| Inventing rules. | Use this skill's rules; mark gaps "(no rule yet)". |
| Querying Dataverse or deploying to check behaviour. | Review the code and the call map. |
