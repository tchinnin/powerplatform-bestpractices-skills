# Setup: scaffolding, tooling, bundle, publishing

`code-apps-preview:create-code-app` owns the scaffold, init, authentication and deploy
procedure, and which CLI runs each step. Follow it for every command.

## Scaffolding and dependencies

1. **Scaffold from the `starter` template, not `vite`.** Team convention: in the
   official scaffold step, use Microsoft's `templates/starter` (same
   `microsoft/PowerAppsCodeApps` repo, same procedure) in place of `templates/vite`.
   It ships the team's standard stack — shadcn/ui (Radix), Tailwind, React Router,
   TanStack Query/Table, sonner — and a router already wired for the Power Apps host.
   Every other step follows the official skill unchanged.
2. **Keep Zustand as the only client-state library.** `starter` ships `zustand`; it
   is the home of shared and cross-screen client state (when and how:
   [`state.md`](state.md)). Never add Redux, Jotai, Valtio, MobX or a second
   state library.
3. **Match the template's React version — never pin a different major.** Before
   adding or upgrading a dependency, read the version in the scaffolded
   `package.json` and check the dependency's peer requirements against it.
4. **Prefer ESM packages.** Vite's bundler fails on CommonJS-only packages; use an
   ESM alternative.
5. **Externalise environment-specific values via `import.meta.env`.** Never
   hard-code environment IDs or URLs. Everything in the bundle — including every
   `VITE_*` variable — is public: no secret, key or token in a Code App.
6. **Run every CLI command exactly as the official skill shows it**, including how it
   resolves the CLI binary. Do not invent bare invocations or flags.

Work in a Git repository as soon as a coding agent edits the app: every change can then
be reviewed and undone. A common way to describe environments is one `.env.<stage>`
file per environment at the project root (`.env.dev`, `.env.uat`, `.env.prod`), with
its URL and tenant and no secret.

## Tooling baseline — set it up before the first feature

The `starter` template's tooling is a starting point, not the standard. Apply this
baseline right after scaffolding; the complete files are below.

| Area | Baseline | Why |
|---|---|---|
| TypeScript | `strict` + `noUncheckedIndexedAccess` | Forces guards instead of `!` on indexed access |
| ESLint — hooks | `eslint-plugin-react-hooks` **v7+**, flat `recommended` (the template ships v5) | Compiler-era rules (`refs`, `set-state-in-effect`, `purity`…) |
| ESLint — a11y | `eslint-plugin-jsx-a11y` (`flatConfigs.recommended`) | Catches clickable divs, missing labels and roles |
| ESLint — Query | `@tanstack/eslint-plugin-query` (`flat/recommended`) | Exhaustive keys, stable client, no rest destructuring |
| ESLint — layers | `@typescript-eslint/no-restricted-imports` per folder | Enforces UI ⇄ logic isolation ([`architecture.md`](architecture.md)) |
| ESLint — misc | `ecmaVersion: "latest"`, `no-non-null-assertion`, `no-console` (except the logging sink) | Modern syntax; no `!`; one logging path |
| Formatting | Prettier + `prettier-plugin-tailwindcss` + `eslint-config-prettier` | Consistent style and class order; never discussed in review |
| Tests | Vitest + React Testing Library + jsdom | Behaviour tests with the service files mocked |
| Devtools | `@tanstack/react-query-devtools`, lazy, development only | Inspect cache and keys without shipping it |
| Libraries | `react-error-boundary`, `react-hook-form` + `zod` | Zone boundaries and forms ([`errors.md`](errors.md), [`components.md`](components.md)) |

`src/generated/` and `.power/` are excluded from lint and formatting — never edited.

## Bundle budget

The bundle loads inside the Power Apps host at every launch. **No chunk may exceed
Vite's 500 kB warning** — treat it as a failure. Analyse with
`rollup-plugin-visualizer` (`npm run analyze`) whenever a dependency is added, then
split in this order: lazy routes, lazy heavy widgets (charts, editors, exports),
`manualChunks` for large shared libraries, per-component imports for UI libraries
(with Fluent UI v9, import components by name, never a whole barrel). Configuration
is below.

## Publishing with a service principal

When a pipeline publishes the app as a service principal, the app is already in its
solution: run `pa app push` **without** `--solution-id`. With it, the push fails with a
403 on `checkAccess`. The rest of the procedure is in Microsoft's
[Use a service principal](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/use-service-principal).

| Wrong | Correct |
|---|---|
| `pa app push --non-interactive --solution-id <id>` as a service principal | `pa app push --non-interactive` |

## Baseline files

Apply right after scaffolding from the `starter` template, before the first feature.
Every block is a complete file or a complete addition to a template file. Check the
installed versions against the template's React and ESLint versions before
installing (`npm view <package> peerDependencies`).

### Dependencies

```bash
npm install react-error-boundary react-hook-form @hookform/resolvers zod
npm install -D eslint-plugin-react-hooks@latest eslint-plugin-jsx-a11y @tanstack/eslint-plugin-query \
  @tanstack/react-query-devtools prettier prettier-plugin-tailwindcss eslint-config-prettier \
  rollup-plugin-visualizer vitest @testing-library/react @testing-library/jest-dom jsdom
```

`zustand` comes with the template — keep it.

### TypeScript — stricter than the template

Add to `compilerOptions` in `tsconfig.app.json`:

```json
{
  "compilerOptions": {
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

`noUncheckedIndexedAccess` turns `array[i]` and `record[key]` into `T | undefined`:
the compiler then demands guards instead of `!`.

### ESLint — hooks v7, a11y, Query, layers, Prettier last

```js
// eslint.config.js
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import jsxA11y from "eslint-plugin-jsx-a11y";
import pluginQuery from "@tanstack/eslint-plugin-query";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import { layerRules } from "./eslint.layers.js";

export default defineConfig([
  globalIgnores(["dist", "src/generated", ".power"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.strict,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
      pluginQuery.configs["flat/recommended"],
    ],
    languageOptions: {
      ecmaVersion: "latest",
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-console": "error",
    },
  },
  {
    // The single logging sink (errors.md) is the only console user.
    files: ["src/shared/lib/report-error.ts"],
    rules: { "no-console": "off" },
  },
  ...layerRules,
  prettier,
]);
```

`eslint.layers.js` (import boundaries per layer) is in
[`architecture.md`](architecture.md).

### Prettier

`.prettierrc.json`:

```json
{
  "semi": false,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 120,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

`.prettierignore`:

```text
dist
src/generated
.power
```

Choose `semi` once per project (match the template) and let Prettier enforce it —
style is never discussed in review.

### Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc -b",
    "test": "vitest run",
    "analyze": "ANALYZE=1 vite build"
  }
}
```

`npm run lint`, `npm run format:check`, `npm run test` and `npm run build` are green
before every commit.

### Bundle — budget, analysis, splitting

The bundle loads inside the Power Apps host on every launch. Budget: **no chunk over
Vite's 500 kB warning**, treated as a failure, not a hint.

```ts
// vite.config.ts — the template's config with the additions (keep its plugins and imports)
import { defineConfig } from "vite";
import { visualizer } from "rollup-plugin-visualizer";

const analyze = process.env.ANALYZE === "1";

export default defineConfig({
  plugins: [
    // …template plugins…
    analyze && visualizer({ open: true, gzipSize: true, filename: "dist/stats.html" }),
  ],
  build: {
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["recharts"],
          tables: ["@tanstack/react-table"],
        },
      },
    },
  },
});
```

Order of levers:

1. **Lazy routes** (`lazy` on every route) — each page in its own chunk.
2. **Lazy heavy widgets** (charts, editors, spreadsheet export) with `React.lazy`
   inside the page that needs them.
3. **`manualChunks`** for large libraries shared by several lazy chunks.
4. **Tree-shake UI libraries**: import components individually. With Fluent UI v9,
   import from `@fluentui/react-components` by name — never a whole barrel.

Run `npm run analyze` whenever a dependency is added; the treemap shows what to split.

### Devtools

React Query Devtools are loaded lazily and only in development — the provider in
[`data.md`](data.md) does exactly that.

### Vitest

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["./src/app/test-setup.ts"],
    },
  }),
);
```

```ts
// src/app/test-setup.ts
import "@testing-library/jest-dom/vitest";
```

Once the app has stores, this file also resets every store before each test
([`state.md`](state.md)).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Scaffolding from `templates/vite` or `npm create vite` — loses the standard stack and the host-aware router. | Official scaffold procedure with `templates/starter`. |
| Adding a second state library (Redux, Jotai, Valtio, MobX…) next to Zustand. | Zustand for client state, TanStack Query for server state. |
| Pinning React to a version that differs from the scaffolded template. | Use the version the template ships; verify new deps against it. |
| Importing CommonJS-only packages. | Prefer ESM packages or an ESM fork. |
| Keeping the template's lint setup (react-hooks v5, `ecmaVersion: 2020`, no a11y, no Query plugin) and no Prettier. | Apply the tooling baseline before the first feature. |
| Leaving `noUncheckedIndexedAccess` off and silencing the compiler with `!`. | Enable it; guard instead. |
| Shipping a 500 kB+ main chunk. | Analyse, then lazy-load and split. |
| Importing a UI library's full barrel. | Import components individually. |
