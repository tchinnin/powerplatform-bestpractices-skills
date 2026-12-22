# Registration: register, update, remove

These rules hold whatever tool registers the plug-ins. The official `dataverse:dv-overview`
skill owns the procedure: the first registration of a package goes through the Web API,
later builds through `pac plugin push`.

## Before any change

1. **Target the dev environment and its unmanaged solution**, nothing else. UAT and prod
   receive packages, steps, images and Custom APIs through the managed solution
   (`ppbp-alm`).
2. **Confirm the target URL and the signed-in accounts with the user.**
   - The Web API uses the Azure CLI token (`az login`, with `--tenant <TENANT_ID>` when the
     account spans several tenants).
   - `pac plugin push` uses the active PAC CLI profile unless it is given an environment.
     Pass the environment explicitly; never rely on what the profile points to.
   - Read the URL from the single place that describes the environment, never from a value
     hard-coded in a script.
3. **Show the exact change** (package, steps, images, Custom APIs) and wait for the user's
   confirmation.

## Keep the registrations reproducible

Prefer a versioned definition of the registrations over clicks in the Plugin Registration
Tool, and commit it with the plug-in's code. Record the package id with the project. Any
tool or format works.

After the change, check that every component is in the dev unmanaged solution.

## Remove a step, an image or a plug-in

> **Destructive.** The business logic that the step or plug-in carries stops running.

- Nothing is deleted automatically, not even when it has disappeared from the definition.
- Ask the user to confirm twice, naming the environment and each component.

### If it is deployed managed downstream: two releases

A plug-in can't be removed while a step still depends on it. When the same solution update
removes both, the import fails on that dependency and the next delivery is blocked.

1. **Release 1: remove the steps.** Keep the plug-in classes in the assembly. Import it as a
   solution **upgrade** in every downstream environment (a plain update removes nothing) and
   check that the steps are gone.
2. **Release 2, later: remove the plug-ins**, once release 1 is installed everywhere. Try it
   first on a managed environment that isn't production.

**If release 2 fails, keep the unused class in the assembly.** Without a step, it never runs.
[Microsoft's documentation](https://learn.microsoft.com/power-platform/alm/plugin-component)
says that a solution upgrade can't delete a single plug-in from an assembly: the whole
assembly has to be replaced by one with a new major version, and its remaining steps moved
to it. Do that only if the class really has to go.

Plan both releases with the user before removing anything in dev. An environment that skips
release 1 hits the same failure.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Registering in UAT, in prod or in a managed solution. | Register in dev's unmanaged solution, then promote the managed solution. |
| `pac plugin push` to whatever environment the profile points to. | Pass the dev environment explicitly, after confirming it with the user. |
| Registering by hand with no recorded definition. | Keep a reproducible, versioned definition. |
| Removing a plug-in and its steps in the same release when they are deployed managed downstream. | Steps in one release, plug-ins in a later one. |
| Pushing a package at each iteration to promote it between environments. | `pac plugin push` is for dev; promotion goes through the solution. |
