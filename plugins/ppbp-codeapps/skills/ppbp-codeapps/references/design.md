# Design: UX/UI guidelines, tokens, theming, previews

No official Microsoft skill covers UX/UI guidelines in Code Apps. General
design-helper skills (`ui-ux-pro-max`, `frontend-design`) may help with layouts and
previews, but they don't know Power Platform: what they emit must still build on the
imposed React + Vite stack.

## Core principle: design freedom, stack constraint

A Code App may follow **any** UX/UI guideline — your own or your company's brand —
and use **any** UI approach (a component library such as Fluent UI, Material UI or
Mantine, or plain CSS/Tailwind), **as long as the imposed stack is respected.** The
choice of UI library is the team's; what matters is that branding is expressed
cleanly *through* the stack, not bolted on:

- **Centralise design tokens.** Capture colours, typography, spacing and radii once
  — as CSS custom properties and/or a typed tokens module — and have components read
  from them. Never scatter literal hex codes, px sizes or ad-hoc margins through JSX.
- **Theme the library you chose; don't override it per-component.** If you use a
  component library, feed your tokens into its theming mechanism (e.g. a theme
  object / provider) rather than overriding individual components' styles. Don't mix
  several component libraries to chase a look. (Which library to prefer is an
  accessibility decision — see **Accessibility** below.)
- **One source of truth.** The design spec (`guidelines.md`) is the human-readable version; the
  token layer is its machine translation. Keep them in sync; when the guideline
  changes, change the tokens, not individual components.

## The shared design spec and assets

- **`guidelines.md`** is the written design system: colour palette (with roles, not
  just hexes), typography scale, spacing and layout rules, component conventions. The
  token layer is built from it. Keep **one spec for all the apps** of a project, Code
  Apps and Generative Pages alike.
- **Brand assets** (logo, icons, custom fonts) are shared too. Import production copies
  into each app's own assets; do not hot-link across folders at build time.

## Accessibility (strongly recommended)

Branding must never come at the cost of accessibility. Treat WCAG AA as the baseline
for every Code App — these apps are business apps, often under enterprise
accessibility mandates.

- **Strongly prefer an accessibility-first component library.** Libraries such as
  **Fluent UI v9** or **Radix UI** ship keyboard navigation, focus management, ARIA
  roles and screen-reader support **by design** — you get compliant primitives for
  free instead of re-implementing (and getting wrong) focus traps, roving tabindex,
  and dialog semantics by hand. This is the single biggest accessibility lever and a
  strong reason to build on such a library rather than hand-rolled components.
- **Bake accessibility into the tokens.** Verify the palette in `guidelines.md` meets
  contrast ratios (≥4.5:1 for body text, ≥3:1 for large text / UI borders) *before*
  it becomes tokens — a brand colour that fails contrast is a guideline bug to fix at
  the source, not per-component.
- **Never rely on colour alone** to convey state (error, success, required) — pair it
  with text, an icon, or a label.
- **Keep semantics and keyboard support** — real `<button>`/`<a>`/heading elements,
  visible focus states, full keyboard operability, and labelled form fields.

## HTML previews are design artifacts, not the app

HTML previews (e.g. generated with Claude design) are **mockups** — a visual contract to
implement against. They are never shipped or imported as the running app.
Re-implement each preview as React components in the chosen UI approach, styled from
the token layer; the preview's structure and look are the target, the stack and your
library decide the building blocks.

**Previews are a point-in-time reference, not a synced artifact.** A preview captures
the intended UX/UI **at the moment it was created**. As development iterates —
enhancements, bug fixes, refinements — the real app will legitimately diverge from
it, and that is expected. **Keeping previews in lockstep with the code is neither
required nor recommended** (it just creates maintenance churn). The code is the
source of truth for what ships; the preview is the source of truth for the original
design intent.

**Diverge in the details, not in the principles.** A preview expresses an *intention*
of the expected UX/UI — its layout language, visual hierarchy, spacing rhythm,
branding and interaction patterns. Diverging from the exact markup is fine and
normal; what must stay aligned are those **core UX/UI principles** the preview
embodies. Use the preview as the design contract for *how it should feel and behave*,
and let the implementation differ in specifics as long as it honours that intent.

When a **major new page or feature** comes up, a developer *may* add a fresh preview
to align on the look before building it — treat that as a new
design milestone, not an obligation to retrofit previews for existing screens.

## Workflow

1. Write/refresh the design spec (palette, type scale, spacing).
2. Optionally generate HTML previews per screen to agree on
   the look before coding.
3. Translate `guidelines.md` into a design-token layer (CSS variables and/or a typed
   tokens module; or your library's theme), applied once at the app root.
4. Build screens as React components consuming those tokens — following the design
   intent of the previews (diverge in details, honour the core principles).

## `guidelines.md` skeleton

Capture the design system in roles, scales and rules — never as one-off values.

```markdown
# <Company / App> UX-UI Guidelines

## Colours
| Role        | Hex       | Usage                                  |
|-------------|-----------|----------------------------------------|
| Brand       | #0F6CBD   | Primary actions, active state, links   |
| Brand-dark  | #0A4A82   | Hover / pressed on brand               |
| Surface     | #FFFFFF   | Card / panel background                |
| Background  | #F5F5F5   | App canvas                             |
| Text        | #242424   | Primary text                          |
| Text-muted  | #616161   | Secondary text, captions              |
| Success     | #107C10   | Positive feedback                     |
| Danger      | #C50F1F   | Errors, destructive actions           |

## Typography
- Font family: "Segoe UI", system-ui, sans-serif   (or a custom font)
- Scale: 12 / 14 / 16 / 20 / 28 / 40  (caption → body → subtitle → title → large)
- Weights: 400 regular, 600 semibold, 700 bold

## Spacing & disposition
- Base unit: 4px. Spacing scale: 4 / 8 / 12 / 16 / 24 / 32.
- Layout: 12-column responsive grid, max content width 1200px.
- Corner radius: 4px (controls), 8px (cards).

## Component conventions
- Primary button = brand colour; one primary action per view.
- Forms: label above field; inline validation under the field.
```

## A central token layer (library-agnostic)

Express the guideline once as CSS custom properties, applied at the app root. Every
component — however it is built — reads from these variables, so a guideline change
propagates everywhere.

```css
/* src/shared/theme/tokens.css */
:root {
  /* colours */
  --color-brand: #0F6CBD;
  --color-brand-dark: #0A4A82;
  --color-surface: #FFFFFF;
  --color-background: #F5F5F5;
  --color-text: #242424;
  --color-text-muted: #616161;
  --color-danger: #C50F1F;

  /* typography */
  --font-family-base: "Segoe UI", system-ui, sans-serif;
  --font-size-body: 14px;
  --font-size-title: 20px;
  --font-weight-semibold: 600;

  /* spacing & shape */
  --space-s: 8px;
  --space-m: 16px;
  --space-l: 24px;
  --radius-control: 4px;
  --radius-card: 8px;
}
```

Optionally mirror them in a typed module so component code gets autocompletion and
type-safety instead of stringly-typed variable names:

```ts
// src/shared/theme/tokens.ts
export const tokens = {
  colorBrand: "var(--color-brand)",
  colorSurface: "var(--color-surface)",
  colorText: "var(--color-text)",
  spaceM: "var(--space-m)",
  radiusCard: "var(--radius-card)",
  fontSizeTitle: "var(--font-size-title)",
  fontWeightSemibold: "var(--font-weight-semibold)",
} as const;
```

Import the CSS once at the entry point so the variables exist app-wide:

```ts
// src/main.tsx
import "./shared/theme/tokens.css";
```

## Consume tokens — never literals

Components read from the tokens, so a guideline change in one place propagates
everywhere automatically. This works the same whether you use CSS modules, inline
styles, styled-components, or Tailwind (map the variables in `tailwind.config`).

```tsx
import { tokens } from "@/shared/theme/tokens";

export function SummaryCard() {
  return (
    <div
      style={{
        backgroundColor: tokens.colorSurface,
        padding: tokens.spaceM,
        borderRadius: tokens.radiusCard,
      }}
    >
      <h2 style={{ color: tokens.colorText, fontSize: tokens.fontSizeTitle }}>
        Sales summary
      </h2>
      <button
        style={{
          backgroundColor: tokens.colorBrand,
          color: "#fff",
          border: "none",
          borderRadius: "var(--radius-control)",
          padding: "var(--space-s) var(--space-m)",
        }}
      >
        New order
      </button>
    </div>
  );
}
```

### Wrong / Correct

| Wrong | Correct |
|---|---|
| `style={{ color: "#0F6CBD" }}` | `tokens.colorBrand` / `var(--color-brand)` |
| `style={{ padding: 16 }}` | `tokens.spaceM` / `var(--space-m)` |
| Different hexes copied into several components | One value in `tokens.css` |
| Mixing two component libraries to get a look | One UI approach themed from the tokens |

## If you use a component library, theme it from the same tokens

Don't override components case by case — feed your tokens into the library's theming
mechanism once. The pattern is the same for any library; below are two examples.

**Tailwind** — map the CSS variables in the config so utilities stay branded:

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: { brand: "var(--color-brand)", surface: "var(--color-surface)" },
      spacing: { s: "var(--space-s)", m: "var(--space-m)", l: "var(--space-l)" },
      borderRadius: { card: "var(--radius-card)", control: "var(--radius-control)" },
    },
  },
};
```

**Fluent UI v9** (one option, not a requirement) — build a theme from a brand ramp
generated from your Brand colour, then provide it once at the root:

```tsx
import { FluentProvider, createLightTheme, BrandVariants } from "@fluentui/react-components";

const brand: BrandVariants = { /* 16-step ramp generated from #0F6CBD */ } as BrandVariants;
const theme = createLightTheme(brand);

export default function App() {
  return <FluentProvider theme={theme}>{/* screens */}</FluentProvider>;
}
```

Either way, components consume the theme/tokens — never raw literals — so the brand
lives in exactly one place.

## Custom fonts

If `guidelines.md` mandates a non-system font, copy the font files into the app's own
assets and declare them in global CSS, then point the token at it:

```css
@font-face {
  font-family: "Inter";
  src: url("../assets/Inter.woff2") format("woff2");
}
:root { --font-family-base: "Inter", "Segoe UI", system-ui, sans-serif; }
```

Import the file from the app's `src/shared/assets` (not hot-linked from a shared folder) so the
build bundles it correctly.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Hard-coding hex colours / px sizes / margins in JSX — drift from the guideline and impossible to re-theme. | Read from a central token layer (CSS variables / typed tokens) built off `guidelines.md`. |
| Mixing several UI component libraries to match a brand — bloats the bundle and fragments the look. | Pick one UI approach and theme it from your tokens. |
| Overriding a component library's styles per-instance instead of theming it. | Feed tokens into the library's theme/provider once; let them propagate. |
| Hand-rolling interactive controls (menus, dialogs, tabs) instead of using accessible primitives — keyboard/ARIA support is hard to get right. | Build on an accessibility-first library (Fluent UI, Radix UI) that ships these compliant by design. |
| A brand colour that fails WCAG contrast, or conveying state by colour alone. | Fix contrast at the token source; pair colour with text/icon. |
| Shipping or importing the HTML previews as the actual app. | Treat HTML as a mockup; re-implement it as styled React components. |
| Retrofitting old previews to match shipped code, or treating preview/code drift as a defect. | Leave previews as point-in-time references; only add a new preview for a major new page/feature. |
| Diverging so far from a preview that its core UX/UI principles (hierarchy, layout language, branding, interaction patterns) are abandoned. | Diverge in the details; honour the design intent the preview embodies. |
| Putting design assets inside one app's `src/` only — other apps can't reuse them. | Keep shared brand assets in one place the apps can all use; copy production-needed ones into each app. |
