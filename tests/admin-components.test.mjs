import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import ts from "typescript";

function loadComponent(file, name, dependencies) {
  const source = readFileSync(
    new URL(`../src/features/admin/components/${file}.tsx`, import.meta.url),
    "utf8"
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const componentModule = { exports: {} };
  new Function("require", "module", "exports", "React", compiled)(
    (path) => (path === "react" ? React : dependencies),
    componentModule,
    componentModule.exports,
    React
  );
  return componentModule.exports[name];
}

async function render(t, Component, props) {
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(Component, props));
  });
  t.after(() => act(async () => renderer.unmount()));
  return renderer.root;
}

const button = (root, label) =>
  root.findAllByType("button").find((node) => node.children.join("") === label);

test("quản trị nội dung tạo được bộ thẻ mà không cần vai trò LEARNER", async (t) => {
  const Modal = loadComponent(
    "content/create-content-modal",
    "CreateContentModal",
    {
      Dialog: ({ children, busy }) =>
        React.createElement("dialog", { "aria-busy": busy }, children),
      ErrorState: ({ message, onRetry }) =>
        React.createElement(
          "div",
          { role: "alert" },
          message,
          onRetry && React.createElement("button", { onClick: onRetry }, "Thử lại")
        ),
      useCreateContent: () => ({ contentType: "WORD", isSubmitting: false }),
      WordDraftFields: () => null,
      MediaUploadCountContext: React.createContext(null),
      SourceSelect: () => null,
    }
  );
  const root = await render(t, Modal, { onClose() {}, onCreated() {} });
  assert.equal(button(root, "Bộ thẻ").props.disabled, false);
  assert.equal(button(root, "Từ vựng").props.disabled, false);
});
