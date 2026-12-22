# Changes: apply or delete in an environment

These rules hold whatever tool applies the change.

## Before applying

1. **Target the dev environment and its unmanaged solution**, nothing else. UAT and prod
   receive the change through the managed solution (`ppbp-alm`).
2. **Confirm the target URL and the signed-in account with the user.** Python tooling uses
   the Azure CLI token (`az login`, with `--tenant <TENANT_ID>` when the account spans
   several tenants). Read the URL from the single place that describes the environment,
   never from a value hard-coded in a script.
3. **Show the exact change** — objects, names, types, ownership, cascade — and wait for the
   user's confirmation.

Prefer a reproducible, versioned definition of the change over one-off clicks or ad-hoc
scripts. Any tool or format works.

## After applying

- Check that every object is in the dev unmanaged solution.
- Update the model document in the same change ([`model-doc.md`](model-doc.md)).

## Deleting

> **Destructive.** Deleting a table or a column deletes its data.

- Nothing is ever deleted automatically, not even when it has disappeared from the
  definition.
- Ask the user to confirm twice, naming the environment and each object.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Unrecorded clicks or one-off scripts that create or change tables, columns or Choices. | A reproducible, versioned definition, shown to the user before it is applied. |
| Applying a change the user hasn't confirmed. | Show it first, then apply. |
| Changing the schema in UAT, in prod or in a managed solution. | Change dev's unmanaged solution, then promote it. |
| Changing the schema without confirming the URL and the account. | Confirm both first. |
| Changing the schema without updating the model document. | Update both in the same change. |
