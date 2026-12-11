import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, relative, dirname, sep } from "node:path";
import ts from "typescript";

const MAX_FILES_PER_DIR = 12;

/** Ratchet: thu hẹp về [] ở PR 12 (6 → 5 → 3 → 2 → 1 → 0). */
const OVER_12_ALLOWLIST = new Set([
  "src/features/admin/components",
  "src/features/admin/components/content",
  "src/features/auth/components",
  "src/features/marketing/components",
  "src/features/vocabulary/components",
]);

/** Ratchet tạm cho chu kỳ thư mục ngang cũ trước khi chia slice (xóa dần ở PR 6d & PR 8). */
const SLICE_CYCLE_ALLOWLIST = new Set([
  "admin:components<->hooks",
  "auth:components<->hooks",
]);

/** Ratchet CSS trong features/: cấm tạo .css mới từ PR 3, thu hẹp dần khi xóa CSS qua Pha 2. */
const FEATURE_CSS_ALLOWLIST = new Set([
  "src/features/admin/styles/admin.css",
  "src/features/auth/styles/account-menu.css",
  "src/features/auth/styles/auth.css",
  "src/features/learning/styles/learning.css",
  "src/features/marketing/styles/marketing.css",
  "src/features/notifications/styles/notifications.css",
  "src/features/practice/styles/practice.css",
  "src/features/results/styles/results.css",
  "src/features/toeic/styles/toeic.css",
  "src/features/vocabulary/components/pronunciation-player.module.css",
  "src/features/vocabulary/components/typing-shooter/typing-shooter.module.css",
  "src/features/vocabulary/components/vocabulary.module.css",
  "src/features/vocabulary/styles/vocabulary.css",
]);

const root = resolve("src/features");
const features = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const graph = new Map(features.map((name) => [name, new Set()]));
const sliceGraphs = new Map(features.map((name) => [name, new Map()]));
const dirFileCounts = new Map();
const edges = [];
const violations = [];
let files = 0;

function isTestFile(filePath) {
  return /\.(test|spec)\.(ts|tsx)$/.test(filePath);
}

function toPosix(p) {
  return p.split(sep).join("/");
}

function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      scan(file);
      continue;
    }
    if (file.endsWith(".css")) {
      const repoRel = toPosix(relative(process.cwd(), file));
      if (repoRel.startsWith("src/features/") && !FEATURE_CSS_ALLOWLIST.has(repoRel)) {
        violations.push(`New feature CSS file forbidden from PR 3: ${repoRel}`);
      }
      const cssSource = readFileSync(file, "utf8");
      if (/\bbutton-(dark|light|lime)\b/.test(cssSource)) {
        violations.push(`Legacy .button-dark/light/lime class forbidden from PR 4: ${repoRel}`);
      }
      continue;
    }
    if (!/\.(ts|tsx)$/.test(file) || isTestFile(file)) continue;

    const rawSource = readFileSync(file, "utf8");
    if (/\bbutton-(dark|light|lime)\b/.test(rawSource)) {
      const repoRel = toPosix(relative(process.cwd(), file));
      violations.push(`Legacy button-dark/light/lime class forbidden from PR 4: ${repoRel}`);
    }

    const dirRel = toPosix(relative(process.cwd(), dirname(file)));
    dirFileCounts.set(dirRel, (dirFileCounts.get(dirRel) ?? 0) + 1);

    const srcRel = toPosix(relative(resolve("src"), file));
    const inFeatures = srcRel.startsWith("features/");
    const owner = inFeatures ? srcRel.split("/")[1] : null;
    const ownerSlice = inFeatures
      ? srcRel.split("/").length > 3
        ? srcRel.split("/")[2]
        : null
      : null;

    if (owner) {
      files++;
      if (ownerSlice && !sliceGraphs.get(owner).has(ownerSlice)) {
        sliceGraphs.get(owner).set(ownerSlice, new Set());
      }
    }

    const ast = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true
    );
    for (const node of ast.statements) {
      if (
        (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) ||
        !node.moduleSpecifier ||
        !ts.isStringLiteral(node.moduleSpecifier)
      ) {
        continue;
      }
      const specifier = node.moduleSpecifier.text;
      const target = specifier.startsWith("@/")
        ? resolve("src", specifier.slice(2))
        : specifier.startsWith(".")
          ? resolve(dirname(file), specifier)
          : null;
      if (!target) continue;

      const targetFromSrc = toPosix(relative(resolve("src"), target));
      const line = ast.getLineAndCharacterOfPosition(node.getStart()).line + 1;

      if (
        (srcRel.startsWith("components/") ||
          srcRel.startsWith("hooks/") ||
          srcRel.startsWith("lib/")) &&
        (targetFromSrc.startsWith("features/") ||
          targetFromSrc.startsWith("app/"))
      ) {
        violations.push(
          `Shared layer boundary violation: ${srcRel}:${line} imports ${specifier}`
        );
      }

      if (!targetFromSrc.startsWith("features/")) continue;
      const targetParts = targetFromSrc.split("/");
      const dependency = targetParts[1];
      if (!graph.has(dependency)) continue;

      if (!owner || owner !== dependency) {
        // Cross-feature import must only target index.ts (`@/features/<name>`).
        const isPublicEntry =
          targetParts.length === 2 ||
          (targetParts.length === 3 &&
            /^index(\.(ts|tsx))?$/.test(targetParts[2]));
        if (!isPublicEntry) {
          violations.push(
            `Deep cross-feature import: ${srcRel}:${line} imports ${specifier}`
          );
        }
        if (owner) {
          graph.get(owner).add(dependency);
          edges.push({
            from: owner,
            to: dependency,
            source: relative(process.cwd(), file),
            line,
          });
        }
      } else if (owner && ownerSlice) {
        const targetSlice =
          targetParts.length > 3 ? targetParts[2] : null;
        if (targetSlice && targetSlice !== ownerSlice) {
          sliceGraphs.get(owner).get(ownerSlice).add(targetSlice);
        }
      }
    }
  }
}

function findCycle(dependencies) {
  const done = new Set();
  function visit(name, stack) {
    const idx = stack.indexOf(name);
    if (idx !== -1) return [...stack.slice(idx), name];
    if (done.has(name)) return null;
    for (const next of dependencies.get(name) ?? []) {
      const found = visit(next, [...stack, name]);
      if (found) return found;
    }
    done.add(name);
    return null;
  }
  for (const name of dependencies.keys()) {
    const found = visit(name, []);
    if (found) return found;
  }
  return null;
}

function rejectCycles(dependencies, label = "feature") {
  const cycle = findCycle(dependencies);
  if (cycle) {
    throw new Error(`Circular ${label} dependency: ${cycle.join(" -> ")}`);
  }
}

assert.throws(
  () =>
    rejectCycles(
      new Map([
        ["a", new Set(["b"])],
        ["b", new Set(["a"])],
      ])
    ),
  /a -> b -> a/
);

scan(resolve("src"));
rejectCycles(graph, "feature");

const sliceCycles = [];
for (const [feat, sGraph] of sliceGraphs) {
  const cycle = findCycle(sGraph);
  if (!cycle) continue;
  const normalized =
    cycle.length === 3
      ? `${feat}:${[cycle[0], cycle[1]].sort().join("<->")}`
      : `${feat}:${cycle.join("->")}`;
  if (!SLICE_CYCLE_ALLOWLIST.has(normalized)) {
    violations.push(`Circular slice dependency (${feat}): ${cycle.join(" -> ")}`);
  } else {
    sliceCycles.push(normalized);
  }
}

const dirsOver12 = [];
for (const [dir, count] of [...dirFileCounts.entries()].sort()) {
  if (count > MAX_FILES_PER_DIR) {
    dirsOver12.push({ dir, count });
    if (!OVER_12_ALLOWLIST.has(dir)) {
      violations.push(
        `Directory exceeds ${MAX_FILES_PER_DIR} source files (${count}): ${dir}`
      );
    }
  }
}

for (const cssPath of FEATURE_CSS_ALLOWLIST) {
  if (!existsSync(resolve(cssPath))) {
    violations.push(
      `Stale FEATURE_CSS_ALLOWLIST entry (remove deleted file): ${cssPath}`
    );
  }
}

if (existsSync(resolve("src/components")) && existsSync(resolve("src/hooks"))) {
  // Placeholder hook check ready for Phase 1.
}

if (violations.length > 0) {
  throw new Error(
    `Architecture check failed:\n- ${violations.join("\n- ")}`
  );
}

console.log(
  JSON.stringify(
    {
      features: graph.size,
      files,
      dependencies: Object.fromEntries(
        [...graph].map(([key, value]) => [key, [...value].sort()])
      ),
      edges,
      cycles: [],
      sliceCyclesAllowlisted: sliceCycles,
      dirsOver12,
    },
    null,
    2
  )
);
