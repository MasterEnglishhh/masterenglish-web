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
        : name === "./material-references"
          ? load("../src/features/practice/components/material-references.tsx")
          : name === "../lib/review-format"
            ? load("../src/features/practice/lib/review-format.ts")
            : name === "@/components/ui/dialog"
              ? {
                  Dialog: ({ title, children, onClose }) =>
                    React.createElement(
                      "dialog",
                      { open: true, role: "dialog", "aria-label": title },
                      children,
                      React.createElement("button", { type: "button", onClick: onClose }, "Đóng")
                    ),
                }
              : name === "@/hooks/use-media-ticket"
              ? {
                  useMediaTicket: (mediaUrl) => ({
                    url: mediaUrl,
                    loading: false,
                    failed: false,
                  }),
                }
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

test("Materials renders Part 7 image title, caption, accessible zoom button and lightbox close", async () => {
  const { Materials } = load("../src/features/practice/components/materials.tsx");
  const prevWindow = globalThis.window;
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  let renderer;
  try {
    await act(async () => {
      renderer = create(
        React.createElement(Materials, {
          scope: "p7",
          materials: [
            {
              materialKey: "doc1",
              materialType: "IMAGE",
              position: 1,
              mediaUrl: "/api/v1/attempts/a1/media/m-inv",
              body: {
                document_role: "READING_DOCUMENT",
                document_kind: "INVOICE",
                title: "Invoice #2026",
                alt_text: "Scanned invoice with itemized charges",
                caption: "Page 1 of 1",
              },
            },
          ],
        })
      );
    });
    const text = renderToStaticMarkup(
      React.createElement(Materials, {
        scope: "p7",
        materials: [
          {
            materialKey: "doc1",
            materialType: "IMAGE",
            position: 1,
            mediaUrl: "/api/v1/attempts/a1/media/m-inv",
            body: {
              document_role: "READING_DOCUMENT",
              title: "Invoice #2026",
              alt_text: "Scanned invoice",
              caption: "Page 1 of 1",
            },
          },
        ],
      })
    );
    assert.match(text, /Invoice #2026/);
    assert.match(text, /Page 1 of 1/);
    assert.match(text, /Phóng to ảnh/);

    const zoomBtn = renderer.root
      .findAllByType("button")
      .find((b) => JSON.stringify(b.children).includes("Phóng to ảnh"));
    assert.ok(zoomBtn);
    await act(async () => zoomBtn.props.onClick());
    assert.ok(renderer.root.findByProps({ role: "dialog" }));
    const closeBtn = renderer.root
      .findAllByType("button")
      .find((b) => JSON.stringify(b.children).includes("Đóng"));
    assert.ok(closeBtn);
    await act(async () => closeBtn.props.onClick());
    assert.equal(renderer.root.findAllByProps({ role: "dialog" }).length, 0);
  } finally {
    globalThis.window = prevWindow;
    if (renderer) await act(async () => renderer.unmount());
  }
});

test("audio retries ticket once on error and unit key isolates errors across groups", async () => {
  const { Materials } = load("../src/features/practice/components/materials.tsx");
  let renderer;
  const makeAudio = (url) => [
    {
      materialKey: "audio",
      materialType: "AUDIO",
      position: 1,
      mediaUrl: url,
      body: {},
    },
  ];
  await act(async () => {
    renderer = create(
      React.createElement(Materials, {
        key: "unit-1",
        materials: makeAudio("/api/v1/attempts/a/media/1"),
        scope: "u1",
      })
    );
  });
  try {
    const audio1 = renderer.root.findByType("audio");
    // Lần lỗi đầu tiên tự xin ticket mới, chưa hiện cảnh báo lỗi.
    await act(async () => audio1.props.onError());
    assert.equal(renderer.root.findAllByProps({ role: "alert" }).length, 0);

    // Lần lỗi thứ hai mới hiển thị thông báo lỗi.
    const audio1Retry = renderer.root.findByType("audio");
    await act(async () => audio1Retry.props.onError());
    assert.equal(renderer.root.findAllByProps({ role: "alert" }).length, 1);

    // Đổi sang nhóm mới với key khác và cùng materialKey "audio": trạng thái lỗi không lọt sang.
    await act(async () => {
      renderer.update(
        React.createElement(Materials, {
          key: "unit-2",
          materials: makeAudio("/api/v1/attempts/a/media/2"),
          scope: "u2",
        })
      );
    });
    assert.equal(renderer.root.findAllByProps({ role: "alert" }).length, 0);
  } finally {
    if (renderer) await act(async () => renderer.unmount());
  }
});
