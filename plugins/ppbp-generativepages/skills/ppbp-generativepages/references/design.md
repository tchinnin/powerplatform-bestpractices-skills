# Design: branding, host consistency, mockups

The official `model-apps:genpage` skill owns the stack (React, TypeScript, Fluent UI v9),
the page model, the runtime and the deployment. This file only covers how to express a
brand within that stack. General design-helper skills (`ui-ux-pro-max`, `frontend-design`)
may help with layouts and previews, but they don't know Power Platform: rebuild what they
emit with Fluent UI v9 components.

## Core principle: brand *through* the Fluent v9 theme — not a second library

This is the **opposite** of a Code App. A Code App may pick any UI library and feed
tokens into it; a generative page may not. It runs **inside a model-driven app** whose
chrome, navigation, and controls are Fluent UI v9, and the page must look native to
that host. So custom branding is applied by **theming Fluent v9**, never by bolting
another library on top or hard-coding values:

- **Consume Fluent design tokens, never literals.** Read colours, spacing, radii and
  type from Fluent's `tokens` (e.g. `tokens.colorBrandBackground`,
  `tokens.spacingHorizontalM`) inside `makeStyles`. A token automatically tracks the
  active light/dark theme; a hard-coded hex does not. (The official skill owns the
  `makeStyles` + `tokens` authoring rules — follow them.)
- **Brand by overriding the theme tokens, not by adding a provider.** The host already
  supplies the `FluentProvider` at the root — the official skill **forbids adding a
  second one** (and forbids `createTheme` / `mergeThemes` / `useTheme`). To apply a
  company brand, generate a `BrandVariants` ramp from `guidelines.md`, build
  `createLightTheme` / `createDarkTheme` objects, and feed them through the genpage
  theme-override mechanism the official skill documents (the `themeToVars` pattern) —
  not a new provider.
- **Do not introduce a second UI library** (Material, Mantine, Tailwind component
  kits, Bootstrap) to chase a look. It fragments the page from its host and bloats it.
- **One source of truth.** `guidelines.md` is the human-readable spec; the Fluent
  brand theme is its translation. When the guideline changes, change the ramp, not
  individual components.

## Consistency with the model-driven host (non-negotiable)

A generative page is a guest in the model-driven app. Branding must **harmonise** with
that host, not fight it:

- **Honour the host's light/dark mode** — build both `createLightTheme` and
  `createDarkTheme` from the same brand ramp so the page follows the user's theme,
  applied via the official skill's `themeToVars` pattern rather than a provider swap.
- **Keep Fluent's structure** — its control sizing, focus states, and spacing rhythm —
  so the page feels like part of the app, not an embedded micro-site. Tune the brand
  ramp and accent, not the fundamentals of how Fluent looks and behaves.
- **Restrained accent.** Apply your brand mainly to primary actions and accents; let
  neutrals and surfaces stay close to Fluent defaults so the page blends with the host.
  Prefer simply inheriting the host theme; introduce a custom ramp only when the
  guideline genuinely demands a brand accent.

`BrandVariants` ramp generation and light/dark brand-theme building — and how they
plug into the official `themeToVars` mechanism without a second provider — live in
[`theming.md`](theming.md). Load it before
writing any theming code, and load the official skill's `rules.md` for the
`themeToVars` pattern itself (it isn't restated here).

## The shared design spec

Generative Pages and Code Apps follow **one design spec** (`guidelines.md`): the same
palette, type scale and spacing rules. Its skeleton is in `ppbp-codeapps`. Logos, icons and
fonts are shared too.

## HTML previews are design artifacts, not the page

HTML previews are **mockups** — a visual
contract to implement against, never shipped. Re-implement each as a Fluent UI v9
`.tsx` page styled from the brand theme. Make previews **look Fluent-native** (Fluent
spacing, control shapes, type scale) so they read as a realistic model-driven page,
not a generic web design that can't be built within the stack.

**Previews are point-in-time references, not synced artifacts.** A preview captures the
intended UX/UI *at the moment it was created*. As the page iterates, the real `.tsx`
will legitimately diverge — that is expected. Keeping previews in lockstep with the
code is neither required nor recommended.

**Diverge in the details, not in the principles.** Diverging from the exact markup is
fine; what must stay aligned are the core UX/UI principles the preview embodies —
visual hierarchy, layout language, spacing rhythm, branding, and host-consistent
interaction patterns. For a **major new page**, a developer *may* add a fresh preview
to agree on the look before building — a new design milestone, not an obligation to
retrofit previews for existing pages.

## Workflow

1. Write/refresh the shared `guidelines.md` (palette, type scale, spacing).
2. Optionally generate a Fluent-native HTML preview to agree on the look before coding.
3. If branding beyond the host theme is needed, translate `guidelines.md` into a
   Fluent **brand theme** — a `BrandVariants` ramp plus `createLightTheme` /
   `createDarkTheme` — and apply it via the official `themeToVars` pattern (no new
   `FluentProvider`). Otherwise simply inherit the host theme.
4. Build the page as Fluent UI v9 components consuming Fluent `tokens` — following the
   design intent of the preview (diverge in details, honour the core principles).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Adding a second UI library (Material, Mantine, Tailwind kit) to match a brand. | Theme Fluent UI v9 from a `BrandVariants` ramp; it is the only UI layer. |
| Hard-coding hex colours / px sizes in `makeStyles` or JSX — drift from the guideline and breaks light/dark. | Read Fluent `tokens` (`tokens.colorBrandBackground`, `tokens.spacingHorizontalM`). |
| Wrapping the page in a new `<FluentProvider theme={brand}>`, or using `createTheme` / `mergeThemes` / `useTheme`. | The host provides the root provider — the official skill forbids these. Apply the brand ramp via its `themeToVars` pattern. |
| Building only a light theme, so the page clashes when the host is in dark mode. | Build light *and* dark themes from the same ramp; follow the host mode. |
| Branding so heavily the page no longer looks like part of the model-driven app. | Apply brand to accents/primary actions; keep Fluent neutrals, sizing and structure. |
| A separate design spec for Generative Pages. | Reuse the one shared with Code Apps. |
| Shipping or importing HTML previews as the page. | Treat HTML as a mockup; re-implement as a themed Fluent `.tsx` page. |
| Retrofitting old previews to match shipped code, or treating preview/code drift as a defect. | Leave previews as point-in-time references; add a new preview only for a major new page. |
