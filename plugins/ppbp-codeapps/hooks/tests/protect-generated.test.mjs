// Offline tests: node --test plugins/ppbp-codeapps/hooks/tests/protect-generated.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const HOOK = fileURLToPath(new URL("../protect-generated.mjs", import.meta.url));
let root, app, library;

before(() => {
  root = mkdtempSync(join(tmpdir(), "ppbp codeapps ")); // the space is deliberate
  app = join(root, "my app");
  library = join(root, "library");
  for (const folder of [app, library]) mkdirSync(join(folder, "src", "generated", "services"), { recursive: true });
  writeFileSync(join(app, "power.config.json"), "{}");
});
after(() => rmSync(root, { recursive: true, force: true }));

function runRaw(stdin) {
  const result = spawnSync(process.execPath, [HOOK], { input: stdin, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const run = (tool_input, cwd = app) =>
  runRaw(JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Edit", cwd, tool_input }));

function assertBlocked(output) {
  const { hookSpecificOutput: decision } = JSON.parse(output);
  assert.equal(decision.hookEventName, "PreToolUse");
  assert.equal(decision.permissionDecision, "deny");
  assert.match(decision.permissionDecisionReason, /manual edit is lost/);
  assert.match(decision.permissionDecisionReason, /Regenerate/);
}

test("blocks an existing or a new generated file (Claude Code payload)", () => {
  assertBlocked(run({ file_path: join(app, "src", "generated", "services", "A.ts") }));
});

test("blocks the Copilot CLI payload", () => {
  assertBlocked(run({ path: join(app, "src", "generated", "index.ts") }));
});

test("blocks relative paths, resolved from cwd", () => {
  assertBlocked(run({ file_path: "src/generated/services/A.ts" }));
  assertBlocked(run({ file_path: "src/services/../generated/A.ts" }));
});

test("blocks a patch that touches a generated file", () => {
  const patch = (file) => `*** Begin Patch\n*** Update File: ${file}\n@@\n-a\n+b\n*** End Patch`;
  assertBlocked(run(patch("src/generated/A.ts")));
  assertBlocked(run({ input: patch("src/generated/A.ts") }));
  assert.equal(run(patch("src/services/a.ts")), "");
});

test("blocks Windows separators", { skip: process.platform !== "win32" }, () => {
  assertBlocked(run({ file_path: `${app}\\src\\generated\\services\\A.ts` }));
});

test("lets every other file through", () => {
  assert.equal(run({ file_path: join(app, "src", "services", "a.ts") }), "");
  assert.equal(run({ file_path: join(app, "src", "generated-notes.md") }), "");
  assert.equal(run({ file_path: join(app, "generated", "a.ts") }), "");
});

test("lets src/generated/ through outside a Code App", () => {
  assert.equal(run({ file_path: join(library, "src", "generated", "a.ts") }, library), "");
});

test("never blocks on an unexpected input", () => {
  for (const stdin of ["", "not json", "null", "{}", '{"tool_input":null}', '{"tool_input":{"file_path":42}}', '{"tool_input":"{"}'])
    assert.equal(runRaw(stdin), "");
});

test("never blocks without Node", { skip: process.platform === "win32" }, () => {
  const config = JSON.parse(readFileSync(new URL("../hooks.json", import.meta.url), "utf8"));
  const { command } = config.hooks.PreToolUse[0].hooks[0];
  const result = spawnSync("/bin/sh", ["-c", command], { env: { PATH: "" }, input: "{}", encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "");
});
