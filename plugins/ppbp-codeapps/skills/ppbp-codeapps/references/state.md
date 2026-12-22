# State: where it lives, Zustand stores

## Where state lives — decision tree

Take the **first** answer that matches:

| # | The state… | Goes to | Example |
|---|---|---|---|
| 1 | comes from Dataverse or a connector | **TanStack Query** ([`data.md`](data.md)) | rows, counts, reference data, current user |
| 2 | identifies the screen or the record shown | **Route path params** (`/folders/:folderId/samples`) | folder id, record id |
| 3 | is a value being edited in a form | **React Hook Form + Zod** ([`components.md`](components.md)) | field values, validation |
| 4 | is used by one component or a short subtree, and may be lost when the screen closes | **`useState` / `useReducer`**, lifted to the closest common parent | dialog open, hover, a draft being typed |
| 5 | changes at runtime **and** is read by distant components (many siblings, layout and page) **or** must survive leaving the screen | **Zustand store** | panel collapsed, display preferences, screen filters, multi-row selection, expanded row |
| 6 | is set once and injected (an instance, a configuration) | **Context** with a stable `value` | the template's theme provider, a client instance |

- **Screen filters, tabs and search live in a store, indexed by business scope**
  (`byScope[folderId]`) — not in `useState` (lost when leaving the screen) and not
  in search params: inside the Power Apps iframe, the app's URL is neither the link
  users share nor kept on reload.
- **Server data never enters a store.** A store holds the ids and filters that feed a
  query key; copying `data` creates a second source of truth that drifts from the cache.
- **Fast-changing input** (keystrokes) stays local; only the committed value — debounced,
  trimmed — is written to the store.
- Zustand is the **only** client-state library. Never add Redux, Jotai, Valtio, MobX or
  a Context-based store.

## Zustand stores — rules

- **One store per domain**, next to the code that owns it: `features/<feature>/<x>-filters-store.ts`
  for a feature, `shared/stores/` for stores that know no feature (`ui-store`,
  `selection-store`) — never one catch-all store.
- `create<State>()((set) => …)` with typed state **and** actions; actions live in the
  store, including resets (`resetSampleFilters(scope)`). Updates are immutable — a new
  `Set` / object, never a mutated one.
- **Components read through hooks exported by the store** (`useSampleFiltersOf(scope)`,
  `useIsSelected(scope, id)`), never `useXStore(...)` with an inline selector, never
  `const { a } = useXStore()`.
- **One selector per primitive value**; a selector that builds an object or an array is
  wrapped in `useShallow`. Each row of a list reads its own boolean
  (`s => s.byScope[scope]?.has(id)`).
- A selection holds **ids**, and changing the filters of a scope clears its selection —
  a bulk action never applies to rows the user can't see.
- `persist` only what must survive: `sessionStorage` for filters, `localStorage` for
  preferences, never selection. Namespaced key (`<app-name>:<store>`), `partialize`
  (values, never actions), and `version` + `migrate` from the first persisted shape.
  Persistence is a convenience: the app works the same when storage is unavailable.
- Outside React (router loaders, plain handlers, tests) use `getState()` / `setState()`.
- Every test starts from `getInitialState()` for every store (reset in the test setup file).

## Complete stores

Zustand is the app's only client-state library (shipped by the `starter` template).
It holds **client state that is shared or must outlive a screen**: UI preferences,
screen filters, multi-row selection. It never holds server data, form values or
state local to one component — see the decision tree above.

```
src/shared/stores/
├── ui-store.ts              # preferences — persisted in localStorage
└── selection-store.ts       # multi-row selection per scope — not persisted
src/features/samples/
└── sample-filters-store.ts  # this feature's filters per business scope — sessionStorage
src/shared/lib/storage.ts    # namespaced storage keys
```

### Namespaced, versioned persistence

The app runs in an iframe: its storage is third-party storage, partitioned by the
host and possibly unavailable (blocked by browser settings). `createJSONStorage`
returns nothing when the storage throws, and `persist` then simply doesn't persist —
the app must work identically with nothing restored. Prefix every key with the app
name so two apps (or two stores) never read each other's data.

```ts
// src/shared/lib/storage.ts
const APP_STORAGE_PREFIX = "samples-app"; // the app's name

export function storageKey(store: string): string {
  return `${APP_STORAGE_PREFIX}:${store}`;
}
```

### UI preferences — `localStorage`

```ts
// src/shared/stores/ui-store.ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { storageKey } from "@/shared/lib/storage";

export type Density = "comfortable" | "compact";

type UiState = {
  sidebarCollapsed: boolean;
  density: Density;
  toggleSidebar: () => void;
  setDensity: (density: Density) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      density: "comfortable",
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setDensity: (density) => set({ density }),
    }),
    {
      name: storageKey("ui"),
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // Persist values only — never actions.
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed, density: state.density }),
      // Bump `version` whenever the persisted shape changes; preferences can start over.
      migrate: () => ({ sidebarCollapsed: false, density: "comfortable" as Density }),
    },
  ),
);

// Derived hooks — components never write inline selectors.
export const useSidebarCollapsed = () => useUiStore((state) => state.sidebarCollapsed);
export const useToggleSidebar = () => useUiStore((state) => state.toggleSidebar);
export const useDensity = () => useUiStore((state) => state.density);
```

### Screen filters per business scope — `sessionStorage`

Filters are indexed by the business context they apply to (a folder, a project, or
`"all"` for an unscoped list), so returning to folder A shows folder A's filters.
The store holds **committed** values only — the search text after debounce, trimmed;
multi-select values sorted — so a filter object can go straight into a query key.

```ts
// src/features/samples/sample-filters-store.ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { storageKey } from "@/shared/lib/storage";
import type { SampleFilters } from "./samples.service";

export const DEFAULT_SAMPLE_FILTERS: SampleFilters = { search: "", status: null };

type SampleFiltersState = {
  byScope: Record<string, SampleFilters>;
  setSampleFilters: (scope: string, patch: Partial<SampleFilters>) => void;
  resetSampleFilters: (scope: string) => void;
};

export const useSampleFiltersStore = create<SampleFiltersState>()(
  persist(
    (set) => ({
      byScope: {},
      setSampleFilters: (scope, patch) =>
        set((state) => ({
          byScope: {
            ...state.byScope,
            [scope]: { ...(state.byScope[scope] ?? DEFAULT_SAMPLE_FILTERS), ...patch },
          },
        })),
      resetSampleFilters: (scope) =>
        set((state) => ({ byScope: { ...state.byScope, [scope]: DEFAULT_SAMPLE_FILTERS } })),
    }),
    {
      name: storageKey("sample-filters"),
      storage: createJSONStorage(() => sessionStorage),
      version: 1,
      partialize: (state) => ({ byScope: state.byScope }),
      migrate: () => ({ byScope: {} }),
    },
  ),
);

// Returns the stored object itself (stable reference) — no useShallow needed.
export const useSampleFiltersOf = (scope: string) =>
  useSampleFiltersStore((state) => state.byScope[scope] ?? DEFAULT_SAMPLE_FILTERS);
export const useSetSampleFilters = () => useSampleFiltersStore((state) => state.setSampleFilters);
export const useResetSampleFilters = () => useSampleFiltersStore((state) => state.resetSampleFilters);
```

Another feature's filters = its own store in its own folder. Keep it typed; no generic
`Record<string, unknown>` bag.

### Multi-row selection — not persisted

Selection holds **ids**, never rows (rows stay in the Query cache). Each row reads a
boolean for itself, so toggling one checkbox re-renders one row.

```ts
// src/shared/stores/selection-store.ts
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

const EMPTY: ReadonlySet<string> = new Set();

type SelectionState = {
  byScope: Record<string, ReadonlySet<string>>;
  toggle: (scope: string, id: string) => void;
  selectMany: (scope: string, ids: readonly string[]) => void;
  clear: (scope: string) => void;
};

export const useSelectionStore = create<SelectionState>()((set) => ({
  byScope: {},
  toggle: (scope, id) =>
    set((state) => {
      // Always a new Set: mutating the existing one would not notify subscribers.
      const next = new Set(state.byScope[scope] ?? EMPTY);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { byScope: { ...state.byScope, [scope]: next } };
    }),
  selectMany: (scope, ids) => set((state) => ({ byScope: { ...state.byScope, [scope]: new Set(ids) } })),
  clear: (scope) => set((state) => ({ byScope: { ...state.byScope, [scope]: EMPTY } })),
}));

// One primitive per selector…
export const useIsSelected = (scope: string, id: string) =>
  useSelectionStore((state) => (state.byScope[scope] ?? EMPTY).has(id));
export const useSelectedCount = (scope: string) =>
  useSelectionStore((state) => (state.byScope[scope] ?? EMPTY).size);
// …or useShallow when the selector builds an array or an object.
export const useSelectedIds = (scope: string) =>
  useSelectionStore(useShallow((state) => [...(state.byScope[scope] ?? EMPTY)]));
export const useSelectionActions = () =>
  useSelectionStore(useShallow((state) => ({ toggle: state.toggle, selectMany: state.selectMany, clear: state.clear })));
```

```tsx
// src/features/samples/select-sample-cell.tsx
import { Checkbox } from "@/shared/ui/checkbox";
import { useIsSelected, useSelectionActions } from "@/shared/stores/selection-store";

export function SelectSampleCell({ scope, id, name }: { scope: string; id: string; name: string }) {
  const selected = useIsSelected(scope, id);
  const { toggle } = useSelectionActions();
  return <Checkbox checked={selected} onCheckedChange={() => toggle(scope, id)} aria-label={`Select ${name}`} />;
}
```

### Feature hook — filters + selection, one API for the screen

Changing the filters clears the scope's selection: a bulk action must never apply to
rows the user can no longer see.

```ts
// src/features/samples/use-sample-filters.ts
import { useCallback } from "react";
import type { SampleFilters } from "./samples.service";
import { useResetSampleFilters, useSampleFiltersOf, useSetSampleFilters } from "./sample-filters-store";
import { useSelectionActions } from "@/shared/stores/selection-store";

export function useSampleFilters(scope: string) {
  const filters = useSampleFiltersOf(scope);
  const setSampleFilters = useSetSampleFilters();
  const resetSampleFilters = useResetSampleFilters();
  const { clear } = useSelectionActions();

  const setFilters = useCallback(
    (patch: Partial<SampleFilters>) => {
      setSampleFilters(scope, patch);
      clear(scope);
    },
    [scope, setSampleFilters, clear],
  );

  const clearFilters = useCallback(() => {
    resetSampleFilters(scope);
    clear(scope);
  }, [scope, resetSampleFilters, clear]);

  return {
    filters, // committed and normalised: usable as is in a query key
    hasFilters: filters.search !== "" || filters.status !== null,
    setFilters,
    clearFilters,
  };
}
```

### Fast input: local draft, committed to the store after a pause

Keystrokes stay in local state; only the debounced, trimmed value reaches the store
(and therefore the query key and `sessionStorage`). When the store value changes from
elsewhere — "Clear filters", another screen — the draft follows, using React's
"adjust state when a prop changes" pattern (a conditional `setState` during render,
accepted by the react-hooks rules).

```ts
// src/shared/hooks/use-committed-draft.ts
import { useEffect, useState } from "react";

export function useCommittedDraft(committed: string, commit: (value: string) => void, delayMs = 300) {
  const [draft, setDraft] = useState(committed);
  const [lastCommitted, setLastCommitted] = useState(committed);

  if (committed !== lastCommitted) {
    setLastCommitted(committed);
    // Only an external change overwrites what the user is typing.
    if (draft.trim() !== committed) setDraft(committed);
  }

  useEffect(() => {
    const value = draft.trim();
    if (value === committed) return;
    const timer = setTimeout(() => commit(value), delayMs);
    return () => clearTimeout(timer);
  }, [draft, committed, commit, delayMs]);

  return [draft, setDraft] as const;
}
```

```tsx
// src/features/samples/sample-filters-bar.tsx
import { useCallback } from "react";
import { FieldGroup } from "@/shared/ui/field-group";
import { SearchInput } from "@/shared/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { useCommittedDraft } from "@/shared/hooks/use-committed-draft";
import { SAMPLE_STATUS_OPTIONS } from "./samples.rules";
import { useSampleFilters } from "./use-sample-filters";

const ALL = "all";

export function SampleFiltersBar({ scope }: { scope: string }) {
  const { filters, setFilters } = useSampleFilters(scope);
  const commitSearch = useCallback((search: string) => setFilters({ search }), [setFilters]);
  const [search, setSearch] = useCommittedDraft(filters.search, commitSearch);

  return (
    <div className="flex flex-wrap items-end gap-4">
      <FieldGroup label="Search" htmlFor="sample-search">
        <SearchInput id="sample-search" value={search} onValueChange={setSearch} placeholder="Sample name" />
      </FieldGroup>
      <FieldGroup label="Status" htmlFor="sample-status">
        <Select
          value={filters.status === null ? ALL : String(filters.status)}
          onValueChange={(value) => setFilters({ status: value === ALL ? null : Number(value) })}
        >
          <SelectTrigger id="sample-status" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {SAMPLE_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldGroup>
    </div>
  );
}
```

### Outside React — loaders, handlers

```tsx
// src/app/router.tsx (excerpt — keep the template's basename block above it)
import type { RouteObject } from "react-router-dom";
import { queryClient } from "@/app/providers/query-client";
import { sampleListOptions } from "@/features/samples/samples.queries";
import { DEFAULT_SAMPLE_FILTERS, useSampleFiltersStore } from "@/features/samples/sample-filters-store";

export const samplesRoute: RouteObject = {
  path: "samples",
  // Warm the cache with the filters the user left on this screen.
  loader: () =>
    queryClient.ensureInfiniteQueryData(
      sampleListOptions(useSampleFiltersStore.getState().byScope.all ?? DEFAULT_SAMPLE_FILTERS),
    ),
  lazy: async () => ({ Component: (await import("@/app/pages/samples")).default }),
};
```

`getState()` / `setState()` are for code outside components (loaders, plain handlers,
tests). Components always go through the exported hooks.

### Tests — every store reset before every test

```ts
// src/app/test-setup.ts
import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import { useSampleFiltersStore } from "@/features/samples/sample-filters-store";
import { useSelectionStore } from "@/shared/stores/selection-store";
import { useUiStore } from "@/shared/stores/ui-store";

beforeEach(() => {
  // getInitialState() keeps the actions; setState({}, true) would erase them.
  useUiStore.setState(useUiStore.getInitialState(), true);
  useSampleFiltersStore.setState(useSampleFiltersStore.getInitialState(), true);
  useSelectionStore.setState(useSelectionStore.getInitialState(), true);
  localStorage.clear();
  sessionStorage.clear();
});
```

Add every new store to this list in the same change.

```ts
// src/shared/stores/selection-store.test.ts
import { describe, expect, it } from "vitest";
import { useSelectionStore } from "./selection-store";

describe("selection store", () => {
  it("toggles an id with a new Set", () => {
    const before = useSelectionStore.getState().byScope.all;
    useSelectionStore.getState().toggle("all", "a");
    const after = useSelectionStore.getState().byScope.all;
    expect(after?.has("a")).toBe(true);
    expect(after).not.toBe(before);
  });
});
```

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| **Screen filters, tab or search in `useState`, or in search params.** | The feature's filters store, indexed by business scope, behind a `use<Screen>Filters(scope)` hook. |
| **Server data copied into a store** (`set({ rows: data })`). | Query only; the store holds ids and filters. |
| **Whole-store subscriptions or inline selectors** (`const { a } = useStore()`, `useStore(s => ({ … }))` without `useShallow`). | Exported hooks, one primitive per selector, `useShallow` for objects / arrays. |
| **Every keystroke written to a store.** | Local draft, committed after debounce (`useCommittedDraft`). |
| **`persist` without namespace, `version` or `partialize`**, or a persisted selection. | `storageKey(...)`, `version` + `migrate`, `partialize`; selection never persisted. |
| **A catch-all store, or a second state library** (Redux, Jotai, Context store). | One Zustand store per domain. |
| `useSampleFiltersStore((s) => s.byScope[scope])` written inside a component | `useSampleFiltersOf(scope)` exported by the store |
| `state.selected.add(id); set({ selected: state.selected })` | `new Set(...)` in the action |
| One `app-store.ts` holding UI, filters, selection and the current record | One store per domain; the current record id stays in the route |
| Tests depending on a previous test's store state | Reset every store in `src/app/test-setup.ts` |
