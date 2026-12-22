# Columns: types and conventions

Names are covered by [`naming.md`](naming.md).

## Choose the type

1. **A closed, stable set of values is a global Choice, never free text.** Status, type and
   category columns are always Choices ([`choices.md`](choices.md)). Two mutually exclusive,
   final states can be a Boolean; as soon as a third state is plausible, use a Choice.
2. **Store amounts as Decimal by default.** A Currency (`money`) column brings in the whole
   Dataverse currency machinery: a transaction currency lookup, exchange rates,
   base-currency columns and rounding. That is usually unnecessary. **Before creating a
   `money` column, ask the user to confirm twice** that they want currency handling, not
   just a number.
3. **A visible sequential business identifier is an AutoNumber column** with a meaningful
   format (`"PRJ-{SEQNUM:5}"`), not hand-typed text.
4. **Identifiers that may exceed 2 billion or start with zeros are Decimal or String.** A
   Whole Number column stops at Int32 (about 2 billion).
5. **Column auditing is off unless explicitly requested.** Turn it on only when the user asks
   for it, and confirm twice: it consumes billed storage.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Whole Number for a large identifier. | Decimal or String. |
| Polymorphic lookup (Customer column) on a custom table — it targets both Account and Contact and needs extra API handling. | One explicit lookup per target table, unless the standard Customer column is really needed. |
| Local option set — can't be reused across tables, blocks centralised translation. | A global Choice. |
| Free text for a status, type or category — values drift, filtering and translation break. | A global Choice. |
| Currency column by default. | Decimal; `money` only after a double confirmation. |
| Several values packed into one text column — impossible to filter or report on. | A `multichoice` column, or a related table. |
