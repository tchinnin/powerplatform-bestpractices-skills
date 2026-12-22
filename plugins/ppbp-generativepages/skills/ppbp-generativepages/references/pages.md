# Pages: scope, names, solution

The official `model-apps:genpage` skill owns the procedure: the single-`.tsx` page model,
the dependencies, the runtime surface and the deployment. This file only covers the
decisions around it.

## When to split a page

If a page serves more than one distinct task or audience, split it into separate pages
rather than branching heavily inside one `.tsx`. Smaller pages are easier to review, deploy
and reason about.

## Name

Name each page for the app that hosts it and the job it does (for example
`<app>-<entity>-summary`), so that everyone knows where it appears.

## Source

The official tool manages its own working folder. Keep a copy of each page's source under
version control, one page at a time, grouped by the model-driven app that hosts it.

## Solution

Keep a model-driven app's pages in that app's solution (`ppbp-alm`).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| One page with several tasks or audiences behind conditions. | One page per task and audience. |
| Pages mixed together with no sign of the app that hosts them. | Group and name them by model-driven app. |
