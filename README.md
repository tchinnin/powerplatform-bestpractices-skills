# powerplatform-bestpractices

A plugin marketplace of Power Platform best practices for Claude Code and GitHub Copilot: Code Apps, Dataverse plug-ins, schema and data, ALM, and Generative Pages.

## What this is

- **General best practices**, that a person can also apply by hand. No imposed tool, no agent.
- **One skill per domain.** It opens on its mandatory rules, then gives the defaults and says which reference to read before each action.
- **On top of Microsoft's official skills.** They own the procedures; these skills add rules, defaults and pitfalls, and stay usable without them.

## Plugins

Each plugin holds one skill of the same name.

| Plugin | Covers |
|---|---|
| `ppbp-codeapps` | Power Apps Code Apps: architecture, state, routing, Dataverse calls, components, errors, design, tooling, review |
| `ppbp-dataverse-plugins` | Dataverse plug-ins: project, build, steps, Custom APIs, registration and removal, tests |
| `ppbp-dataverse-metadata` | Dataverse schema: naming, tables, columns, global Choices, safe changes, model documentation, review |
| `ppbp-dataverse-data` | Dataverse records: scripts, imports, idempotence, traceability |
| `ppbp-alm` | Solutions and deployment: names, versions, layers, source control, dependencies, approvals |
| `ppbp-generativepages` | Generative Pages in model-driven apps: page scope, Fluent v9 branding, mockups |

`ppbp-codeapps` and `ppbp-dataverse-plugins` also contain a hook that blocks manual edits to generated code (`src/generated/` in a Code App, early-bound C# classes) and says how to regenerate it. It needs [Node.js](https://nodejs.org/) in its LTS version, on the `PATH`; without Node, the protection is off. It works in Claude Code and in GitHub Copilot CLI; it has not been tested in VS Code.

## Installation

**Enable only the plugins your project uses.** An agent chooses a skill from its description: the fewer there are, the more reliable the choice.

Claude Code:

```sh
/plugin marketplace add tchinnin/powerplatform-bestpractices-skills
/plugin install ppbp-codeapps@powerplatform-bestpractices
```

GitHub Copilot CLI:

```sh
copilot plugin marketplace add tchinnin/powerplatform-bestpractices-skills
copilot plugin install ppbp-codeapps@powerplatform-bestpractices
```

Replace `ppbp-codeapps` with the plugin you need, and repeat for each one.

Install the matching official Microsoft plugins as well: `dataverse` for schema, data, plug-in registration and solutions, `code-apps-preview` for Code Apps, `model-apps` for Generative Pages.

## Optional: Dataverse as code

These skills work with any tool. To manage the schema and the plug-in registrations as code (declarative YAML, plan → confirm → apply to dev), one option is the [`dataverse-as-code`](https://github.com/tchinnin/dataverse-as-code) marketplace. Neither one needs the other.

## Upgrading from 0.6

Version 0.7.0 replaces the previous skills with one per domain. Uninstall `ppbp-overview`, which no longer exists, update the other plugins, and replace the old names in your instruction files (`AGENTS.md`, `CLAUDE.md`).

| Old skill | New skill | Where the content is |
|---|---|---|
| `ppbp-codeapps-overview` | `ppbp-codeapps` | `SKILL.md`, `call-map.md` |
| `ppbp-codeapps-architecture` | `ppbp-codeapps` | `architecture.md`, `state.md`, `routing.md` |
| `ppbp-codeapps-components` | `ppbp-codeapps` | `components.md` |
| `ppbp-codeapps-data` | `ppbp-codeapps` | `data.md`, `fetchxml.md`, `custom-api.md`, `call-map.md` |
| `ppbp-codeapps-errors` | `ppbp-codeapps` | `errors.md` |
| `ppbp-codeapps-react` | `ppbp-codeapps` | `react.md` |
| `ppbp-codeapps-review` | `ppbp-codeapps` | `review.md` |
| `ppbp-codeapps-setup` | `ppbp-codeapps` | `setup.md` |
| `ppbp-codeapps-uxui` | `ppbp-codeapps` | `design.md` |
| `ppbp-dv-plugins-overview` | `ppbp-dataverse-plugins` | `SKILL.md`, `steps.md`, `registration.md` |
| `ppbp-dv-plugin-build` | `ppbp-dataverse-plugins` | `project.md` |
| `ppbp-dv-step-plugin` | `ppbp-dataverse-plugins` | `steps.md` |
| `ppbp-dv-custom-api` | `ppbp-dataverse-plugins` | `custom-api.md` |
| `ppbp-dv-metadata-overview` | `ppbp-dataverse-metadata` | `SKILL.md`, `naming.md`, `changes.md` |
| `ppbp-dv-tables` | `ppbp-dataverse-metadata` | `tables.md`, `naming.md` |
| `ppbp-dv-columns` | `ppbp-dataverse-metadata` | `columns.md`, `naming.md` |
| `ppbp-dv-global-choices` | `ppbp-dataverse-metadata` | `choices.md`, `naming.md` |
| `ppbp-dv-metadata-review` | `ppbp-dataverse-metadata` | `review.md` |
| `ppbp-dv-data-overview` | `ppbp-dataverse-data` | `SKILL.md`, `scripts.md` |
| `ppbp-dv-data-scripts` | `ppbp-dataverse-data` | `scripts.md` |
| `ppbp-dv-data-import` | `ppbp-dataverse-data` | `import.md`, `scripts.md` |
| `ppbp-alm-overview` | `ppbp-alm` | `SKILL.md`, `deployment.md` |
| `ppbp-alm-solutions` | `ppbp-alm` | `solutions.md` |
| `ppbp-alm-pipelines` | `ppbp-alm` | `deployment.md` |
| `ppbp-genpages-overview` | `ppbp-generativepages` | `SKILL.md`, `pages.md` |
| `ppbp-genpages-uxui` | `ppbp-generativepages` | `design.md`, `theming.md` |
| `ppbp-readme` | `ppbp-dataverse-metadata` | `model-doc.md`, for the model documentation only |
| `ppbp-overview`, `ppbp-init` | None | Repository organisation and project initialisation are no longer covered |

## Repository map

```
.
├── AGENTS.md                      # Authoring rules, read by every agent
├── .claude-plugin/
│   └── marketplace.json           # Marketplace registry (Claude Code and Copilot)
└── plugins/<plugin>/
    ├── .claude-plugin/plugin.json
    ├── hooks/                     # ppbp-codeapps and ppbp-dataverse-plugins only
    └── skills/<plugin>/
        ├── SKILL.md
        └── references/
```

The authoring rules, size limits and versioning are in [AGENTS.md](./AGENTS.md).
