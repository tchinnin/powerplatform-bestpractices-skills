# Review of a data model (read-only)

A review only judges a model; it never changes one. Tooling and the platform catch
mechanical errors. The review covers the **judgement** a machine can't make: whether the
column type fits the business meaning, whether a Choice is really closed, whether a lookup
should cascade, whether the ownership and security model make sense, and whether the model
is documented.

**Rule source:** this skill only. Read these files before reviewing, and don't invent rules:

| Area | Source |
|---|---|
| Mandatory rules, defaults | `SKILL.md` |
| Names and language | [`naming.md`](naming.md) |
| Ownership, primary column, cascade, security, auditing | [`tables.md`](tables.md) |
| Column types (including `money` and auditing) | [`columns.md`](columns.md) |
| Global Choices | [`choices.md`](choices.md) |
| Documentation | [`model-doc.md`](model-doc.md) |

If you find a real problem that no rule covers, report it as 💡 and suggest adding it here.

## Procedure

1. **Normalise the input.** It can be a model document, schema-as-code files of any tool, an
   exported solution's `customizations.xml`, a metadata dump or pasted content. Build one
   view: tables (ownership, primary column), columns (type, constraints, description),
   global Choices (options), lookups (target, cascade) and keys. Don't query an environment
   and don't export solutions. If there is nothing to review, ask for the model.
2. **Announce the scope:** *"Reviewing N tables, M global Choices from <source>."*
3. **Apply every rule** from the sources above. Rules tied to a file format apply only when
   that format is the input.
4. **Report**, sorted by severity, with one concrete fix per finding:

```
Dataverse model review — <source> — 4 tables, 3 Choices

❌ Errors (fix before apply)
  • prfx_crm_Order.prfx_Status — text column for a closed list of values
    Rule (columns.md): closed lists are global Choices.
    → Choice column bound to the global Choice prfx_crm_choice_OrderStatus

⚠️ Best practices
  • prfx_crm_Order.prfx_CustomerId — parental cascade on a non-composition link
    Rule (tables.md): explicit cascade, "Remove Link" by default.
    → Delete behaviour: Remove Link

💡 Suggestions
  • prfx_crm_choice_OrderStatus — options without colors.

Summary: 1 error, 1 best practice, 1 suggestion.
```

| Level | Meaning |
|---|---|
| ❌ Error | Breaks a hard rule. The model shouldn't be applied as it is. |
| ⚠️ Best practice | Breaks a convention. Fix it unless there's an explicit justification. |
| 💡 Suggestion | Optional improvement. |

5. **Hand off.**
   - A model that isn't applied yet: the fixes go through the project's usual schema change
     path, with the user's confirmation ([`changes.md`](changes.md)).
   - An existing environment or solution: present findings. Point out that some fixes, such
     as ownership, column type or primary column, can't be applied in place.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Editing the model or applying changes during a review. | Read-only; hand the fixes off. |
| Reporting conventions that are respected. | Real deviations only, no false positives. |
| Raising a 💡 to ❌ to push a preference. | Keep the severity the rule implies. |
| Inventing rules that aren't in this skill. | Report as 💡 and propose adding the rule. |
| Fetching metadata from an environment yourself. | Ask the user for the input, or use the project's model. |
