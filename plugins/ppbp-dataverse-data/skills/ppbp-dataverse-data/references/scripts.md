# Data scripts: types, idempotence, traceability, lifecycle

## First: does the project manage its data as code?

If a data-as-code tool describes the records in versioned files and applies them, **write no
data script**: change those files and use that tool. A script would change the data behind
the tool's back, and the tool would then propose to undo it. The rest of this file applies
only when no such tool is used.

## Before running a script

- Establish or check the connection (official `dataverse:dv-connect`).
- **Confirm the target stage and URL with the user**, especially for production.
- The script takes the stage as input and reads the URL from the single place that describes
  the environment. Never hard-code a URL.

## Types of script

Keep the types apart, and make the type visible in the name or the location:

| Type | Purpose | Runs in production? |
|---|---|---|
| **Reference data** | Lookup data required everywhere; runs before domain data | Yes |
| **Initial or production data** | First load of domain records | Yes |
| **Update** | Migration or bulk update of existing records | Yes, when intended |
| **Test data** | Seed data for dev, or for UAT when explicitly intended | **No** |
| **One-off** | A single operation, deleted after execution | Depends: confirm before running |

- The name gives the type and the **subject** (table or entity), not a vague action:
  "import customers", not "create records".
- Test data and production data never share a script.
- **A test data script refuses to run unless the target stage is dev** (or UAT when seeding
  UAT is explicitly intended). Read the stage from the environment's description; never
  compare with a hard-coded production URL.

## Idempotence

**Every script that isn't a one-off must be safe to run again without side effects.**

- Use **upsert**, not create, whenever the official SDK offers it.
- Otherwise, check for existence by natural key (for example `prfx_Code`) before creating.

A script that fails halfway must leave the environment in a state where running the whole
script again recovers cleanly: no duplicate, no orphan.

## A note for each script

Every script that isn't a one-off has a short note, next to it or in its header:

- **What:** which records does it create or modify?
- **When:** at what stage of the environment's setup does it run?
- **Dependencies:** which scripts or schema must already exist?
- **Environments:** where may it run?

## Traceability

Log every execution, successful or not, in a place the team shares. Without it, nobody
knows what an environment contains.

| Script | Environment | Date | Run by | Notes |
|---|---|---|---|---|
| Reference data: status codes | dev | 2026-06-10 | A. Martin | First setup |
| Import: customers | prod | 2026-06-10 | A. Martin | Initial load |

Use the same environment names everywhere (`dev`, `uat`, `prod`).

## Lifecycle of a one-off script

1. Write it apart from the scripts that are kept.
2. Run it in the confirmed environment.
3. Check the result.
4. **Delete it immediately.** It is never merged into the main branch.
5. Log that it was run and deleted.

> If you might need to run it again, it isn't a one-off: turn it into an update script, with
> its note.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Running a script without checking the connection and the target. | Check both, and confirm the environment with the user. |
| Hard-coded environment URL. | Read it from the environment's single description. |
| `create` without an existence check — a second run creates duplicates. | Upsert, or check by natural key. |
| Creating or changing tables, columns or Choices from a data script. | Change the schema in the dev unmanaged solution (`ppbp-dataverse-metadata`). |
| Test data and production data in one script or one place. | Strict separation. |
| A script nobody can tell when or where to run. | A note for every script that is kept. |
| A one-off script merged into the main branch. | Delete it once the result is checked. |
| No log entry after an execution — the state of the environment is unknown to the team. | Log every execution. |
