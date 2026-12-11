#!/usr/bin/env node
// Usage: node check-structure.mjs [project-root]
// Exit code: 0 = clean, 1 = violations, 2 = could not check.
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const MAX_DEPTH = 3; // folder levels below src/ and public/
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const GENERATED = new Set(["node_modules", "out", "dist", "build", "coverage"]);
const BELONGS_IN_SRC = new Set([
  "app", "pages", "components", "sections", "layouts", "lib", "utils",
  "hooks", "styles", "vendors", "context", "store", "services", "types",
]);

const root = resolve(process.argv[2] ?? ".");
const problems = [];

if (!existsSync(join(root, "package.json"))) {
  console.error(`No package.json in ${root}. Pass the project root.`);
  process.exit(2);
}

const folders = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith(".") && name !== "node_modules")
    .sort();

// Strip framework syntax: [slug] [...slug] [[...slug]] (group) @slot _private (.)route
const bareName = (name) =>
  name
    .replace(/^(\(\.{1,3}\))+/, "")
    .replace(/^\[{1,2}(?:\.\.\.)?(.+?)\]{1,2}$/, "$1")
    .replace(/^\((.+)\)$/, "$1")
    .replace(/^[@_]/, "");

const checkName = (name, path) => {
  if (!KEBAB.test(bareName(name))) {
    problems.push(`name     ${path}/  (use lowercase words joined by hyphens)`);
  }
};

const walk = (dir, path, depth) => {
  for (const name of folders(dir)) {
    const childPath = `${path}/${name}`;
    checkName(name, childPath);
    if (depth + 1 > MAX_DEPTH) {
      // Report the first folder past the limit, not everything beneath it.
      problems.push(`depth    ${childPath}/  (more than ${MAX_DEPTH} levels below ${path.split("/")[0]}/)`);
      continue;
    }
    walk(join(dir, name), childPath, depth + 1);
  }
};

if (!existsSync(join(root, "src"))) {
  problems.push("missing  src/");
}

for (const name of folders(root)) {
  if (GENERATED.has(name)) continue;
  checkName(name, name);
  if (BELONGS_IN_SRC.has(name.toLowerCase())) {
    problems.push(`outside  ${name}/  (move into src/)`);
  }
  if (name === "src" || name === "public") walk(join(root, name), name, 0);
}

if (!readdirSync(root).includes("folder-structure.md")) {
  problems.push("missing  folder-structure.md");
}

if (problems.length === 0) {
  console.log("Folder structure OK.");
} else {
  console.log(problems.join("\n"));
  console.log(`\n${problems.length} problem(s).`);
  process.exitCode = 1;
}
