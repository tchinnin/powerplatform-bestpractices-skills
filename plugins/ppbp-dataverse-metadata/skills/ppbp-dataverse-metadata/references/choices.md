# Global Choices: creation and binding

**Always use global Choices, never local option sets.** Global Choices enable cross-table
filtering and centralised translations. The official skill may show local (`IntEnum`)
choices as a valid SDK technique; this is a deliberate design choice on top, not a
contradiction.

Names are covered by [`naming.md`](naming.md).

## After every creation, check two things

1. The Choice is in the dev unmanaged solution.
2. The column is bound to it.

Global Choices created by hand-written Web API calls often end up outside the solution, or
the column fails to bind, because of a misspelled solution header, case-sensitive name
lookups or the specific `odata.bind` syntax. The official `dataverse:dv-metadata` skill owns
the procedure.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Local option set. | Global Choice. |
| A global Choice outside the solution, or a choice column that isn't bound to it. | Create it in the dev unmanaged solution, then check both points above. |
