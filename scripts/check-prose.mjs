// Checks copy against the mechanical rules in AGENTS.md ("Hard rules" and
// "Words and patterns to cut"). By default only lines added since the base
// branch are checked, so copy that predates the guide does not fail the run.
//
//   bun run check:prose                 lines added since main
//   bun run check:prose --all           every line of every tracked file
//   bun run check:prose --base <ref>    lines added since <ref>
//   bun run check:prose <file>          limit the run to the named file

import { checkCharacters, checkProse } from "../lib/prose.ts";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const TEXT_EXTENSIONS =
  /\.(md|mdc|json|ts|tsx|js|jsx|mjs|cjs|css|yml|yaml|txt)$/;
const IGNORED_PATHS = /^(node_modules\/|convex\/_generated\/|public\/)|(^|\/)bun\.lock$/;

function git(...args) {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

function lines(output) {
  return (output ?? "").split("\n").filter(Boolean);
}

function parseArgs(argv) {
  const options = { all: false, base: undefined, files: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--all") {
      options.all = true;
    } else if (arg === "--base") {
      options.base = argv[index + 1];
      index += 1;
    } else {
      options.files.push(arg);
    }
  }
  return options;
}

function resolveBase(explicitBase) {
  if (explicitBase) {
    return explicitBase;
  }
  for (const candidate of ["origin/main", "main"]) {
    const mergeBase = git("merge-base", "HEAD", candidate);
    if (mergeBase) {
      return mergeBase.trim();
    }
  }
  return "HEAD";
}

// Returns the set of added line numbers, or null when the whole file is new.
function addedLineNumbers(base, file, untracked) {
  if (untracked.has(file)) {
    return null;
  }
  const diff = git("diff", "--unified=0", base, "--", file);
  if (diff === null) {
    return null;
  }
  const added = new Set();
  for (const match of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(match[1]);
    const count = match[2] === undefined ? 1 : Number(match[2]);
    for (let offset = 0; offset < count; offset += 1) {
      added.add(start + offset);
    }
  }
  return added;
}

function kindOf(file) {
  if (/\.(md|mdc)$/.test(file)) {
    return "markdown";
  }
  if (/^data\/.*\.json$/.test(file)) {
    return "story";
  }
  return "code";
}

// Blanks out fenced blocks, inline code and link targets, which hold
// identifiers and quoted counter-examples.
function markdownProse(fileLines, file) {
  // Next.js and Convex rewrite these blocks when a development server starts.
  if (file === "AGENTS.md") {
    for (const name of [
      "nextjs-agent-rules",
      "nextjs-agent-upgrade",
      "convex-agent-rules",
    ]) {
      const start = fileLines.indexOf(`<!-- BEGIN:${name} -->`);
      const end = fileLines.indexOf(`<!-- END:${name} -->`, start + 1);
      if (start >= 0 && end > start) fileLines.fill("", start, end + 1);
    }
  }
  let inFence = false;
  return fileLines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return "";
    }
    if (inFence) {
      return "";
    }
    return line
      .replace(/`[^`]*`/g, "")
      .replace(/\]\([^)]*\)/g, "]")
      .replace(/https?:\/\/\S+/g, "");
  });
}

const root = git("rev-parse", "--show-toplevel");
if (!root) {
  console.error("check-prose: not inside a git repository");
  process.exit(2);
}
process.chdir(root.trim());

const options = parseArgs(process.argv.slice(2));
const base = resolveBase(options.base);
const untracked = new Set(lines(git("ls-files", "--others", "--exclude-standard")));

let files;
if (options.files.length > 0) {
  files = options.files;
} else if (options.all) {
  files = lines(git("ls-files"));
} else {
  files = [
    ...lines(git("diff", "--name-only", "--diff-filter=AMR", base)),
    ...untracked,
  ];
}
files = [...new Set(files)].filter(
  (file) =>
    TEXT_EXTENSIONS.test(file) && !IGNORED_PATHS.test(file) && existsSync(file),
);

const findings = [];
for (const file of files) {
  const kind = kindOf(file);
  const rawLines = readFileSync(file, "utf8").split("\n");
  const proseLines =
    kind === "markdown" ? markdownProse(rawLines, file) : kind === "story" ? rawLines : null;
  const added = options.all ? null : addedLineNumbers(base, file, untracked);

  rawLines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    if (added && !added.has(lineNumber)) {
      return;
    }
    const problems = checkCharacters(rawLine);
    if (proseLines) {
      problems.push(...checkProse(proseLines[index], kind));
    }
    for (const problem of problems) {
      findings.push(`${file}:${lineNumber}: ${problem}`);
    }
  });
}

if (findings.length > 0) {
  console.error(findings.join("\n"));
  console.error(
    `\ncheck-prose: ${findings.length} problem(s) in ${files.length} file(s). See "Writing prose in Pilgrim" in AGENTS.md.`,
  );
  process.exit(1);
}

console.log(
  `check-prose: ${files.length} file(s) clean${options.all ? "" : ` (lines added since ${base.slice(0, 12)})`}.`,
);
