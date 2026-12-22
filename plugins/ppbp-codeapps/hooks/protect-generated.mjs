// PreToolUse hook: blocks edits to the generated code of a Power Apps Code App.
//
// Blocked: a file under src/generated/ when one of its parent folders holds power.config.json.
// Everything else passes, and any internal error lets the edit through.
// Works in Claude Code and GitHub Copilot CLI. No dependency.
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const REASON = [
  "src/generated/ is written by the Power Apps tooling: a manual edit is lost at the next generation,",
  "and the code no longer matches the real Dataverse schema or connector.",
  "Regenerate it instead: refresh the data source with the official procedure",
  "(the code-apps-preview add-* skills, such as add-dataverse, or the Power Apps CLI),",
  "or put your code in src/services/ or a mapper that wraps the generated service.",
].join(" ");

const IGNORE_CASE = process.platform === "win32" || process.platform === "darwin";
const GENERATED = new RegExp("/src/generated/", IGNORE_CASE ? "i" : "");

// Claude Code sends { file_path }, Copilot CLI sends { path }, or a patch text naming several files.
function editedFiles(input) {
  if (typeof input === "string") {
    if (input.trimStart().startsWith("{")) return editedFiles(JSON.parse(input));
    return [...input.matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$/gm)].map((match) => match[1]);
  }
  const files = [input?.file_path, input?.path].filter((file) => typeof file === "string" && file !== "");
  const patch = input?.input ?? input?.patch;
  return typeof patch === "string" ? [...files, ...editedFiles(patch)] : files;
}

function isInCodeApp(file) {
  for (let folder = dirname(file); ; folder = dirname(folder)) {
    if (existsSync(join(folder, "power.config.json"))) return true;
    if (folder === dirname(folder)) return false;
  }
}

function isProtected(cwd, file) {
  const path = resolve(cwd, file);
  return GENERATED.test(path.replaceAll("\\", "/")) && isInCodeApp(path);
}

try {
  let raw = "";
  for await (const chunk of process.stdin.setEncoding("utf8")) raw += chunk;
  const event = JSON.parse(raw.replace(/^\uFEFF/, ""));
  const cwd = event.cwd || process.cwd();
  const blocked = editedFiles(event.tool_input).find((file) => isProtected(cwd, file));
  if (blocked) {
    const decision = { permissionDecision: "deny", permissionDecisionReason: `Blocked: ${blocked}. ${REASON}` };
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", ...decision } }));
  }
} catch {
  // Never block an edit because the hook itself failed.
}
