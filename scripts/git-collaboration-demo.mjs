import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

// Use a separate repository so the exercise never changes the project history.
const directory = mkdtempSync(join(tmpdir(), "worksphere-git-demo-"));
function git(args, expected = 0) {
  const result = spawnSync("git", ["-c", "user.name=WorkSphere Demo", "-c", "user.email=demo@example.invalid", ...args], {
    cwd: directory, encoding: "utf8", windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== expected) throw new Error(`git ${args[0]} failed: ${result.stderr || result.stdout}`);
  return result.stdout.trim();
}

git(["init", "-b", "main"]);
const file = join(directory, "project-notes.txt");
writeFileSync(file, "Project status: planned\n");
git(["add", "project-notes.txt"]);
git(["commit", "-m", "Add project notes"]);
git(["switch", "-c", "feature/project-notes"]);
writeFileSync(file, "Project status: in progress\n");
git(["commit", "-am", "Update feature project status"]);
git(["switch", "main"]);
writeFileSync(file, "Project status: scheduled\n");
git(["commit", "-am", "Update scheduled project status"]);
git(["switch", "feature/project-notes"]);
git(["merge", "main"], 1);
assert.match(git(["diff", "--name-only", "--diff-filter=U"]), /project-notes\.txt/);
assert.match(readFileSync(file, "utf8"), /<<<<<<< /);
console.log("Merge conflict reproduced in project-notes.txt");
writeFileSync(file, "Project status: in progress (scheduled)\n");
git(["add", "project-notes.txt"]);
git(["commit", "-m", "Resolve project status merge"]);
assert.equal(git(["status", "--porcelain"]), "");
assert.equal(git(["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ").length, 3);
console.log("Conflict resolved and merge commit verified");
console.log(git(["log", "--oneline", "--graph", "--all"]));
console.log(`Practice repository: ${directory}`);
