// @vitest-environment node
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";
import { describe, it } from "vitest";

const repoRoot = path.resolve(__dirname, "../..");

function listCssFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listCssFiles(full, out);
    else if (entry.name.endsWith(".css")) out.push(full);
  }
  return out;
}

describe("CSS Cascade Firewall (@layer) & Token Bridge (@theme inline)", () => {
  it("compiles globals.css with theme < base < legacy < components < utilities and Tailwind utilities winning over @layer legacy", async () => {
    const entryCss = `
@import "./src/app/globals.css";
@source inline("bg-paper p-2 text-ink bg-indigo font-sans rounded-pill");
`;
    const result = await postcss([tailwindcss()]).process(entryCss, {
      from: path.join(repoRoot, "__cascade-check__.css"),
    });
    const root = result.root;

    const topLayers: string[] = [];
    root.walkAtRules("layer", (rule) => {
      if (rule.parent === root) {
        for (const name of rule.params.split(",")) {
          const clean = name.trim();
          if (clean && !topLayers.includes(clean)) topLayers.push(clean);
        }
      }
    });

    const idx = (layer: string) => topLayers.indexOf(layer);
    for (const required of [
      "theme",
      "base",
      "legacy",
      "components",
      "utilities",
    ]) {
      assert.notEqual(
        idx(required),
        -1,
        `Expected @layer ${required} in compiled CSS`
      );
    }
    assert.ok(idx("theme") < idx("base"));
    assert.ok(idx("base") < idx("legacy"));
    assert.ok(idx("legacy") < idx("components"));
    assert.ok(idx("components") < idx("utilities"));

    let legacyGlassCount = 0;
    let legacyHeadingCount = 0;
    let utilityBgPaperVar = "";
    let utilityTextInkVar = "";
    let utilityPadCount = 0;

    root.walkAtRules("layer", (layerRule) => {
      const layerName = layerRule.params.trim();
      layerRule.walkRules((rule) => {
        if (layerName === "legacy") {
          if (rule.selector.includes(".glass-card")) legacyGlassCount++;
          if (rule.selector.includes(".page-heading")) legacyHeadingCount++;
        }
        if (layerName === "utilities") {
          if (rule.selector === ".bg-paper") {
            rule.walkDecls("background-color", (d) => {
              utilityBgPaperVar = d.value;
            });
          }
          if (rule.selector === ".text-ink") {
            rule.walkDecls("color", (d) => {
              utilityTextInkVar = d.value;
            });
          }
          if (rule.selector === ".p-2") utilityPadCount++;
        }
      });
    });

    assert.ok(
      legacyGlassCount >= 1,
      ".glass-card must be wrapped inside @layer legacy"
    );
    assert.ok(
      legacyHeadingCount >= 1,
      ".page-heading must be wrapped inside @layer legacy"
    );
    assert.doesNotMatch(result.css, /\.btn-primary\b/);
    assert.equal(utilityBgPaperVar, "var(--paper)");
    assert.equal(utilityTextInkVar, "var(--ink)");
    assert.ok(
      utilityPadCount >= 1,
      ".p-2 utility must live inside @layer utilities"
    );
  });

  it("keeps every legacy stylesheet inside @layer legacy and isolates tokens/base resets cleanly", () => {
    const allCss = listCssFiles(path.join(repoRoot, "src"));
    const excluded = new Set([
      "src/app/globals.css",
      "src/styles/tokens.css",
      "src/styles/theme.css",
      "src/styles/base.css",
    ]);

    for (const abs of allCss) {
      const rel = path.relative(repoRoot, abs).replace(/\\/g, "/");
      if (excluded.has(rel)) continue;
      const content = readFileSync(abs, "utf8");
      assert.match(
        content,
        /^\s*@layer\s+legacy\s*\{/,
        `${rel} must be wrapped in @layer legacy`
      );
    }

    const baseCss = readFileSync(
      path.join(repoRoot, "src/styles/base.css"),
      "utf8"
    );
    assert.match(baseCss, /^\s*@layer\s+base\s*\{/);
    assert.match(baseCss, /@layer\s+legacy\s*\{/);
    assert.ok(existsSync(path.join(repoRoot, "src/styles/tokens.css")));
    assert.ok(existsSync(path.join(repoRoot, "src/styles/theme.css")));
  });
});
