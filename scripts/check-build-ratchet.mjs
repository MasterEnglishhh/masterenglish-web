import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

export const MIN_HTML_COUNT = 29;
export const MAX_LANDING_INCREMENTAL_BYTES = 30 * 1024;
export const MAX_LANDING_TOTAL_BYTES = 260 * 1024;

function toPosix(p) {
  return p.split(sep).join("/");
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Suy ra danh sách file `.html` tĩnh bắt buộc từ các `page.tsx` trong `src/app/`. */
export function expectedHtmlRoutesFromAppDir(appDir) {
  const routes = new Set(["404.html", "_not-found.html"]);
  for (const file of walkFiles(appDir)) {
    if (!file.endsWith(`${sep}page.tsx`) && !file.endsWith("/page.tsx")) {
      continue;
    }
    const dirRel = toPosix(relative(appDir, dirname(file)));
    const segments = dirRel
      ? dirRel
          .split("/")
          .filter((seg) => seg.length > 0 && !/^\(.*\)$/.test(seg))
      : [];
    routes.add(
      segments.length === 0 ? "index.html" : `${segments.join("/")}.html`
    );
  }
  return [...routes].sort();
}

/** Trích các `<script src>` hiện đại (bỏ `noModule` polyfills) từ HTML xuất tĩnh. */
export function extractModernScriptChunks(html) {
  const chunks = [];
  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = match[1];
    if (/\bnomodule\b/i.test(attrs)) continue;
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!srcMatch) continue;
    const src = srcMatch[1];
    if (src.startsWith("/_next/static/chunks/") && src.endsWith(".js")) {
      chunks.push(src);
    }
  }
  return [...new Set(chunks)];
}

/** Kiểm tra toàn vẹn route tĩnh và ngân sách JS Landing trên `out/`. */
export function evaluateBuildRatchet({
  outDir = resolve("out"),
  appDir = resolve("src/app"),
  minHtmlCount = MIN_HTML_COUNT,
  maxLandingIncrementalBytes = MAX_LANDING_INCREMENTAL_BYTES,
  maxLandingTotalBytes = MAX_LANDING_TOTAL_BYTES,
} = {}) {
  if (!existsSync(outDir)) {
    throw new Error(
      `Build ratchet failed: missing export directory ${outDir}. Run npm run build:pages first.`
    );
  }

  const violations = [];
  const htmlFiles = walkFiles(outDir)
    .filter((f) => f.endsWith(".html"))
    .map((f) => toPosix(relative(outDir, f)))
    .sort();
  const actualHtmlSet = new Set(htmlFiles);

  if (htmlFiles.length < minHtmlCount) {
    violations.push(
      `Exported HTML count regressed (${htmlFiles.length} < ${minHtmlCount})`
    );
  }

  const expectedRoutes = expectedHtmlRoutesFromAppDir(appDir);
  for (const routeHtml of expectedRoutes) {
    if (!actualHtmlSet.has(routeHtml)) {
      violations.push(`Missing exported HTML route: ${routeHtml}`);
    }
  }

  const indexPath = join(outDir, "index.html");
  const privacyPath = join(outDir, "privacy.html");
  let landingIncrementalBytes = 0;
  let landingTotalBytes = 0;
  let incrementalChunks = [];

  if (!existsSync(indexPath)) {
    violations.push("Missing out/index.html for Landing JS budget check");
  }
  if (!existsSync(privacyPath)) {
    violations.push(
      "Missing out/privacy.html baseline for Landing JS budget check"
    );
  }

  if (existsSync(indexPath) && existsSync(privacyPath)) {
    const chunkGzipBytes = (chunkUrl) => {
      const chunkPath = join(outDir, chunkUrl.replace(/^\/+/, ""));
      if (!existsSync(chunkPath)) {
        violations.push(`Referenced script chunk missing in out/: ${chunkUrl}`);
        return 0;
      }
      return gzipSync(readFileSync(chunkPath)).length;
    };

    const indexChunks = extractModernScriptChunks(
      readFileSync(indexPath, "utf8")
    );
    const privacySet = new Set(
      extractModernScriptChunks(readFileSync(privacyPath, "utf8"))
    );

    if (indexChunks.length === 0) {
      violations.push("No modern script chunks found in out/index.html");
    }

    for (const chunk of indexChunks) {
      landingTotalBytes += chunkGzipBytes(chunk);
    }

    incrementalChunks = indexChunks.filter((chunk) => !privacySet.has(chunk));
    for (const chunk of incrementalChunks) {
      landingIncrementalBytes += chunkGzipBytes(chunk);
    }

    if (landingIncrementalBytes > maxLandingIncrementalBytes) {
      violations.push(
        `Landing incremental JS budget exceeded: ${(landingIncrementalBytes / 1024).toFixed(2)} KB > ${(maxLandingIncrementalBytes / 1024).toFixed(2)} KB gzip`
      );
    }
    if (landingTotalBytes > maxLandingTotalBytes) {
      violations.push(
        `Landing total modern JS budget exceeded: ${(landingTotalBytes / 1024).toFixed(2)} KB > ${(maxLandingTotalBytes / 1024).toFixed(2)} KB gzip`
      );
    }
  }

  if (violations.length > 0) {
    throw new Error(`Build ratchet failed:\n- ${violations.join("\n- ")}`);
  }

  return {
    htmlCount: htmlFiles.length,
    minHtmlCount,
    expectedRoutesCount: expectedRoutes.length,
    landingIncrementalKb: Number((landingIncrementalBytes / 1024).toFixed(2)),
    maxLandingIncrementalKb: Number(
      (maxLandingIncrementalBytes / 1024).toFixed(2)
    ),
    landingTotalKb: Number((landingTotalBytes / 1024).toFixed(2)),
    maxLandingTotalKb: Number((maxLandingTotalBytes / 1024).toFixed(2)),
    incrementalChunks,
  };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  console.log(JSON.stringify(evaluateBuildRatchet(), null, 2));
}
