# Tables: ownership, primary column, relationships

Names are covered by [`naming.md`](naming.md).

## Ownership

**Default: User Owned.** Every new table uses `UserOwned` unless the user explicitly asks
otherwise.

- **User Owned** — rows belong to a user or a team; security roles apply at row level. This
  is the right default for all business data.
- **Organization Owned** — rows belong to the whole organisation; no row-level security is
  possible. Use it only when every user must always see every row and row-level access
  control is permanently ruled out.

**Organization Owned requires a double confirmation.** Before running anything that creates
such a table, stop and ask twice:

1. *"This will create a table with Organization Owned ownership — all users will have full visibility of every row, with no row-level security. Is that intentional?"*
2. *"Confirmed: you want Organization Owned, not User Owned?"*

Proceed only if the user explicitly confirms both times.

> **Why:** ownership can't be altered in place. Changing it after data has been loaded
> requires recreating the table and migrating all records.

## Primary name column

If the table **has no meaningful text identifier** (junction table, technical table,
non-textual natural key), make the primary name column an **AutoNumber**.

**Why:** the column is mandatory and displayed everywhere (lookups, views, search). An empty
or meaningless text degrades the experience and breaks search. AutoNumber guarantees a
unique, readable value and removes visual duplicates in lookups.

An AutoNumber primary column is **optional** (`required_level: none`): the value is
generated, so the user has nothing to fill in.

## Relationships

- **Prefer lookup columns over manual foreign keys**: Dataverse enforces referential
  integrity and generates the OData navigation properties.
- **Set the cascade behaviour explicitly** on every relationship. Default to "Remove Link"
  unless a cascading delete is really required.
- **Limit N:N relationships to truly many-to-many cases.** A manual junction table is often
  better, because it can carry its own columns (status, date…).

## Design

- **Design for the security model first**: row ownership (user or team) determines cascade
  behaviour and directly affects the roles.
- **Never store a calculated value in a regular column**, unless it must be queried with
  FetchXML. Use Calculated or Rollup columns, which stay consistent without custom code.

## Auditing

**Default: off.** Audit history consumes billed storage and adds a small performance cost.
Turn it on only when the user asks for it, typically for sensitive or regulated data
(finance, HR, consent). **Confirm twice** and warn about the storage impact. Keep table and
column auditing aligned: auditing a table is pointless if its key columns aren't audited,
and the reverse.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Organization Owned by default. | User Owned; Organization Owned only on explicit request, after a double confirmation. |
| Implicit cascade behaviour — an unintended cascade delete can wipe child records. | Set it on every relationship; "Remove Link" by default. |
| Long free text in the primary name column — it is indexed and shown in lookups. | Keep it short and unique; put long text in a separate column. |
| Very wide tables — they hit the row size limit and slow queries and forms. | Split them early into related 1:1 tables. |
| Auditing on by default. | Off; on explicit request, after a double confirmation. |
| A table for three fixed values. | A global Choice. |
| A related table's data copied into columns — it drifts. | A lookup to the related table. |
