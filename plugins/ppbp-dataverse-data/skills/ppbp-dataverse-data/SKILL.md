---
name: ppbp-dataverse-data
description: >
  Load before writing or running a script that creates, imports, updates or deletes
  Dataverse records (CSV import, seed data, migration, one-off fix): idempotence, natural
  keys, load order, failures, traceability.
license: MIT
user-invocable: true
allowed-tools: Read, Bash, Grep, Glob, WebSearch
metadata:
  author: powerplatform-bestpractices
  version: "2.0.0"
---

# Dataverse data

## Mandatory rules

> To deviate from a mandatory rule, stop and ask the user. Without an answer, apply the rule. A
> brief that doesn't mention a rule is not permission to skip it. If a rule needs information
> only the user has, ask for it and never invent it.

1. **Confirm the target environment and its URL with the user before running a script.** A load in the wrong environment is hard to undo.
2. **Make every script safe to run again**: upsert, or look up by natural key before creating. A script that stopped halfway otherwise leaves duplicates when it is restarted.
3. **Never hard-code a record GUID; resolve it from a natural key at runtime.** GUIDs differ between environments, so the script breaks or links the wrong record.
4. **Never mix test data and production data in one script, and make test data scripts refuse to run in production.** Test records in production are hard to find and remove.
5. **Never hide a failure**: collect the errors, list each failed record by its natural key, and end with an error status. A partial load that looks successful is lost data.
6. **Never change the schema from a data script.** The change escapes the solution and blocks later deliveries.

## Defaults

A project may change these choices.

- **Data as code or scripts, not both:** if the project manages its data with a data-as-code tool, make every data change there and write no data script. The script guidance below applies only without such a tool.
- **Project:** Git repository; each environment described in one place, for example root `.env.<stage>` files, without secrets; scripts take the stage as input and read the URL there.
- **Order:** Choices, then reference tables, then parents, then children.
- **Failures:** continue after a failed record and report everything at the end.
- **CSV:** schema names as headers, natural keys in lookup columns, empty cells left out.
- **Scripts:** named after their type and subject; reference data, production data, test data and one-off scripts kept apart; a short note says what each one does, when, after what, and where it may run.
- **Traceability:** every execution is logged (script, environment, date, operator), successful or not.
- **One-off scripts:** run, checked, then deleted; never merged into the main branch.

## Read before you act

| Before you… | Read |
|---|---|
| write, name, run, log or delete a data script (no data-as-code tool in the project) | `references/scripts.md` |
| import records or a CSV, load related tables, or resolve lookups | `references/import.md` |

## Boundaries

- SDK calls, bulk and upsert operations, batch size, retries, lookup binding → official `dataverse:dv-data`. Connection → `dataverse:dv-connect`. If they are missing, recommend installing them. The rules above hold without them.
- Tables, columns, alternate keys → `ppbp-dataverse-metadata`
- Validation of records by a plug-in → `ppbp-dataverse-plugins`
- Solutions and environments → `ppbp-alm`
