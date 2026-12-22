---
name: ppbp-dataverse-plugins
description: >
  Load before creating, editing, building, registering or removing a Dataverse plug-in,
  step or Custom API (IPlugin, PluginBase, pac plugin, early-bound classes): project setup,
  versions, steps, contracts, tests.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "4.0.0"
---

# Dataverse plug-ins

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Never edit generated early-bound classes by hand**; regenerate them with `pac modelbuilder build` when the schema changes. The edit is lost at the next generation and the code stops matching the real schema.
2. **Create the project with `pac plugin init`, never by hand**, and keep `PrivateAssets="All"` on `Microsoft.CrmSdk.CoreAssemblies`. A hand-made project misses the base class and the package setup, and without that attribute the package ships its own copy of the Dataverse SDK.
3. **Ask the user for the root namespace before creating the project.** It is part of the name of every registered class, so changing it later means registering the steps again.
4. **Target `net48`.** Plug-ins run on .NET Framework; `net8.0` is only for client code that calls Dataverse.
5. **Keep no state in instance fields.** Dataverse reuses plug-in instances, so data leaks from one execution to the next.
6. **Before each release, bump the build or revision number and run `dotnet clean`; never change the major or minor number of a registered assembly.** Otherwise the old code ships silently, or the import creates a different assembly and the steps keep calling the old one.
7. **Register only in dev, in its unmanaged solution, after the user confirms the environment and the exact change.** Other environments receive the managed solution; a direct change there bypasses the delivery and can block the next one.
8. **Never delete a step, an image or a plug-in without a double confirmation. If it is deployed managed downstream, remove it over two releases: the steps first, the plug-ins in a later one.** Removing both at once fails on dependencies and blocks the delivery.
9. **Agree on a Custom API's contract with the user before creating it.** Binding, parameter names, types and optional flags are fixed at creation; changing one means deleting and recreating it, and breaks its callers.

## Defaults

A project may change these choices.

- **Package, not assembly (strongly recommended):** a new project is deployed as a plug-in package (`.nupkg`, unsigned), and you say so clearly to the user when you create it. A project already registered as an assembly stays one.
- **Project:** Git repository; one folder per plug-in project; namespace `Company.Team.Project`; environments described in one place, for example root `.env.<stage>` files, without secrets.
- **Code:** extend `PluginBase` and override `ExecuteDataversePlugin`; early-bound classes, not `entity["attribute"]`; explicit columns, never `ColumnSet(true)`.
- **Steps:** an attribute filter on every `Update` step; the smallest image; check and cancel in Pre-Validation, change the `Target` in Pre-Operation; synchronous for validation and enrichment, asynchronous for notifications, integrations and slow work.
- **Errors:** `InvalidPluginExecutionException` for what the user must see; trace before rethrowing in asynchronous steps.
- **Extension points:** a Custom API, not a custom message.
- **Registrations:** a reproducible, versioned definition rather than clicks in the Plugin Registration Tool.
- **Tests:** no unit test project without the user's agreement; check the plug-in in dev and say what was and wasn't checked.

## Read before you act

| Before you… | Read |
|---|---|
| create a project, generate early-bound classes, change the version or build | `references/project.md` |
| write or change a step, an image or a plug-in class | `references/steps.md` |
| design, write or change a Custom API, or resolve a security role in code | `references/custom-api.md` |
| register, update, push or remove a package, step, image or Custom API | `references/registration.md` |
| propose a unit test, or check that a plug-in works | `references/testing.md` |

## Boundaries

- No official Microsoft skill covers plug-in projects, steps or Custom APIs: the commands are in the references.
- Registration procedure → official `dataverse:dv-overview`. Connection and PAC CLI authentication → `dataverse:dv-connect`. If they are missing, recommend installing them. The rules above hold without them.
- Tables, columns, alternate keys → `ppbp-dataverse-metadata`
- Solutions and promotion to UAT and prod → `ppbp-alm`, official `dataverse:dv-solution`
- When a Code App should call a Custom API, and how → `ppbp-codeapps`
- Power Automate cloud flows → not covered
