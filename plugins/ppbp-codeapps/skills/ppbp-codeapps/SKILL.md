---
name: ppbp-codeapps
description: >
  Load before creating, editing, reviewing or publishing a Power Apps Code App
  (power.config.json, src/generated/): architecture, state, routing, Dataverse calls,
  components, errors, theming, tooling.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "3.0.0"
---

# Power Apps Code Apps

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Never edit `src/generated/` by hand**; regenerate it with the official data-source procedure. The edit is lost at the next generation and the code stops matching the real schema.
2. **Let Dataverse filter, sort, count and aggregate; fetch one bounded page per call.** Looping over pages in the browser overloads Dataverse and has to be rewritten as data grows.
3. **Never leave data half-written or duplicated.** Propose a Custom API when one user action makes several writes, or a write guarded by a business rule; enforce uniqueness with an alternate key, never find-then-create. Separate browser writes fail halfway, and two users at the same time create duplicates.
4. **Every call goes through a service and TanStack Query, never from a component.** Errors, cache and load can't be controlled call by call, and adding this layer later means rewriting the screens.
5. **Escape every value placed in an OData filter or FetchXML**, with the shared helpers. Raw input changes the query.
6. **No secret in the app, no hard-coded environment URL or ID.** The whole bundle is public, `VITE_*` included, and a hard-coded value breaks in the next environment.
7. **Keep the template's basename block in `router.tsx`; no absolute internal URL.** It works locally and breaks inside the Power Apps host.
8. **Keep `docs/<app-name>/dataverse-calls.md` up to date**, created with the first Dataverse call and updated in the same change as the code. It is the only view of the load the app puts on Dataverse.
9. **An HTML mockup is not the app.** Rebuild it as React components; shipping or importing it means starting again.
10. **Publish as a service principal without `--solution-id`** (`pa app push`): the app is already in its solution, and the option fails with a 403 `checkAccess`.

## Defaults

A project may change these choices.

- **Project:** Git repository; one project per app, with its own `package.json`, alone or in a monorepo; official `starter` template; its React version; ESM packages; one root `.env.<stage>` file per environment, without secrets.
- **Layers:** UI renders, logic decides, services fetch.
- **`src/` of a new app:** `app/` (pages, routes, providers) → `features/` (one folder per feature) → `shared/` (knows no feature), plus `generated/`. Imports only go that way. Apps in a monorepo may also import shared workspace packages. Existing apps keep their structure.
- **State:** server data in TanStack Query, screen identity in the route, forms in React Hook Form + Zod, shared or lasting client state in Zustand, the only client-state library.
- **Components:** search, extend, promote, then create. Every async view shows loading, error, empty and no-results through the shared `DataTable` / `AsyncState`.
- **Errors:** classified by code, shown once, logged once. `null` means "not found" and nothing else.
- **Design:** any UX/UI guideline, through one token layer; accessible library, WCAG AA.
- **Tooling:** strict TypeScript, ESLint with layer boundaries, Prettier, Vitest; no chunk over 500 kB.

## Read before you act

| Before you… | Read |
|---|---|
| create a page, feature, hook or folder, or split a file | `references/architecture.md` |
| read or write Dataverse or a connector | `references/data.md` |
| write FetchXML, `$expand`, an aggregate or a count over 5,000 rows | `references/fetchxml.md` |
| call or propose a Custom API, or send several writes | `references/custom-api.md` |
| create or update `dataverse-calls.md` | `references/call-map.md` |
| build a table, list, form, dialog or input | `references/components.md` |
| add a filter, selection, preference or store | `references/state.md` |
| add a route, a link or a deep link | `references/routing.md` |
| handle, show or log an error | `references/errors.md` |
| write an effect, a hook, a type or a test | `references/react.md` |
| apply a brand, a theme or a mockup | `references/design.md` |
| scaffold, add a dependency, set up tooling, shrink the bundle or publish | `references/setup.md` |
| review an app or a PR (read-only) | `references/review.md` |

## Boundaries

- Scaffold, authentication, data sources, deployment → official `code-apps-preview:create-code-app` and `add-*` skills. Follow them for every procedure; if they are missing, recommend installing them. The rules above hold without them.
- Custom API design and plug-ins → `ppbp-dv-custom-api`, `ppbp-dv-plugins-overview`
- Tables, columns, alternate keys → `ppbp-dv-tables`, `ppbp-dv-columns`
- Solutions and environments → `ppbp-alm-solutions`
- Generative Pages in model-driven apps → `ppbp-genpages-overview`
