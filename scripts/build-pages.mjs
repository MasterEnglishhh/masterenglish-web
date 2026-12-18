import assert from "node:assert/strict";
import { existsSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const result = spawnSync(
  process.execPath,
  // Turbopack's CSS worker exits before connecting on this Windows toolchain.
  // Keep the Linux/Cloudflare build path unchanged; use the supported bundler locally.
  [
    require.resolve("next/dist/bin/next"),
    "build",
    ...(process.platform === "win32" ? ["--webpack"] : []),
  ],
  {
    stdio: "inherit",
    env: { ...process.env, DEPLOY_TARGET: "cloudflare-pages" },
  }
);
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

// Next 16.4 on Windows leaves backslashes in segment names. The router requests dots.
if (process.platform === "win32") {
  for (const file of readdirSync("out", { recursive: true })) {
    if (!/(?:^|\\)__next\.[^\\]+\\.+\.txt$/.test(file)) continue;
    const target = join(
      "out",
      file.replace(/__next\..+$/, (name) => name.replaceAll("\\", "."))
    );
    assert(!existsSync(target), "Duplicate Pages segment: " + target);
    renameSync(join("out", file), target);
  }
}
