# Architecture: layers, `src/`, splitting

## The rule: UI renders, logic decides, services fetch

Every file belongs to exactly one layer and imports only downwards.

| # | Layer | Location | Does | Never |
|---|---|---|---|---|
| 1 | Generated | `generated/` | SDK models and services | Edited by hand |
| 2 | Services | `features/<feature>/<feature>.service.ts`, `shared/dataverse/` | Calls Dataverse / connectors through `run`; maps rows; no React | Holds UI state, imports React |
| 3 | Queries | `features/<feature>/<feature>.queries.ts` | Key factory, `queryOptions`, query and mutation hooks | Contains business rules |
| 4 | Feature hooks | `features/<feature>/`: `use-<feature>-actions.ts`, `use-<x>-form.ts`, `use-<screen>-filters.ts` | Orchestrate mutations, rules, dialogs, store state; return stable callbacks | Render JSX |
| 4b | Stores | `features/<feature>/*-store.ts`, `shared/stores/` | Shared client state + its actions + derived selector hooks | Hold server data, call services |
| 5 | Rules | `features/<feature>/<feature>.rules.ts`, `shared/lib/` | Pure business decisions and formatters, unit-tested | Do I/O or import React |
| 6 | Components | `features/<feature>/*.tsx`, `shared/ui/` | Render props, emit events | Import a service or generated values, hold business rules |
| 7 | Pages | `app/pages/` | Read route params, lay out features | Hold mutations, rules or local data logic |

- **Business rules are never written in JSX or in a page.** A condition such as
  "a validated sample needs confirmation before archiving" is a function in
  `<feature>.rules.ts`, called by the actions hook and tested on its own.
- **Imperative reads** inside an action go through
  `queryClient.fetchQuery(xxxOptions(...))` in a hook — never a service call in a
  handler.
- **Containers stay small.** A list may own its query hook and a filter bar its
  filters hook (one need each); anything with several mutations or rules moves into a feature hook.

## `src/` organisation

Four folders. What changes together lives together: a feature keeps its components,
hooks, queries, service and rules in one place.

```
src/
├── app/                    # start-up and assembly
│   ├── App.tsx             # providers + RouterProvider
│   ├── router.tsx          # routes + the template's basename block (keep as is)
│   ├── providers/          # query-client.ts, query-provider.tsx, theme, toaster, tooltip
│   └── pages/              # one page per route, plus _layout.tsx and not-found.tsx
├── features/
│   └── <feature>/          # .service.ts, .queries.ts, .rules.ts, .mappers.ts, use-*.ts, *-store.ts, *.tsx
├── shared/                 # used by several features, knows none of them
│   ├── ui/                 # shadcn primitives + team composites (data-table, async-state…)
│   ├── dataverse/          # dataverse-result.ts, dataverse-connector.ts, dataverse-actions.ts
│   ├── hooks/              # use-committed-draft.ts, use-infinite-scroll.ts
│   ├── stores/             # ui-store.ts, selection-store.ts
│   ├── theme/              # design tokens
│   └── lib/                # utils.ts (cn), errors.ts, odata.ts, fetchxml.ts, format.ts, routes.ts
├── generated/              # SDK output — never edited, only regenerated
└── main.tsx                # entry point referenced by index.html
```

- **Imports go one way: `app` → `features` → `shared`.** A page assembles several
  features, so they never depend on each other. **A feature never imports another
  feature**: shared code is promoted to `shared/` (promotion rule in
  [`components.md`](components.md)).
- **`features/` or `shared/`? Ask whether the code knows the business.** `StatusBadge`
  with a label and a colour goes in `shared/ui/`; `SampleStatusBadge`, which knows the
  statuses of a sample, goes in `features/samples/`.
- Create a subfolder of `shared/` when its first file needs it, not in advance.
- **Several apps in one repository** (Code Apps, MCP Apps) may share workspace packages.
  `shared/` holds what one app shares between its features; code used by several apps can
  live in a package, which any layer imports by name like another dependency. The layer
  rules still apply: a component doesn't call a service that comes from a package.
- **By feature**, not by technical type (`features/forms/`) nor by page.
- **New app:** the `starter` template ships `components/`, `hooks/`, `lib/`, `pages/` and
  `providers/`. Move them right after scaffolding, update the imports, and point the
  aliases of `components.json` to `@/shared/…` so the shadcn CLI writes to the right place.
- **Existing app:** keep its structure. Don't migrate it only for this.
- File names in kebab-case, exported components in PascalCase, `@/…` alias imports,
  relative imports inside a feature, no `index.ts` barrels.
- Generated models are the type source of truth (`import type`); a different UI
  shape is produced by a pure mapper.

## Split thresholds

Split when any of these is reached — before adding the next feature to the file:

| Signal | Split into |
|---|---|
| A page or component with more than 2 mutations, or business conditions | `use<Feature>Actions` hook + presentational component |
| More than 3 `useState` in one component, or several modes (edit / select / create) | `use<X>Form` / `useReducer`, and one component per mode |
| A file over ~200 lines, or more than one exported component | One component per file |
| The same logic in two features (formatter, observer, label) | `shared/lib/` or `shared/hooks/` |

## A complete feature, from rule to page

One feature (`samples`) shown through every layer. Each file has a single job: the
rule decides, the hook orchestrates, the component renders, the page lays out.

```
src/features/samples/
├── samples.rules.ts          # pure business rules (+ samples.rules.test.ts)
├── samples.service.ts        # Dataverse calls through run (data.md)
├── sample-filters-store.ts   # committed filters per business scope (state.md)
├── samples.queries.ts        # key factory, queryOptions, query & mutation hooks (data.md)
├── use-sample-filters.ts     # screen filters from the filters store (state.md)
├── use-sample-actions.ts     # orchestration: mutations + rules + dialogs → stable callbacks
├── sample-columns.tsx        # column definitions for the shared DataTable
├── sample-list.tsx           # presentational: props in, events out
└── archive-sample-dialog.tsx # presentational
src/app/pages/samples.tsx     # layout only
```

### Rules — pure, typed, tested

No React, no I/O. Everything a reviewer must be able to read as "the business rule"
lives here.

```ts
// src/features/samples/samples.rules.ts
import { Cr123_samplescr123_status } from "@/generated/models/Cr123_samplesModel";
import type { Cr123_samples } from "@/generated/models/Cr123_samplesModel";

export type SampleStatus = Cr123_samplescr123_status;

export const SAMPLE_STATUS = {
  draft: 100000000,
  validated: 100000001,
  archived: 100000002,
} as const satisfies Record<string, SampleStatus>;

export const SAMPLE_STATUS_VALUES = Object.keys(Cr123_samplescr123_status).map(Number) as SampleStatus[];

export const SAMPLE_STATUS_OPTIONS = SAMPLE_STATUS_VALUES.map((value) => ({
  value,
  label: Cr123_samplescr123_status[value],
}));

export function sampleStatusLabel(status: SampleStatus | null | undefined): string {
  return status == null ? "" : Cr123_samplescr123_status[status];
}

export function isSampleStatus(value: number): value is SampleStatus {
  return (SAMPLE_STATUS_VALUES as number[]).includes(value);
}

export type ArchiveDecision =
  | { allowed: true; needsConfirmation: boolean }
  | { allowed: false; reason: string };

// BR-04: a validated sample can be archived only after confirmation; an archived one never again.
export function canArchive(sample: Pick<Cr123_samples, "cr123_status">): ArchiveDecision {
  switch (sample.cr123_status) {
    case SAMPLE_STATUS.archived:
      return { allowed: false, reason: "This sample is already archived." };
    case SAMPLE_STATUS.validated:
      return { allowed: true, needsConfirmation: true };
    default:
      return { allowed: true, needsConfirmation: false };
  }
}
```

```ts
// src/features/samples/samples.rules.test.ts
import { describe, expect, it } from "vitest";
import { canArchive, SAMPLE_STATUS } from "./samples.rules";

describe("canArchive", () => {
  it("asks for confirmation on a validated sample", () => {
    expect(canArchive({ cr123_status: SAMPLE_STATUS.validated })).toEqual({ allowed: true, needsConfirmation: true });
  });

  it("refuses an archived sample", () => {
    expect(canArchive({ cr123_status: SAMPLE_STATUS.archived }).allowed).toBe(false);
  });
});
```

The rule in the client is UX (disable, confirm, explain). When it must hold for every
client, Dataverse enforces it too (plug-in or Custom API) — see [`custom-api.md`](custom-api.md).

### Screen filters — a store hook per screen

Filters, search and tabs survive leaving the screen in the filters store, indexed by
business scope. The screen reads them through `useSampleFilters(scope)` and the filter
bar edits them through a local draft. Both are in
[`state.md`](state.md); the list below consumes `filters` as a query key.

### Actions hook — orchestration out of the page

Mutations, rules, confirmation state and success side effects are gathered in one
hook that returns stable callbacks. The page no longer knows how an action works.

```ts
// src/features/samples/use-sample-actions.ts
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Cr123_samples } from "@/generated/models/Cr123_samplesModel";
import { canArchive, SAMPLE_STATUS } from "./samples.rules";
import { useUpdateSampleStatus } from "./samples.queries";

export function useSampleActions() {
  const { mutate: updateStatus, isPending: isArchiving } = useUpdateSampleStatus();
  const [pendingArchive, setPendingArchive] = useState<Cr123_samples | null>(null);

  const archive = useCallback(
    (id: string) =>
      updateStatus(
        { id, status: SAMPLE_STATUS.archived },
        {
          onSuccess: () => {
            setPendingArchive(null);
            toast.success("Sample archived");
          },
        },
      ),
    [updateStatus],
  );

  const requestArchive = useCallback(
    (sample: Cr123_samples) => {
      const decision = canArchive(sample);
      if (!decision.allowed) {
        toast.info(decision.reason);
        return;
      }
      if (decision.needsConfirmation) setPendingArchive(sample);
      else archive(sample.cr123_sampleid);
    },
    [archive],
  );

  const cancelArchive = useCallback(() => setPendingArchive(null), []);
  const confirmArchive = useCallback(() => {
    if (pendingArchive) archive(pendingArchive.cr123_sampleid);
  }, [archive, pendingArchive]);

  return {
    requestArchive,
    pendingArchive,
    confirmArchive,
    cancelArchive,
    isArchiving,
  };
}
```

(`useUpdateSampleStatus` follows the mutation pattern of [`data.md`](data.md): `mutationKey`, `meta.errorMessage`, one cache
strategy. TanStack's `mutate` is stable, so it is a safe dependency.)

### Presentational components — props in, events out

No query, no mutation, no service, no rule: they render what they receive and report
what the user did.

```tsx
// src/features/samples/archive-sample-dialog.tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";

type Props = {
  sampleName: string | null;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ArchiveSampleDialog({ sampleName, isPending, onConfirm, onCancel }: Props) {
  return (
    <AlertDialog open={sampleName !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive “{sampleName}”?</AlertDialogTitle>
          <AlertDialogDescription>A validated sample can't be edited once archived.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={isPending} onClick={onConfirm}>
            {isPending ? "Archiving…" : "Archive"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

Small *containers* may own one hook for one need — a filter bar reads the filters
store (`SampleFiltersBar`, [`state.md`](state.md)), a list reads its query. They
still hold no business rule and call no service.

`SampleList` (the shared `DataTable` bound to `useSamples`) is shown in
[`data.md`](data.md); `SearchInput`,
`FieldGroup` and `DataTable` in [`components.md`](components.md).

### Page — layout only

```tsx
// src/app/pages/samples.tsx
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorZone } from "@/shared/ui/error-zone";
import { SampleFiltersBar } from "@/features/samples/sample-filters-bar";
import { SampleList } from "@/features/samples/sample-list";
import { ArchiveSampleDialog } from "@/features/samples/archive-sample-dialog";
import { useSampleActions } from "@/features/samples/use-sample-actions";
import { sampleDetailPath } from "@/shared/lib/routes";

// One filter set per business scope: this list is unscoped; a folder screen passes its folderId.
const SCOPE = "all";

export default function SamplesPage() {
  const navigate = useNavigate();
  const actions = useSampleActions();
  const openSample = useCallback((id: string) => navigate(sampleDetailPath(id)), [navigate]);

  return (
    <main className="space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Samples</h1>
      <SampleFiltersBar scope={SCOPE} />
      <ErrorZone name="samples-list">
        <SampleList scope={SCOPE} onOpen={openSample} onArchive={actions.requestArchive} />
      </ErrorZone>
      <ArchiveSampleDialog
        sampleName={actions.pendingArchive?.cr123_name ?? null}
        isPending={actions.isArchiving}
        onConfirm={actions.confirmArchive}
        onCancel={actions.cancelArchive}
      />
    </main>
  );
}
```

```ts
// src/shared/lib/routes.ts — paths as typed helpers, relative to the router basename
export const ROUTES = {
  samples: "/samples",
  sampleDetail: "/samples/:id",
} as const;

export function sampleDetailPath(id: string): string {
  return `/samples/${encodeURIComponent(id)}`;
}
```

## Enforce the layers in lint

Add to the template's flat config (`eslint.config.js`, which already uses
typescript-eslint). The rules turn the layer table above into build errors;
`allowTypeImports` keeps `import type` of generated row types legal in rendering code.

```js
// eslint.layers.js
const RULE = "@typescript-eslint/no-restricted-imports";
const NO_SDK_INTERNALS = { group: ["**/.power/*"], message: "Never import Power Apps SDK internals." };
const NO_GENERATED_VALUES = {
  group: ["@/generated/*", "**/generated/*"],
  allowTypeImports: true,
  message: "Rendering code never calls generated code: go through a Query or actions hook.",
};
const NO_SERVICES = {
  group: ["**/*.service", "@/shared/dataverse/*"],
  message: "Only queries and services call a service: use a Query or actions hook.",
};
const NO_SERVICE_VALUES = { ...NO_SERVICES, allowTypeImports: true, message: "Stores never call services." };
const NO_RADIX = { group: ["@radix-ui/*"], message: "Use the primitives from @/shared/ui." };
// Files of the same feature import each other with "./", so "@/features/…" is always another feature.
const FEATURE_BOUNDARY = {
  group: ["@/app/*", "@/features/*", "../*"],
  message: "A feature imports only itself (./) and @/shared: promote shared code to shared/.",
};
const SHARED_BOUNDARY = { group: ["@/app/*", "@/features/*"], message: "shared/ knows no feature and no page." };
const NO_REACT = { name: "react", message: "Services, rules and shared/lib stay framework-free." };

const restrict = (files, patterns, options = {}) => ({
  files,
  ignores: options.ignores ?? [],
  rules: { [RULE]: ["error", { patterns: [NO_SDK_INTERNALS, ...patterns], paths: options.paths ?? [] }] },
});

// For a given file the last matching entry wins, so each one lists all its restrictions.
export const layerRules = [
  restrict(["src/app/**/*.tsx"], [NO_GENERATED_VALUES, NO_SERVICES, NO_RADIX]),

  restrict(["src/features/**/*.ts"], [FEATURE_BOUNDARY]),
  restrict(["src/features/**/*.tsx"], [FEATURE_BOUNDARY, NO_GENERATED_VALUES, NO_SERVICES, NO_RADIX], {
    ignores: ["**/*.test.tsx"],
  }),
  // Stores hold client state only: no data access.
  restrict(["src/features/**/*-store.ts"], [FEATURE_BOUNDARY, NO_GENERATED_VALUES, NO_SERVICE_VALUES]),
  restrict(["src/features/**/*.{service,rules,mappers,fetchxml}.ts"], [FEATURE_BOUNDARY], { paths: [NO_REACT] }),

  restrict(["src/shared/**/*.{ts,tsx}"], [SHARED_BOUNDARY]),
  // Primitives may wrap Radix but never touch data.
  restrict(["src/shared/ui/**/*.tsx"], [SHARED_BOUNDARY, NO_GENERATED_VALUES, NO_SERVICES]),
  restrict(["src/shared/stores/**/*.ts"], [SHARED_BOUNDARY, NO_GENERATED_VALUES, NO_SERVICE_VALUES]),
  restrict(["src/shared/lib/**/*.ts", "src/shared/dataverse/**/*.ts"], [SHARED_BOUNDARY], { paths: [NO_REACT] }),
];
```

```js
// eslint.config.js — wiring
import { layerRules } from "./eslint.layers.js";

export default [
  // …template config…
  ...layerRules,
];
```

These rules also stop a feature from importing another one, and `shared/` from importing
a feature. Whether shared code belongs in `shared/` stays a review question
([`review.md`](review.md)).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| **A page holding mutations, confirmation state, rules and toasts** (200+ lines). | `use<Feature>Actions` returning stable callbacks; the page lays out. |
| **A business rule coded in a page or JSX condition.** | `<feature>.rules.ts`, pure and unit-tested, called by a hook. |
| **A component or handler calling a service** (`xxxService.list()` in `onClick`). | Query hook, or `fetchQuery(xxxOptions(...))` inside a feature hook. |
| **A dialog with many `useState`, several modes and hand-written validation.** | `use<X>Form` (React Hook Form + Zod), one component per mode. |
| **Several components in one 300+ line file.** | One component per file. |
| **A feature importing another feature's files**, or a shared piece left inside one feature. | Promote it to `shared/ui/`, `shared/hooks/` or `shared/lib/`. |
| **Folders by technical type** (`features/forms/`, `features/modals/`). | One folder per feature. |
| Feature component importing `@radix-ui/react-dropdown-menu` | `@/shared/ui/dropdown-menu` |
