import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, relative, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const MAX_FILES_PER_DIR = 8;
export const MAX_ESLINT_DISABLES = 16;

export function findOverfullDirs(paths) {
  const counts = new Map();
  for (const file of paths) {
    if (!/\.tsx?$/.test(file)) continue;
    const dir = dirname(file);
    counts.set(dir, (counts.get(dir) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count > MAX_FILES_PER_DIR)
    .sort()
    .map(([dir, count]) => ({ dir, count }));
}

/** Ratchet tạm cho chu kỳ thư mục ngang cũ trước khi chia slice (xóa dần ở PR 8). */
const SLICE_CYCLE_ALLOWLIST = new Set([]);

/** Khóa danh sách CSS lõi ngoài features/. */
export const CORE_CSS_ALLOWLIST = new Set([
  "src/app/globals.css",
  "src/styles/tokens.css",
  "src/styles/theme.css",
  "src/styles/base.css",
  "src/styles/ui.css",
  "src/styles/identity.css",
]);

/** Ratchet CSS trong features/: cấm tạo .css mới từ PR 3, thu hẹp dần khi xóa CSS qua Pha 2. */
export const FEATURE_CSS_ALLOWLIST = new Set([
  "src/features/marketing/styles/marketing.css",
  "src/features/vocabulary/typing-shooter/components/typing-shooter.module.css",
]);

/** Ngoại lệ tường minh cho các hàm auth-core trả kiểu phiên chuyên biệt thay cho ApiResult<T>. */
export const API_NON_RESULT_ALLOWLIST = new Set([
  "src/features/auth/session/session.api.ts#getCurrentUser",
  "src/features/auth/session/session.api.ts#logout",
  "src/features/auth/session/session.api.ts#readAuthActionError",
]);

function isTestFile(filePath) {
  return /\.(test|spec)\.(ts|tsx)$/.test(filePath);
}

function toPosix(p) {
  return p.split(sep).join("/");
}

/** Thu thập cả static import/export lẫn dynamic `import("...")` trong toàn bộ cây AST. */
export function collectModuleSpecifiers(ast) {
  const found = [];
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      found.push({
        specifier: node.moduleSpecifier.text,
        line: ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1,
        dynamic: false,
      });
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length >= 1
    ) {
      const arg = node.arguments[0];
      if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
        found.push({
          specifier: arg.text,
          line: ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1,
          dynamic: true,
        });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return found;
}

/** Kiểm tra mọi hàm async/Promise được export trong `*.api.ts` phải khai báo kiểu trả về `ApiResult`. */
export function checkApiExports(
  ast,
  rawSource,
  repoRel,
  allowlist = API_NON_RESULT_ALLOWLIST,
  seenAllowlist = new Set()
) {
  const apiViolations = [];

  function checkCandidate(name, fnNode, declNode) {
    const isAsync = Boolean(
      fnNode.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)
    );
    const retTypeText = fnNode.type
      ? rawSource.slice(fnNode.type.pos, fnNode.type.end)
      : "";
    const returnsPromise = isAsync || /\bPromise\b/.test(retTypeText);
    if (!returnsPromise) return;

    const key = `${repoRel}#${name}`;
    const returnsApiResult = /\bApiResult\b/.test(retTypeText);
    if (allowlist.has(key)) {
      seenAllowlist.add(key);
      if (returnsApiResult) {
        apiViolations.push(
          `Stale API_NON_RESULT_ALLOWLIST entry (already returns ApiResult): ${key}`
        );
      }
      return;
    }

    if (!returnsApiResult) {
      const line =
        ast.getLineAndCharacterOfPosition(declNode.getStart(ast)).line + 1;
      apiViolations.push(
        `Exported async API function must declare ApiResult return type: ${key}:${line}`
      );
    }
  }

  for (const st of ast.statements) {
    const isExported = Boolean(
      st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    );
    if (!isExported) continue;

    if (ts.isFunctionDeclaration(st) && st.name) {
      checkCandidate(st.name.text, st, st);
    } else if (ts.isVariableStatement(st)) {
      for (const decl of st.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.initializer &&
          (ts.isArrowFunction(decl.initializer) ||
            ts.isFunctionExpression(decl.initializer))
        ) {
          checkCandidate(decl.name.text, decl.initializer, decl);
        }
      }
    }
  }

  return apiViolations;
}

/** Đếm mọi `eslint-disable` trong comment thật (TS/TSX) và cấm block disable toàn tệp. */
export function inspectEslintDisables(rawSource, repoRel, astArg) {
  const ast =
    astArg ??
    ts.createSourceFile(repoRel, rawSource, ts.ScriptTarget.Latest, true);
  const seenPos = new Set();
  const comments = [];

  function record(ranges) {
    if (!ranges) return;
    for (const r of ranges) {
      if (seenPos.has(r.pos)) continue;
      seenPos.add(r.pos);
      comments.push(r);
    }
  }

  function walk(node) {
    const children = node.getChildren(ast);
    if (children.length === 0) {
      record(ts.getLeadingCommentRanges(rawSource, node.pos));
      record(ts.getTrailingCommentRanges(rawSource, node.end));
      return;
    }
    for (const child of children) {
      walk(child);
    }
  }

  walk(ast);

  let count = 0;
  const disableViolations = [];
  for (const r of comments) {
    const text = rawSource.slice(r.pos, r.end);
    if (!/\beslint-disable\b/.test(text)) continue;
    count++;
    if (!/\beslint-disable-(?:next-line|line)\b/.test(text)) {
      const line = ast.getLineAndCharacterOfPosition(r.pos).line + 1;
      disableViolations.push(
        `File-wide or block eslint-disable forbidden (use eslint-disable-next-line): ${repoRel}:${line}`
      );
    }
  }
  return { count, violations: disableViolations };
}

/** Nhận diện CSS class selector (kể cả `div.card` hay `[class*=...]`), bỏ qua nội dung trong `[...]` khác. */
export function isForbiddenCssClassSelector(selector) {
  if (/\[\s*class(?:\s*[~|^$*]?=|\s*\])/i.test(selector)) {
    return true;
  }
  const withoutAttrs = selector.replace(/\[[^\]]*\]/g, "[]");
  return /(?:^|[\s>+~,(a-zA-Z0-9*\]])\.[a-zA-Z_-]/.test(withoutAttrs);
}

/** Quét AST toàn bộ lệnh `.locator(...)` trong tệp E2E để chặn CSS class locator kể cả nhiều dòng. */
export function findForbiddenE2eLocators(
  sourceText,
  filePath = "e2e/test.spec.ts"
) {
  const ast = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );
  const matches = [];

  function extractSelectorText(arg) {
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
      return arg.text;
    }
    if (ts.isTemplateExpression(arg)) {
      return `${arg.head.text}${arg.templateSpans
        .map((span) => `_EXPR_${span.literal.text}`)
        .join("")}`;
    }
    return null;
  }

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "locator" &&
      node.arguments.length >= 1
    ) {
      const selector = extractSelectorText(node.arguments[0]);
      if (selector !== null && isForbiddenCssClassSelector(selector)) {
        const line =
          ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
        matches.push({ line, selector });
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(ast);
  return matches;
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

export function runArchitectureCheck() {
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

  const root = resolve("src/features");
  const features = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const graph = new Map(features.map((name) => [name, new Set()]));
  const sliceGraphs = new Map(features.map((name) => [name, new Map()]));
  const sourcePaths = [];
  const seenApiAllowlist = new Set();
  const edges = [];
  const violations = [];
  let files = 0;
  let eslintDisables = 0;

  function scan(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        scan(file);
        continue;
      }
      if (file.endsWith(".css")) {
        const repoRel = toPosix(relative(process.cwd(), file));
        if (
          !CORE_CSS_ALLOWLIST.has(repoRel) &&
          !FEATURE_CSS_ALLOWLIST.has(repoRel)
        ) {
          violations.push(
            repoRel.startsWith("src/features/")
              ? `New feature CSS file forbidden from PR 3: ${repoRel}`
              : `Unexpected CSS file outside allowlist: ${repoRel}`
          );
        }
        const cssSource = readFileSync(file, "utf8");
        if (/\bbutton-(dark|light|lime)\b/.test(cssSource)) {
          violations.push(
            `Legacy .button-dark/light/lime class forbidden from PR 4: ${repoRel}`
          );
        }
        continue;
      }
      if (!/\.tsx?$/.test(file)) continue;
      const repoRel = toPosix(relative(process.cwd(), file));
      sourcePaths.push(repoRel);
      if (isTestFile(file)) continue;

      const rawSource = readFileSync(file, "utf8");
      if (/\bbutton-(dark|light|lime)\b/.test(rawSource)) {
        violations.push(
          `Legacy button-dark/light/lime class forbidden from PR 4: ${repoRel}`
        );
      }

      const ast = ts.createSourceFile(
        file,
        rawSource,
        ts.ScriptTarget.Latest,
        true
      );

      const disableResult = inspectEslintDisables(rawSource, repoRel, ast);
      eslintDisables += disableResult.count;
      violations.push(...disableResult.violations);

      if (file.endsWith(".api.ts")) {
        violations.push(
          ...checkApiExports(
            ast,
            rawSource,
            repoRel,
            API_NON_RESULT_ALLOWLIST,
            seenApiAllowlist
          )
        );
      }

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

      for (const { specifier, line } of collectModuleSpecifiers(ast)) {
        const target = specifier.startsWith("@/")
          ? resolve("src", specifier.slice(2))
          : specifier.startsWith(".")
            ? resolve(dirname(file), specifier)
            : null;
        if (!target) continue;

        const targetFromSrc = toPosix(relative(resolve("src"), target));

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
          const targetSlice = targetParts.length > 3 ? targetParts[2] : null;
          if (targetSlice && targetSlice !== ownerSlice) {
            sliceGraphs.get(owner).get(ownerSlice).add(targetSlice);
          }
        }
      }
    }
  }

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
      violations.push(
        `Circular slice dependency (${feat}): ${cycle.join(" -> ")}`
      );
    } else {
      sliceCycles.push(normalized);
    }
  }

  const dirsOverLimit = findOverfullDirs(sourcePaths);
  for (const { dir, count } of dirsOverLimit) {
    violations.push(
      `Directory exceeds ${MAX_FILES_PER_DIR} TS/TSX files (${count}): ${dir}`
    );
  }

  for (const cssPath of [...CORE_CSS_ALLOWLIST, ...FEATURE_CSS_ALLOWLIST]) {
    if (!existsSync(resolve(cssPath))) {
      violations.push(
        `Stale CSS allowlist entry (remove deleted file): ${cssPath}`
      );
    }
  }

  for (const allowKey of API_NON_RESULT_ALLOWLIST) {
    if (!seenApiAllowlist.has(allowKey)) {
      violations.push(
        `Stale API_NON_RESULT_ALLOWLIST entry (remove missing function): ${allowKey}`
      );
    }
  }

  if (eslintDisables > MAX_ESLINT_DISABLES) {
    violations.push(
      `ESLint disable budget exceeded (${eslintDisables} > ${MAX_ESLINT_DISABLES})`
    );
  }

  // Chống over-nesting (thư mục chỉ có 1 file nguồn) cho src/lib/* và slice cấp 1 src/features/<feat>/<slice>.
  function checkSingleFileDirs(baseDir) {
    if (!existsSync(baseDir)) return;
    for (const entry of readdirSync(baseDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const childDir = resolve(baseDir, entry.name);
      const entries = readdirSync(childDir, { withFileTypes: true });
      const hasSubdir = entries.some((e) => e.isDirectory());
      if (hasSubdir) continue;
      const sourceFiles = entries.filter(
        (e) => e.isFile() && /\.(ts|tsx)$/.test(e.name) && !isTestFile(e.name)
      );
      if (sourceFiles.length === 1) {
        violations.push(
          `Single-file directory forbidden (flatten it): ${toPosix(relative(process.cwd(), childDir))}`
        );
      }
    }
  }

  checkSingleFileDirs(resolve("src/lib"));
  for (const feat of features) {
    checkSingleFileDirs(resolve("src/features", feat));
  }

  // Khóa E2E CSS locator bằng AST trên e2e/**/*.spec.ts.
  function scanE2eLocators(dir) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        scanE2eLocators(file);
        continue;
      }
      if (!file.endsWith(".spec.ts")) continue;
      const sourceText = readFileSync(file, "utf8");
      for (const hit of findForbiddenE2eLocators(sourceText, file)) {
        violations.push(
          `E2E CSS class locator forbidden (use getByRole/getByLabel/getByTestId): ${toPosix(relative(process.cwd(), file))}:${hit.line} (${hit.selector})`
        );
      }
    }
  }
  scanE2eLocators(resolve("e2e"));

  if (violations.length > 0) {
    throw new Error(`Architecture check failed:\n- ${violations.join("\n- ")}`);
  }

  return {
    features: graph.size,
    files,
    dependencies: Object.fromEntries(
      [...graph].map(([key, value]) => [key, [...value].sort()])
    ),
    edges,
    cycles: [],
    sliceCyclesAllowlisted: sliceCycles,
    dirsOverLimit,
    eslintDisables,
    maxEslintDisables: MAX_ESLINT_DISABLES,
  };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  console.log(JSON.stringify(runArchitectureCheck(), null, 2));
}
