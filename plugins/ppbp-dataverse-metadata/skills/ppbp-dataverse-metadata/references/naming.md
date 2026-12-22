# Naming: tables, columns, global Choices

## Core rule

It applies to every schema object: tables, columns and global Choices.

| Name type | Language | Audience |
|---|---|---|
| Display Name | Environment's primary language | End users |
| Description | Environment's primary language | End users / makers |
| Schema Name | English | Developers, integrations, code |

**Why:** Dataverse manages label translations natively. Keeping labels in the primary
language prevents inconsistencies on export/import. English schema names guarantee code
readability regardless of the environment's language.

- **Prefix every custom object** with the publisher prefix (`prfx_`), to avoid collisions
  with future out-of-the-box fields. The prefix comes from the solution publisher: if it
  isn't known, ask the user.
- **Set a meaningful Display Name and Description on every object.** They surface in Power
  Apps and Copilot Studio without code. The description is functional (what it does for the
  business), not technical.
- **Shared environment** (several projects under the same publisher): add a project code to
  table and Choice names, to avoid collisions. Ask the user for it.

## Tables

- **Display Name:** functional, not technical. **Singular**: Dataverse generates the plural.
  - **DO:** `Order`, `Customer`, `Invoice`
  - **DO NOT:** `Orders`, `tbl_Order`, `Commande` (in an English environment)
- **Schema Name** in a shared environment: `{PublisherPrefix}_{ProjectCode}_{TableName}`.
  Example: publisher `prfx`, project `code`, table `Order` → `prfx_code_Order`.

## Columns

- **Display Name:** functional, not technical.
- **Schema Name:**
  - **No project code**: the parent table already carries the project context.
  - **No junction words** (`of`, `for`, `the`, …).
  - Stay **concise but explicit**.
  - Apply the convention of the type:

| Column type | Convention | Example |
|---|---|---|
| Lookup | Suffix `Id` | `prfx_CustomerId` |
| Choice (OptionSet) | Suffix `Code` | `prfx_StatusCode` |
| Boolean | Prefix verb (`Is`, `Has`) | `prfx_IsActive`, `prfx_HasApproval` |
| Other types | No specific convention | `prfx_OrderDate`, `prfx_Amount` |

> **Only lookup columns take the `Id` suffix.** A regular column must never end in `Id`: it
> collides with the navigation property Dataverse generates for lookups. For a business
> identifier in a regular column, use another stem (`prfx_SourceRef`, not `prfx_SourceId`).

## Global Choices

- **Display Name:** functional, ends with ` Choice`.
  - **DO:** `Project Status Choice`, `Invoice Type Choice`
  - **DO NOT:** `ProjectStatus`, `Status` (ambiguous, no type marker)
- **Schema Name:** contains `_choice_` as a type segment. In a shared environment, it
  includes the project code:

  ```
  {PublisherPrefix}_choice_{ChoiceName}                    — single-project environment
  {PublisherPrefix}_{ProjectCode}_choice_{ChoiceName}      — shared environment
  ```

  Example: `Project Status Choice` → `prfx_choice_ProjectStatus` (or
  `prfx_code_choice_ProjectStatus` in a shared environment).
- **Translations:** use native Dataverse translations. Never duplicate a global Choice to
  work around language differences.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Display Names in English in a non-English environment. | The environment's primary language. |
| Project code in a column's Schema Name. | Only on the table and the Choice. |
| Numbered columns (`prfx_Field1`, `prfx_Field2`). | Semantic names; a related table if the list grows. |
| A Choice without the ` Choice` suffix — hard to tell from a table in the UI. | `Invoice Type Choice`. |
| `_choice_` missing from the Schema Name — the type is invisible in code and API queries. | Always include `_choice_`. |
| One global Choice per language. | One global Choice with native translations. |
