import assert from "node:assert/strict";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MaterialReferences } from "./material-references";
import {
  claimPracticeAudio,
  Materials,
  releasePracticeAudio,
} from "./materials";
import type {
  Material,
  PracticeGroup,
  Question,
} from "../model/practice.model";

vi.mock("@/hooks/use-media-ticket", () => ({
  useMediaTicket: (mediaUrl: string | null) => ({
    url: mediaUrl,
    loading: false,
    failed: false,
  }),
}));

describe("Materials & MaterialReferences", () => {
  it("renders structured blanks, insertion positions and escaped text without exposing review transcripts", () => {
    const materials: Material[] = [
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

    const { container, rerender } = render(
      <Materials materials={materials} scope="g" />
    );
    assert.match(container.innerHTML, /&lt;script&gt;/);
    assert.doesNotMatch(container.innerHTML, /<script>|private words/);
    assert.match(container.textContent ?? "", /b1/);
    assert.match(container.textContent ?? "", /\[2\]/);

    rerender(<Materials materials={materials} scope="g" review />);
    assert.match(container.textContent ?? "", /private words/);
  });

  it("claimPracticeAudio pauses previous audio and releasePracticeAudio only clears matching active ref", () => {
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

    claimPracticeAudio(first as unknown as HTMLAudioElement);
    assert.equal(first.pauseCalls, 0);
    claimPracticeAudio(first as unknown as HTMLAudioElement);
    assert.equal(first.pauseCalls, 0);

    claimPracticeAudio(second as unknown as HTMLAudioElement);
    assert.equal(first.pauseCalls, 1);
    assert.equal(second.pauseCalls, 0);

    releasePracticeAudio(first as unknown as HTMLAudioElement);
    assert.equal(second.pauseCalls, 0);

    claimPracticeAudio(third as unknown as HTMLAudioElement);
    assert.equal(second.pauseCalls, 1);
    assert.equal(third.pauseCalls, 0);

    releasePracticeAudio(third as unknown as HTMLAudioElement);
    claimPracticeAudio(first as unknown as HTMLAudioElement);
    assert.equal(third.pauseCalls, 0);
  });

  it("Materials wires audio onPlay mutual exclusion and cleans up on unmount without pausing active audio", () => {
    const makeAudioMaterial = (key: string, position: number): Material => ({
      materialKey: key,
      materialType: "AUDIO",
      position,
      mediaUrl: `/api/v1/attempts/att/media/${key}`,
      body: {},
    });

    const { container, rerender, unmount } = render(
      <Materials
        materials={[
          makeAudioMaterial("audio-1", 1),
          makeAudioMaterial("audio-2", 2),
        ]}
        scope="toeic-p3"
      />
    );
    const audios = Array.from(container.querySelectorAll("audio"));
    assert.equal(audios.length, 2);
    const pause0 = vi.spyOn(audios[0], "pause").mockImplementation(() => {});
    const pause1 = vi.spyOn(audios[1], "pause").mockImplementation(() => {});

    fireEvent.play(audios[0]);
    assert.equal(pause0.mock.calls.length, 0);
    fireEvent.play(audios[1]);
    assert.equal(pause0.mock.calls.length, 1);
    assert.equal(pause1.mock.calls.length, 0);

    rerender(
      <Materials
        materials={[makeAudioMaterial("audio-2", 2)]}
        scope="toeic-p3"
      />
    );
    assert.equal(pause1.mock.calls.length, 0);
    unmount();
  });

  it("Materials renders Part 7 image title, caption, accessible zoom button and lightbox close", () => {
    render(
      <Materials
        scope="p7"
        materials={[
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
        ]}
      />
    );
    expect(screen.getByText("Invoice #2026")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Phóng to Scanned invoice/ })
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("audio retries ticket once on error and unit key isolates errors across groups", () => {
    const makeAudio = (url: string): Material[] => [
      {
        materialKey: "audio",
        materialType: "AUDIO",
        position: 1,
        mediaUrl: url,
        body: {},
      },
    ];
    const { container, rerender } = render(
      <Materials
        key="unit-1"
        materials={makeAudio("/api/v1/attempts/a/media/1")}
        scope="u1"
      />
    );

    const audio1 = container.querySelector("audio");
    assert.ok(audio1);
    fireEvent.error(audio1);
    assert.equal(container.querySelectorAll('[role="alert"]').length, 0);

    const audio1Retry = container.querySelector("audio");
    assert.ok(audio1Retry);
    fireEvent.error(audio1Retry);
    assert.equal(container.querySelectorAll('[role="alert"]').length, 1);

    rerender(
      <Materials
        key="unit-2"
        materials={makeAudio("/api/v1/attempts/a/media/2")}
        scope="u2"
      />
    );
    assert.equal(container.querySelectorAll('[role="alert"]').length, 0);
  });

  it("reference clicks highlight again, respect reduced motion, and use >= 44px touch targets", () => {
    let animations = 0;
    let cancellations = 0;
    let scrolls = 0;
    let reduced = false;

    const matchMediaSpy = vi
      .spyOn(window, "matchMedia")
      .mockImplementation(() => ({
        matches: reduced,
        media: "(prefers-reduced-motion: reduce)",
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }));

    const target = document.createElement("section");
    target.id = "material-g-doc1";
    target.scrollIntoView = () => {
      scrolls++;
    };
    target.getAnimations = () => [
      {
        cancel: () => {
          cancellations++;
        },
      } as unknown as Animation,
    ];
    target.animate = () => {
      animations++;
      return {} as Animation;
    };
    document.body.appendChild(target);

    try {
      render(
        <MaterialReferences
          refs={[{ materialKey: "doc1", anchor: null }]}
          question={{ snapshotId: "q", materials: [] } as unknown as Question}
          group={{ groupSnapshotId: "g" } as unknown as PracticeGroup}
          label="Học liệu"
        />
      );
      const link = screen.getByRole("link", { name: "doc1" });
      expect(link.className).toMatch(/\bmin-h-11\b/);

      fireEvent.click(link);
      fireEvent.click(link);
      assert.equal(animations, 2);
      assert.equal(cancellations, 2);
      assert.equal(target.getAttribute("data-highlighted"), "true");

      reduced = true;
      fireEvent.click(link);
      assert.equal(animations, 2);
      assert.equal(scrolls, 3);
    } finally {
      target.remove();
      matchMediaSpy.mockRestore();
    }
  });
});
