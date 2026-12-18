import assert from "node:assert/strict";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MediaAssetView } from "./media.model";

const mocks = vi.hoisted(() => ({
  fetchMediaAssets: vi.fn(),
  archiveMediaAsset: vi.fn(),
  completeMediaUpload: vi.fn(),
  fetchMediaAsset: vi.fn(),
  fetchMediaUploadStatus: vi.fn(),
  reserveMediaUpload: vi.fn(),
  stageMediaBytes: vi.fn(),
  mediaFileProblem: vi.fn(() => null),
}));

vi.mock("@/features/auth", () => ({
  useAuthSession: () => ({ user: { roles: ["CONTENT_ADMIN"] } }),
}));
vi.mock("./media.api", () => mocks);
vi.mock("./media-preview", () => ({
  MediaPreview: ({ id }: { id: string }) => <div>{id}</div>,
}));

import { AdminMedia } from "./admin-media";

describe("AdminMedia", () => {
  it("thư viện liệt kê tệp, lưu trữ cần hai lần bấm rồi tải lại", async () => {
    const calls: unknown[] = [];
    const asset: MediaAssetView = {
      id: "a1",
      originalFilename: "anh.png",
      status: "READY",
      fileSizeBytes: 2048,
    };

    mocks.fetchMediaAssets.mockImplementation(async (page: number) => {
      calls.push(["list", page]);
      return {
        ok: true,
        data: {
          items: [asset],
          page: 0,
          size: 12,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
        },
      };
    });
    mocks.archiveMediaAsset.mockImplementation(async (id: string) => {
      calls.push(["archive", id]);
      return { ok: true, data: { ...asset, status: "ARCHIVED" } };
    });

    await act(async () => {
      render(<AdminMedia />);
    });

    expect(screen.getByText("anh.png")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Lưu trữ" }));
    });
    assert.deepEqual(calls, [["list", 0]]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu trữ" }));
    });
    assert.deepEqual(calls, [
      ["list", 0],
      ["archive", "a1"],
      ["list", 0],
    ]);
  });
});
