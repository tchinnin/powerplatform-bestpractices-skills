# Deployment: environments, order, validation, approval

The official `dataverse:dv-solution` skill owns the export and import commands. This file
covers how to organise a deployment, by hand or in a pipeline.

## Environments

Environments are **promotion stages, not workspaces**. Only dev is used for active
development, with unmanaged solutions. UAT and prod receive managed solutions, never manual
changes.

- Use the same stage names everywhere: `dev`, `uat`, `prod`.
- Describe each environment (URL, tenant, stage) in one place, without secrets, and read it
  from there.

## Sequence

1. **Export from dev** as managed, or pack the managed solution from its source
   ([`source-control.md`](source-control.md)).
2. **Validate** before importing: run the solution checker (`pac solution check` or
   equivalent) to catch errors early.
3. **Import to UAT**, solution by solution, in the exact order of the dependency graph. If
   `Base` must precede `Core`, the deployment enforces it explicitly.
4. **Test in UAT.**
5. **Get an explicit approval for prod**, separate from the one for UAT.
6. **Import to prod** the same versions, in the same order.

Pin the exact version of each solution ([`solutions.md`](solutions.md)); don't rely on
"latest".

## Pipeline

Prefer a pipeline to manual imports for every environment other than dev: manual imports
bypass version tracking and the audit trail.

- One stage per environment, with its own approval gate.
- The dependency graph is encoded as sequential steps.
- The target URL is read from the environment's description. Credentials stay in service
  connections or secrets scoped to each stage, never in the pipeline file.

## Removing components

A solution upgrade fails when it removes a component that another one still needs. Plug-ins
are the common case: remove the steps in one release, then the plug-ins in a later one
(`ppbp-dataverse-plugins`).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Importing by hand to UAT or prod. | Deploy through the pipeline. |
| Editing or importing unmanaged solutions in UAT or prod. | Managed only. |
| Importing without following the dependencies. | Encode the full graph as sequential steps. |
| One stage for both UAT and prod. | Separate stages and approvals; prod needs an explicit sign-off. |
| Environment URLs hard-coded in the pipeline. | Read them from the environment's description; credentials in service connections scoped per stage. |
| Stages named differently in the pipelines and the documentation (`test`, `qa`, `staging`…). | `dev`, `uat`, `prod` everywhere. |
