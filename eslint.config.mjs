import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Phụ thuộc một chiều: app → features → components / lib.
 * - Mỗi feature chỉ lộ ra `index.ts`; bên ngoài không import sâu vào thư mục của nó.
 * - `auth` là nền: các feature khác chỉ được dùng `auth` (qua index), không dùng nhau.
 * - `components/` và `lib/` không biết gì về `features/` hay `app/`.
 */
const features = [
  "admin",
  "auth",
  "learning",
  "marketing",
  "toeic",
  "vocabulary",
  "grammar",
  "practice",
  "results",
  "notifications",
];
const indexOf = (name) => `./${name}/index.ts`;
const featureDependencies = {
  grammar: ["learning", "practice"],
  practice: ["learning"],
  toeic: ["practice"],
  // learning: chỉ để ghi phút ôn flashcard bằng useStudySession, như grammar và practice.
  vocabulary: ["practice", "learning"],
  results: ["practice", "vocabulary"],
};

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
              ],
              message:
                "model/schema/rules thuần túy không được import React, Next.js hoặc *.api*.",
            },
          ],
        },
      ],
    },
  },
  {
    // Khóa trần kích thước file nguồn (350 dòng code, bỏ dòng trống và comment).
    // Test và kiểu dữ liệu được miễn.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts", "**/*.spec.ts", "**/*.spec.tsx", "**/types/**"],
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
      "**/*.api.ts",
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
            "Chỉ gọi fetch() trong src/lib/http, *.api.ts, auth-audio.ts hoặc audio/.",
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
