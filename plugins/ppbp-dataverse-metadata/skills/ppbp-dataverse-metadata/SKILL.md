---
name: ppbp-dataverse-metadata
description: >
  Load before creating, changing, deleting, documenting or reviewing Dataverse tables,
  columns, Choices or lookups: naming, ownership, column types, cascade, auditing, safe
  schema changes, model documentation.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "4.0.0"
---

# Dataverse schema

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Change the schema only in dev, in its unmanaged solution.** Other environments receive it through the managed solution; a change made there bypasses the delivery and can block the next import.
2. **Show the exact change, the target URL and the signed-in account, and wait for the user's confirmation before applying.** Names, types and ownership are hard or impossible to change afterwards.
3. **Never delete a table, a column or a Choice without a double confirmation.** The data goes with it.
4. **Create tables as User Owned; Organization Owned needs a double confirmation.** Ownership can't be changed in place: the table has to be rebuilt and its rows migrated, and row-level security is impossible meanwhile.
5. **Set the delete behaviour of every relationship explicitly, without a cascade delete unless it is really needed.** An unintended cascade wipes the child records.
6. **Prefix every custom object with the solution publisher's prefix.** Schema names are permanent, and a name without it can collide with a future Microsoft column.

## Defaults

A project may change these choices.

- **Project:** Git repository; environments described in one place, for example root `.env.<stage>` files, without secrets; a reproducible, versioned definition of the schema rather than one-off clicks.
- **Language:** Display Names and descriptions in the environment's primary language, schema names in English.
- **Tables:** singular name; AutoNumber primary column when there is no meaningful text name; explicit description.
- **Choices:** always global, never local option sets. Any closed, stable list is a Choice, not free text.
- **Columns:** only lookups end in `Id`; amounts are Decimal; a Currency column needs a double confirmation.
- **Auditing:** off; turned on only on request, after a double confirmation.
- **Documentation:** one model document per domain (diagram, table specs, open questions), updated in the same change as the schema.

## Read before you act

| Before you… | Read |
|---|---|
| name a table, a column or a Choice | `references/naming.md` |
| create or change a table, its ownership, or a relationship | `references/tables.md` |
| create or change a column, or choose its type | `references/columns.md` |
| create a global Choice or bind a column to it | `references/choices.md` |
| apply or delete anything in an environment | `references/changes.md` |
| write or update the model documentation | `references/model-doc.md` |
| review or audit a model (read-only) | `references/review.md` |

## Boundaries

- Creating and changing schema objects, forms, views, N:N relationships, calculated columns → official `dataverse:dv-metadata`. Connection and diagnostics → `dataverse:dv-connect`. If they are missing, recommend installing them. The rules above hold without them.
- Records → `ppbp-dataverse-data`
- Plug-ins and Custom APIs → `ppbp-dataverse-plugins`
- Solutions, environments, promotion → `ppbp-alm`
