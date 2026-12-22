# Imports: order, lookups, failures, CSV

The official `dataverse:dv-data` skill owns the mechanics: SDK methods, bulk and upsert
operations, chunk size, retries, throttling and lookup binding. This file adds the
discipline around them.

If the project manages its data with a data-as-code tool, use that tool instead of an import
script ([`scripts.md`](scripts.md)).

## Load order

Load records in strict dependency order: creating a child before its parent exists fails
with a cryptic foreign-key error. Plan and document the order:

1. **Schema prerequisites** — global Choices and option values needed at load time.
2. **Reference tables** — status codes, type tables, configuration.
3. **Parent records** — tables with no foreign key to other custom tables.
4. **Child records** — tables with lookups to parents, in foreign-key order.

When several tables sit at the same level, load them alphabetically, so the order never
changes. Record the full order in the script's note ([`scripts.md`](scripts.md)).

## Lookups: never hard-code GUIDs

GUIDs differ between environments, so a hard-coded lookup breaks everywhere except where it
was captured.

- Resolve every lookup at runtime from a **natural key** (a code, a name or another stable
  business value). Never paste a GUID into a script or a CSV.
- If the referenced record doesn't exist, **fail loudly** with a message that names the
  missing prerequisite (*"Missing prerequisite: prfx_customers with Code 'ABC'"*), not a
  generic OData 400.
- Don't assume an entity-set name: it is not always the logical name + `s`.

## Partial failures

An import never swallows an error silently, and never stops at the first failure:

- Collect the errors per record and continue. Report **all** failures at the end, each with
  its natural key.
- End with a non-zero exit status if any record failed, so an automated run detects a
  partial load. A green run means that every record landed.

## CSV

- **Headers are schema names**, not display names (`prfx_Code`, not `Code`): display names
  change, schema names don't.
- **Lookup columns hold the target's natural key**, not a GUID; the script resolves it at
  load time.
- **Empty cells become `None` or are left out**, never an empty string, unless the column
  really expects one.
- Keep the CSV beside its script.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Hard-coded GUIDs. | Resolve by natural key at runtime. |
| Children loaded before parents. | Establish and document the order; parents first. |
| Stopping at the first error — partial state, no visibility. | Collect the errors, report all at the end, exit non-zero. |
| Display names as CSV headers — the mapping breaks when one changes. | Schema names. |
| Batch size, retry or upsert logic written again in the script. | The official skill's bulk and upsert operations. |
