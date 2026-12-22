# AGENTS.md — Power Platform Best Practices

Authoring and consistency rules for this repository. Every coding agent reads this file. There is no `CLAUDE.md` and no `.github/copilot-instructions.md`, and none should be added.

> **Migration in progress.** `ppbp-codeapps` follows this file. The other plugins keep their previous structure (several skills, an overview skill) until they are migrated.

## What this repo is

A plugin marketplace of Power Platform best practices for Dataverse, ALM, Code Apps, Generative Pages and Dataverse plug-ins.

- **General best practices only.** A person can apply every rule by hand, without an agent or an imposed tool.
- **One skill per domain**, with its mandatory rules visible as soon as it opens.
- **Skills, plus hooks that protect generated code.** No agent, no other script, no dependency to install.
- **Independent.** PPBP depends on no other marketplace or project. Repository organisation (layout, README, pipelines, project initialisation) is out of scope.

**Supported agents:** Claude Code and GitHub Copilot (CLI and VS Code). Both read the same `.claude-plugin/` manifests. Do not add manifests for other agents (`.plugin/`, `.github/plugin/`, `.cursor-plugin/`, `.codex-plugin/`, root `marketplace.json`).

All content is in English: skills, references, code, comments, commit messages.

## Structure

```
.claude-plugin/marketplace.json
AGENTS.md
README.md
plugins/<plugin>/
├── .claude-plugin/plugin.json     # the only manifest
├── hooks/                         # ppbp-codeapps and ppbp-dataverse-plugins only
│   ├── hooks.json
│   ├── protect-generated.mjs
│   └── tests/
└── skills/<plugin>/               # one skill, named after the plugin
    ├── SKILL.md
    └── references/
```

Six plugins: `ppbp-codeapps`, `ppbp-dataverse-plugins`, `ppbp-dataverse-metadata`, `ppbp-dataverse-data`, `ppbp-alm`, `ppbp-generativepages`.

- The plugin folder, the skill folder, `name` in `SKILL.md`, `name` in `plugin.json` and `name` in `marketplace.json` are identical. The marketplace entry uses `"source": "./plugins/<plugin>"`.
- Every piece of content lives in one place. No mirrored manifest, no symlink, no copied rule.
- Create a plugin only for a distinct technical domain. Otherwise, add a reference to an existing skill.

## What belongs in a skill

For each rule, ask:

1. Does it stay true if the project arranges its files differently, or has no Git repository?
2. Can a person understand it and apply it by hand?

| Answer | Action |
|---|---|
| Two yes | Keep it. |
| A good principle tied to a repository path or a tool | Keep the principle, remove the rest. "Read the URL from `scripts/config.json`" becomes "describe each environment in one place, without secrets, and never hard-code its URL". |
| Repository organisation only | Remove it. |

Paths that are allowed:

- **The call map**, `docs/<app-name>/dataverse-calls.md`: mandatory for every Code App and updated in the same change as the code. It is the only mandatory repository path.
- **Paths inside an app or a project**, such as `src/` or `src/generated/`.

Two common practices may be **suggested as defaults**, never imposed: working in a Git repository as soon as a coding agent is involved, and describing each environment in a root `.env.<stage>` file without secrets.

### Official Microsoft skills

Microsoft's skills (for example `code-apps-preview:create-code-app`, `dataverse:dv-metadata`) own the procedures.

- Never contradict them, and never copy their commands, flags, versions or API signatures: a copy goes stale. Name the skill to use instead.
- Add only what they don't cover: conventions, defaults, decisions, pitfalls.
- Every PPBP rule stays understandable when the official skill is not installed. Recommend installing it; don't block on it.
- Where no official skill covers a procedure (creating a plug-in project, for example), the commands belong here.

### No imposed tool

A rule describes the result, whatever tool produces it. Don't rely on the file format, script or agent of a specific tool. [`dataverse-as-code`](https://github.com/tchinnin/dataverse-as-code) may be cited as one optional implementation, in `README.md` only.

## Format of a `SKILL.md`

About 1,500 tokens, in this order:

1. **`## Mandatory rules`**: ten at most, one line each, with its reason.
2. **`## Defaults`**: the recommended choices, which a project may change.
3. **`## Read before you act`**: the routing table to the references.
4. **`## Boundaries`**: the official skill to use for the procedure, and the other domains.

### Mandatory or default

A rule is **mandatory** when breaking it causes a loss of data or code, a security flaw, a blocked delivery, or a mistake that is expensive to fix. Everything else is a default. When in doubt, make it a default and say so in the pull request.

Every `## Mandatory rules` section starts with this clause, word for word:

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

### Frontmatter

```yaml
---
name: ppbp-<domain>
description: >
  Load before <actions> <recognisable object or file>: <topics>.
license: MIT
user-invocable: true
model: sonnet
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "1.0.0"
---
```

`description`: under 250 characters, trigger first, with actions or files an agent can recognise. Agents choose a skill from this text alone.

### Routing table

An agent sees only `SKILL.md` when the skill loads, so every reference is listed there with the action that triggers it:

| Before you… | Read |
|---|---|
| read or write Dataverse | `references/data.md` |

- The trigger is an action, not a topic.
- A reference may cite another one, but is never reachable only through it.
- A common task needs two or three references at most.

## References

- Details, examples and anti-patterns (Wrong / Correct tables) go in `references/`, one file per action. No size limit, but split a file when two actions rarely need the same content.
- Review guidance lives in `references/review.md`. A review is read-only.
- Code examples are complete and illustrate a pattern, not a specific project.
- Warn at the top of the section before any destructive or irreversible operation.

## Size limits

| Content | Limit |
|---|---|
| `description` | under 250 characters |
| `SKILL.md` body | about 1,500 tokens |
| Mandatory rules | 10 |
| `references/` | no limit |

## Hooks

A hook is allowed only when it protects a **universal mandatory rule**, with no configuration and no project convention. Today that means one rule: never edit generated code by hand.

- One Node `.mjs` script per plugin, without dependencies, that works on Windows, macOS and Linux.
- `hooks/hooks.json` uses the Claude Code format, which Copilot CLI also reads. Reference the script with `${CLAUDE_PLUGIN_ROOT}`.
- The message says why the edit is blocked and how to regenerate.
- Every other file passes, and an internal error never blocks. Always exit with code 0: Copilot CLI treats any other code as a refusal.
- The rule stays written in the skill, which never depends on the hook.
- Offline tests in `hooks/tests/`: `node --test plugins/<plugin>/hooks/tests/*.test.mjs`.

Agents and any other script are forbidden.

## Checks before a pull request

- Every file in `references/` is listed in its `SKILL.md`; no orphan, no dead link.
- Size limits respected, JSON files valid, hook tests green.
- When content moves or disappears, the pull request lists each old section with its destination or the reason it was removed.

## Versions

- **Skill**: `metadata.version` in the frontmatter, updated when the skill changes.
- **Plugin**: `version` in `plugin.json`, same value as its skill.
- **Marketplace**: `metadata.version` in `marketplace.json`, updated when a plugin is added, removed or renamed, or when the repository structure changes.

MAJOR: a skill or a mandatory rule is removed or renamed, or its meaning changes. MINOR: new rule, new reference, wider coverage. PATCH: wording, fixes.

## Commits

Prefixes: `feat:`, `fix:`, `refactor:`, `add:` or `docs:`, without scope.
