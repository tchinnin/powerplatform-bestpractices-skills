---
name: ppbp-alm
description: >
  Load before creating, naming, splitting, versioning, exporting, importing or deploying a
  Power Platform solution, or writing its deployment pipeline: layers, dependencies, managed
  or unmanaged, approvals.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "2.0.0"
---

# Power Platform ALM

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Edit only in dev; every other environment receives managed solutions, and nothing is changed there by hand.** An unmanaged change in UAT or prod hides the delivered version and is lost or blocks a later import.
2. **Import solutions in the order of their dependencies.** The import fails when a dependency is missing.
3. **Put a component that another solution depends on in the lower layer.** Otherwise the solutions depend on each other and can't be imported independently.
4. **Validate a solution before importing it** (solution checker or equivalent). An error found during a production import blocks the delivery.
5. **Deploy to prod only after an explicit approval, separate from UAT.** A production deployment affects every user and is hard to undo.
6. **Never hard-code an environment URL or a credential in a pipeline or a script.** A credential in the code is a leak, and a hard-coded URL deploys to the wrong environment.

## Defaults

A project may change these choices.

- **Source:** work in a Git repository, and keep each solution there unpacked with package type `Both` (managed and unmanaged).
- **Environments:** stages named `dev`, `uat`, `prod` everywhere; each environment described in one place, for example root `.env.<stage>` files, without secrets.
- **Deployment:** through a pipeline rather than by hand, with the exact solution version, never "latest".
- **Layers:** split by stability and release pace: Base, Core, then App and Integration. Keep Base thin.
- **Names:** `Contoso Core` for people, `prfx_code_Core` as unique name; no date, no version.
- **Version:** `Major.Minor.yymmdd.Revision`, starting at `0.1.<today>.0`; Minor for a feature, never for a fix.
- **Dependencies:** the graph and the import order are documented where the team looks for them.

## Read before you act

| Before you… | Read |
|---|---|
| create, name, split or version a solution, or choose where a component goes | `references/solutions.md` |
| export a solution to the repository, or pack it from its source | `references/source-control.md` |
| import into an environment, deploy, or write a pipeline | `references/deployment.md` |

## Boundaries

- Procedure to create, export and import solutions → official `dataverse:dv-solution`. If it is missing, recommend installing it. The rules above hold without it.
- No official Microsoft skill covers deployment pipelines.
- Tables, columns, Choices → `ppbp-dataverse-metadata`
- Plug-ins, including their removal from managed environments over two releases → `ppbp-dataverse-plugins`
- Code App publication → `ppbp-codeapps`. Generative Pages → `ppbp-generativepages`
