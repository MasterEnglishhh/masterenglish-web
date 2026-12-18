import assert from "node:assert/strict";
import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { AuthUser } from "../session/model/auth.model";
import { AccountSettings } from "./account-settings";

const accepted: AuthUser[] = [];
const sampleUser: AuthUser = {
  id: "account-a",
  email: "an@example.com",
  displayName: "An",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["LEARNER"],
  phone: null,
  avatarMediaId: null,
};

let updateProfileHandler: (
  input: { firstName: string; lastName: string; phone: string },
  signal?: AbortSignal
) => Promise<ApiResult<AuthUser>>;
let changePasswordHandler: (
  input: { currentPassword: string; newPassword: string },
  signal?: AbortSignal
) => Promise<ApiResult<void>>;

vi.mock("../session/use-auth-session", () => ({
  useAuthSession: () => ({
    user: sampleUser,
    acceptLogin: (value: AuthUser) => accepted.push(value),
  }),
}));

vi.mock("./account-security-cards", () => ({
  ActiveSessionsCard: () => null,
  DeactivateAccountCard: () => null,
}));

vi.mock("./account.api", () => ({
  updateProfile: (
    input: { firstName: string; lastName: string; phone: string },
    signal?: AbortSignal
  ) => updateProfileHandler(input, signal),
  changePassword: (
    input: { currentPassword: string; newPassword: string },
    signal?: AbortSignal
  ) => changePasswordHandler(input, signal),
}));

describe("AccountSettings unmount lifetime", () => {
  beforeEach(() => {
    accepted.length = 0;
  });

  for (const operation of ["profile", "password"] as const) {
    it(`an unmounted ${operation} form aborts its request and ignores a late success`, async () => {
      let release!: (value: ApiResult<AuthUser> & ApiResult<void>) => void;
      let capturedSignal: AbortSignal | undefined;
      const pending = (_input: unknown, requestSignal?: AbortSignal) => {
        capturedSignal = requestSignal;
        return new Promise<ApiResult<AuthUser> & ApiResult<void>>((resolve) => {
          release = resolve as (
            value: ApiResult<AuthUser> & ApiResult<void>
          ) => void;
        });
      };
      updateProfileHandler = pending as typeof updateProfileHandler;
      changePasswordHandler = pending as typeof changePasswordHandler;

      const replaceSpy = vi
        .spyOn(window.location, "replace")
        .mockImplementation(() => {});
      try {
        const view = render(<AccountSettings />);
        const forms = view.container.querySelectorAll("form");
        await act(async () => {
          fireEvent.submit(forms[operation === "profile" ? 0 : 1]);
        });
        view.unmount();
        assert.equal(capturedSignal?.aborted, true);
        await act(async () => {
          release({ ok: true, data: sampleUser } as ApiResult<AuthUser> &
            ApiResult<void>);
        });
        assert.deepEqual(accepted, []);
        assert.equal(replaceSpy.mock.calls.length, 0);
      } finally {
        replaceSpy.mockRestore();
      }
    });
  }
});
