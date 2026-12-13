import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Phụ thuộc một chiều: app → features → components / hooks / lib.
 * - Mỗi feature chỉ lộ ra `index.ts`; bên ngoài không import sâu vào thư mục của nó.
 * - `auth` là nền: các feature khác chỉ được dùng `auth` (qua index), không dùng nhau.
 * - `components/`, `hooks/` và `lib/` không biết gì về `features/` hay `app/`.
 */
const featuresDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "src/features"
);
const features = readdirSync(featuresDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const featureSet = new Set(features);
const indexOf = (name) => `./${name}/index.ts`;
const featureDependencies = {
  grammar: ["learning", "practice"],
  practice: ["learning"],
  toeic: ["practice"],
  // learning: chỉ để ghi phút ôn flashcard bằng useStudySession, như grammar và practice.
  vocabulary: ["practice", "learning"],
  results: ["practice", "vocabulary"],
};

for (const [owner, deps] of Object.entries(featureDependencies)) {
  if (!featureSet.has(owner)) {
    throw new Error(
      `featureDependencies khai báo feature không tồn tại: ${owner}`
    );
  }
  for (const dep of deps) {
    if (!featureSet.has(dep)) {
      throw new Error(
        `featureDependencies["${owner}"] tham chiếu feature không tồn tại: ${dep}`
      );
    }
  }
}

const featureZones = features.map((name) => ({
  target: `./src/features/${name}`,
  from: "./src/features",
  except: [
    `./${name}`,
    ...(name === "auth" ? [] : [indexOf("auth")]),
    ...(featureDependencies[name] ?? []).map(indexOf),
  ],
  message: `"${name}" chỉ import chính nó và public API của dependency được khai báo.`,
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            ...featureZones,
            {
              target: "./src/app",
              from: "./src/features",
              except: features.map(indexOf),
              message: "app/ chỉ import từ @/features/<tên> (index.ts).",
            },
            {
              target: ["./src/lib", "./src/components", "./src/hooks"],
              from: ["./src/features", "./src/app"],
              message:
                "lib/, components/ và hooks/ không được import features/ hay app/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/**/model/**/*.{ts,tsx}",
      "src/**/*.model.{ts,tsx}",
      "src/**/*.schema.{ts,tsx}",
      "src/**/*.rules.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-dom",
                "react-dom/*",
                "next",
                "next/*",
                "*.api",
                "*.api.*",
                "**/api/*",
                "@/hooks",
                "@/hooks/*",
                "@/components",
                "@/components/*",
                "@/lib/session",
                "**/hooks/*",
                "**/components/*",
                "**/session",
                "**/session.ts",
              ],
              message:
                "model/schema/rules thuần túy không được import React, Next.js, *.api*, hooks/, components/ hoặc session.",
            },
          ],
        },
      ],
    },
  },
  {
    // Khóa trần kích thước file nguồn (350 dòng code, bỏ dòng trống và comment).
    // Chỉ miễn tệp kiểm thử.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts", "**/*.test.tsx", "**/*.spec.ts", "**/*.spec.tsx"],
    rules: {
      "max-lines": [
        "error",
        { max: 350, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.*", "**/*.spec.*"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/lib/http/**",
      "src/lib/session.ts",
      "src/lib/auth-audio.ts",
      "src/features/auth/session/session.api.ts",
      "**/audio/**",
      "**/*.test.*",
      "**/*.spec.*",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message:
            "Chỉ gọi fetch() trong src/lib/http, session.ts, auth-audio.ts, session.api.ts hoặc audio/.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name=/^(window|globalThis|self)$/][property.name='fetch']",
          message:
            "Không gọi window/globalThis/self.fetch trực tiếp; dùng requestJson() trong src/lib/http.",
        },
        {
          selector: "NewExpression[callee.name='XMLHttpRequest']",
          message:
            "Không dùng XMLHttpRequest trực tiếp; dùng requestJson() trong src/lib/http.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    // Skill agent cài vào repo, không phải mã nguồn của ứng dụng.
    ".claude/**",
    ".audit/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
