import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadModule } from "./helpers/load-module.mjs";

const id = "123e4567-e89b-42d3-a456-426614174000";

test("trang chi tiết hiện lý do khóa, mở khóa rồi đọc lại từ máy chủ", async () => {
  const calls = [];
  let user = {
    id,
    email: "an@example.com",
    displayName: "An",
    status: "LOCKED",
    roles: ["LEARNER"],
    activeSessionsCount: 0,
    createdAt: "2026-11-01T00:00:00Z",
    lastLoginAt: null,
    lockReason: "Spam đăng ký",
    lockedUntil: "2099-12-31T23:59:59Z",
  };
  const { UserDetailContent } = loadModule("src/features/admin/components/admin-user-detail.tsx", {
    "next/navigation": { useSearchParams: () => new URLSearchParams() },
    "@/components/shared/error-state": { ErrorState: () => null },
    "@/components/shared/empty-state": { EmptyState: () => null },
    "../shell/require-admin": { RequireSystemAdmin: ({ children }) => children },
    "./users/revoke-sessions-dialog": { RevokeSessionsDialog: () => null },
    "./users/user-role-modal": { UserRoleModal: () => null },
    "./users/user-lock-modal": {
      UserLockModal: ({ user: target, onConfirm }) =>
        React.createElement("button", { id: "confirm", onClick: () => onConfirm(target, "") }),
    },
    "../lib/admin-client": {
      fetchAdminUser: async () => (calls.push("fetch"), { success: true, data: user }),
      unlockAdminUser: async (target) => {
        calls.push(["unlock", target]);
        user = { ...user, status: "ACTIVE", lockReason: null, lockedUntil: null };
        return { success: true, data: user };
      },
    },
  });
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(UserDetailContent, { id }));
  });
  const text = () => JSON.stringify(renderer.toJSON());
  assert.match(text(), /Spam đăng ký/);
  assert.match(text(), /Không thời hạn/);
  const open = renderer.root.findAllByType("button").find((node) => node.children.includes("Mở khóa"));
  await act(async () => open.props.onClick());
  await act(async () => renderer.root.findByProps({ id: "confirm" }).props.onClick());
  assert.deepEqual(calls, ["fetch", ["unlock", id], "fetch"]);
  assert.doesNotMatch(text(), /Spam đăng ký/);
  await act(async () => renderer.unmount());
});
