---
name: ppbp-generativepages
description: >
  Load before creating, splitting, branding or restyling a Power Apps Generative Page in a
  model-driven app: page scope, Fluent v9 theme, light and dark modes, HTML mockups.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "2.0.0"
---

# Generative Pages

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Fluent UI v9 is the only UI library, and a brand goes through its theme.** The page lives inside a model-driven app: a second library breaks the consistency with the host, makes the page heavier and has to be removed later.
2. **Never add a second `FluentProvider`, and never use `createTheme`, `mergeThemes` or `useTheme`.** The host already provides the theme; a second provider makes the page flicker, and these functions don't exist in Fluent v9.
3. **An HTML mockup is not the page.** Rebuild it with Fluent v9 components; shipping or importing it means starting again.

## Defaults

A project may change these choices.

- **Project:** Git repository, with a copy of each page's source.
- **Scope:** one page per task and audience; split rather than branch inside one `.tsx`.
- **Name:** the app and the job the page does, for example `<app>-<entity>-summary`.
- **Solution:** the page goes in the solution of its model-driven app.
- **Style:** Fluent `tokens` in `makeStyles`, never a literal colour or size.
- **Brand:** inherit the host's theme; add a brand ramp only when the guideline requires it, on accents and primary actions, for both light and dark modes.
- **Design spec:** one spec for Code Apps and Generative Pages alike.

## Read before you act

| Before you… | Read |
|---|---|
| create, name or split a page | `references/pages.md` |
| style a page, apply a guideline, or start from a mockup | `references/design.md` |
| write a custom brand theme | `references/theming.md` |

## Boundaries

- Writing, running and deploying a page, runtime APIs, dependencies → official `model-apps:genpage`. Load it for everything you build; if it is missing, recommend installing it. The rules above hold without it.
- Standalone apps with a free choice of UI library, and the skeleton of the design spec → `ppbp-codeapps`
- Tables and columns behind the page → `ppbp-dataverse-metadata`
- Solutions → `ppbp-alm`
