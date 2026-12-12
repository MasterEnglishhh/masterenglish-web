import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

function load(file, name, mocks) {
  const source = fs.readFileSync(
    `src/features/practice/${file}.tsx`,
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
    () => mocks,
    componentModule,
    componentModule.exports,
    React
  );
  return componentModule.exports[name];
}

test("answers omit empty and placeholder bodies but preserve real content", () => {
  const QuestionCard = load("shared/questions", "QuestionCard", {
    Materials: () => null,
    MaterialReferences: () => null,
  });
  const question = {
    snapshotId: "q",
    displayNumber: 1,
    materials: [],
    refs: [],
    options: [
      { optionId: "a", label: "A", body: null },
      { optionId: "b", label: "B", body: "Phương án B" },
    ],
  };
  const render = () =>
    renderToStaticMarkup(
      React.createElement(QuestionCard, { question, selected: null })
    );
  assert.match(render(), /practice-options-compact/);
  assert.doesNotMatch(render(), /Phương án/);
  question.options[1].body = "A man is opening a door.";
  assert.match(render(), /A man is opening a door\./);
  assert.doesNotMatch(render(), /practice-options-compact/);
});

test("reference clicks highlight again and respect reduced motion", () => {
  const original = { document: globalThis.document, window: globalThis.window };
  let animations = 0,
    cancellations = 0,
    scrolls = 0,
    reduced = false;
  const target = {
    classList: { add() {} },
    scrollIntoView: () => scrolls++,
    getAnimations: () => [{ cancel: () => cancellations++ }],
    animate: () => animations++,
  };
  globalThis.document = {
    querySelectorAll: () => [],
    getElementById: (id) => {
      assert.equal(id, "g-doc1");
      return target;
    },
  };
  globalThis.window = { matchMedia: () => ({ matches: reduced }) };
  try {
    const References = load("shared/material-references", "MaterialReferences", {
      materialId: (scope, key) => `${scope}-${key}`,
    });
    const tree = References({
      refs: [{ materialKey: "doc1" }],
      question: { snapshotId: "q", materials: [] },
      group: { groupSnapshotId: "g" },
      label: "Học liệu",
    });
    const link = tree.props.children[1][0];
    link.props.onClick({ preventDefault() {} });
    link.props.onClick({ preventDefault() {} });
    assert.equal(animations, 2);
    assert.equal(cancellations, 2);
    reduced = true;
    link.props.onClick({ preventDefault() {} });
    assert.equal(animations, 2);
    assert.equal(scrolls, 3);
  } finally {
    Object.assign(globalThis, original);
  }
});

test("answer sheet toggle exposes state and closed sheet is hidden", () => {
  const ExamHeader = load("attempt/exam-header", "ExamHeader", {});
  const props = {
    category: "TOEIC",
    answered: 0,
    totalCount: 200,
    saveStatus: "Đã lưu",
    remaining: null,
    activePart: 1,
    parts: [],
    flaggedCount: 0,
  };
  const renderHeader = (sheetOpen) =>
    renderToStaticMarkup(
      React.createElement(ExamHeader, { ...props, sheetOpen })
    );
  assert.match(renderHeader(true), /aria-expanded="true"/);
  assert.match(renderHeader(true), /Ẩn phiếu trả lời/);
  assert.match(renderHeader(false), /aria-expanded="false"/);
  assert.match(renderHeader(false), /Hiện phiếu trả lời/);
  const AnswerSheet = load("attempt/answer-sheet", "AnswerSheet", React);
  const sheetProps = {
    questions: [],
    selected: {},
    flagged: new Set(),
    activeQuestionIds: new Set(),
  };
  const renderSheet = (open) =>
    renderToStaticMarkup(
      React.createElement(AnswerSheet, { ...sheetProps, open })
    );
  assert.match(renderSheet(false), /<aside[^>]*hidden=""/);
  assert.doesNotMatch(renderSheet(true), /<aside[^>]*hidden=/);
});
