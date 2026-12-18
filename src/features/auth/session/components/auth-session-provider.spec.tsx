import assert from "node:assert/strict";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { useContext, useState } from "react";
import { describe, it, vi } from "vitest";
import type { AuthUser } from "../model/auth.model";
import {
  AuthSessionContext,
  AuthSessionProvider,
} from "./auth-session-provider";

let currentAccount: AuthUser = {
  id: "account-a",
  email: "a@example.com",
  displayName: "A",
  firstName: "A",
  lastName: "Nguyễn",
  roles: ["LEARNER"],
  phone: null,
  avatarMediaId: null,
};

vi.mock("../session.api", () => ({
  getCurrentUser: async () => currentAccount,
  logout: async () => true,
}));

describe("AuthSessionProvider", () => {
  it("switching the authenticated account clears private feature state while a profile refresh preserves edits", async () => {
    let session!: NonNullable<React.ContextType<typeof AuthSessionContext>>;

    function PrivateFeature() {
      const ctx = useContext(AuthSessionContext);
      if (ctx) session = ctx;
      const [draft, setDraft] = useState("");
      return (
        <button type="button" onClick={() => setDraft("private answer from A")}>
          {`${ctx?.user?.id ?? ""}:${draft}`}
        </button>
      );
    }

    const view = render(
      <AuthSessionProvider>
        <PrivateFeature />
      </AuthSessionProvider>
    );

    const button = () => view.container.querySelector("button")!;
    await waitFor(() => assert.equal(button().textContent, "account-a:"));

    fireEvent.click(button());
    await act(async () => {
      await session.refreshSession();
    });
    assert.match(button().textContent ?? "", /private answer from A/);

    currentAccount = { ...currentAccount, id: "account-b" };
    await act(async () => {
      await session.refreshSession();
    });
    assert.equal(button().textContent, "account-b:");
  });
});
