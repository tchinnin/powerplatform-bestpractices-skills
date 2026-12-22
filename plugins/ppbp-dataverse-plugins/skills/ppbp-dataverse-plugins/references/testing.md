# Tests: unit tests on agreement, checks in dev

## Unit tests

- **Don't create a unit test project without the user's agreement.** Dataverse has to be
  simulated (`IOrganizationService`, context, images) with a tool such as FakeXrmEasy. That
  is expensive to maintain, and a test that passes on the mock doesn't prove that the
  plug-in works in Dataverse.
- **If tests look useful**, for example for pure logic that never calls Dataverse, ask
  first. Say what would be tested, which tool is needed and what its licence is.
- **If the project already has tests**, keep and maintain them.

## Without unit tests: check in the dev environment

1. **Normal case:** trigger the message and check the resulting data.
2. **Error case:** trigger the business error and check the message the user sees, and that
   the operation is rolled back for a synchronous step.
3. **Trace:** read the plug-in trace log of both executions.

Then **say what was checked and what wasn't**. "It builds" is not a check.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Adding a test project and a mocking library because it looks like good practice. | Ask first, with the scope, the tool and its licence. |
| Deleting or ignoring existing tests. | Keep them green. |
| Reporting a plug-in as working when only the build ran. | Check it in dev, and list what wasn't checked. |
