import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadModule } from "./helpers/load-module.mjs";

test("thư viện liệt kê tệp, lưu trữ cần hai lần bấm rồi tải lại", async () => {
  const calls = [];
  const asset = { id: "a1", originalFilename: "anh.png", status: "READY", fileSizeBytes: 2048 };
  const { AdminMedia } = loadModule("src/features/admin/components/admin-media.tsx", {
    "@/features/auth": { useAuthSession: () => ({ user: { roles: ["CONTENT_ADMIN"] } }) },
    "../lib/admin-media-client": {
      fetchMediaAssets: async (page) => (calls.push(["list", page]), { success: true, data: { items: [asset], totalPages: 1 } }),
      archiveMediaAsset: async (id) => (calls.push(["archive", id]), { success: true, data: { ...asset, status: "ARCHIVED" } }),
    },
  });
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(AdminMedia));
  });
  const button = (label) => renderer.root.findAllByType("button").find((node) => node.children.includes(label));
  assert.match(JSON.stringify(renderer.toJSON()), /anh\.png/);
  await act(async () => button("Lưu trữ").props.onClick());
  assert.deepEqual(calls, [["list", 0]]);
  await act(async () => button("Xác nhận lưu trữ").props.onClick());
  assert.deepEqual(calls, [["list", 0], ["archive", "a1"], ["list", 0]]);
  await act(async () => renderer.unmount());
});
