import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act, create } from "react-test-renderer";
import ts from "typescript";
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const require = createRequire(import.meta.url);
function load(file) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", compiled)(
    (name) =>
      name === "./materials"
        ? load("../src/features/practice/components/materials.tsx")
        : require(name),
    mod,
    mod.exports
  );
  return mod.exports;
}
test("renders structured blanks, insertion positions and escaped text without exposing review transcripts", () => {
  const { Materials } = load(
    "../src/features/practice/components/materials.tsx"
  );
  const materials = [
    {
      materialKey: "email",
      materialType: "RICH_TEXT",
      position: 1,
      mediaUrl: null,
      body: {
        document_kind: "EMAIL",
        blocks: [
          {
            type: "paragraph",
            inlines: [
              { type: "text", text: "<script>alert(1)</script>" },
              { type: "blank", blank_key: "b1" },
              { type: "insert", position: 2 },
            ],
          },
        ],
      },
    },
    {
      materialKey: "transcript",
      materialType: "TRANSCRIPT",
      position: 2,
      mediaUrl: null,
      body: {
        segments: [{ type: "speech", speaker: "W", text: "private words" }],
      },
    },
  ];
  const html = renderToStaticMarkup(
    React.createElement(Materials, { materials, scope: "g" })
  );
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>|private words/);
  assert.match(html, /b1/);
  assert.match(html, /\[2\]/);
  const review = renderToStaticMarkup(
    React.createElement(Materials, { materials, scope: "g", review: true })
  );
  assert.match(review, /private words/);
});

test("selected and correct answer styles retain separate CSS class tokens", () => {
  const { Questions } = load(
    "../src/features/practice/components/questions.tsx"
  );
  const question = {
    snapshotId: "q",
    displayNumber: 1,
    groupSnapshotId: null,
    partNumber: null,
    prompt: "At 9 AM",
    refs: [],
    materials: [],
    options: [{ optionId: "a", label: "A", body: "at" }],
    answer: { selectedOptionId: "a", isCorrect: true },
    review: {
      correctOptionId: "a",
      correctOptionLabel: "A",
      explanation: null,
      promptTranscript: null,
      optionTranscripts: [],
      evidence: [],
    },
  };
  const html = renderToStaticMarkup(
    React.createElement(Questions, {
      groups: [],
      questions: [question],
      review: true,
    })
  );
  assert.match(
    html,
    /class="[^"]*\bpractice-option\b[^"]*\bselected\b[^"]*\bcorrect\b/
  );
});

test("claimPracticeAudio pauses previous audio and releasePracticeAudio only clears matching active ref", () => {
  const { claimPracticeAudio, releasePracticeAudio } = load(
    "../src/features/practice/components/materials.tsx"
  );
  const first = {
    pauseCalls: 0,
    pause() {
      this.pauseCalls++;
    },
  };
  const second = {
    pauseCalls: 0,
    pause() {
      this.pauseCalls++;
    },
  };
  const third = {
    pauseCalls: 0,
    pause() {
      this.pauseCalls++;
    },
  };

  claimPracticeAudio(first);
  assert.equal(first.pauseCalls, 0);
  claimPracticeAudio(first);
  assert.equal(first.pauseCalls, 0);

  claimPracticeAudio(second);
  assert.equal(first.pauseCalls, 1);
  assert.equal(second.pauseCalls, 0);

  // Unmounting first while second is playing must not pause or release second.
  releasePracticeAudio(first);
  assert.equal(second.pauseCalls, 0);

  claimPracticeAudio(third);
  assert.equal(second.pauseCalls, 1);
  assert.equal(third.pauseCalls, 0);

  // Unmounting active third clears reference so a future claim never touches third again.
  releasePracticeAudio(third);
  claimPracticeAudio(first);
  assert.equal(third.pauseCalls, 0);
});

test("Materials wires audio onPlay mutual exclusion and cleans up on unmount without pausing active audio", async () => {
  const { Materials } = load(
    "../src/features/practice/components/materials.tsx"
  );
  const makeAudioMaterial = (key, position) => ({
    materialKey: key,
    materialType: "AUDIO",
    position,
    mediaUrl: `/api/v1/attempts/att/media/${key}`,
    body: {},
  });
  const audioNodes = [];
  let renderer;
  await act(async () => {
    renderer = create(
      React.createElement(Materials, {
        materials: [
          makeAudioMaterial("audio-1", 1),
          makeAudioMaterial("audio-2", 2),
        ],
        scope: "toeic-p3",
      }),
      {
        createNodeMock: (el) => {
          if (el.type === "audio") {
            const node = {
              pauseCalls: 0,
              pause() {
                this.pauseCalls++;
              },
            };
            audioNodes.push(node);
            return node;
          }
          return {};
        },
      }
    );
  });
  try {
    const audios = renderer.root.findAllByType("audio");
    assert.equal(audios.length, 2);
    assert.equal(audioNodes.length, 2);
    assert.equal(typeof audios[0].props.onPlay, "function");

    await act(async () => {
      audios[0].props.onPlay({ currentTarget: audioNodes[0] });
    });
    assert.equal(audioNodes[0].pauseCalls, 0);

    await act(async () => {
      audios[1].props.onPlay({ currentTarget: audioNodes[1] });
    });
    assert.equal(audioNodes[0].pauseCalls, 1);
    assert.equal(audioNodes[1].pauseCalls, 0);

    // Removing audio-1 must not pause currently playing audio-2.
    await act(async () => {
      renderer.update(
        React.createElement(Materials, {
          materials: [makeAudioMaterial("audio-2", 2)],
          scope: "toeic-p3",
        })
      );
    });
    assert.equal(audioNodes[1].pauseCalls, 0);
  } finally {
    await act(async () => renderer.unmount());
  }
});
