import assert from "node:assert/strict";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PageResponse } from "@/lib/http/http";
import type { ApiResult } from "@/lib/http/result";
import type {
  AiQuotaMetric,
  AuditLogEntry,
  FeatureFlag,
  StorageQuota,
  SystemResource,
} from "./system.model";

const mocks = vi.hoisted(() => ({
  fetchStorageQuota: vi.fn(),
  fetchAiQuotaMetrics: vi.fn(),
  fetchFeatureFlags: vi.fn(),
  fetchAuditLogs: vi.fn(),
  updateFeatureFlag: vi.fn(),
}));

vi.mock("./system.api", () => mocks);
vi.mock("@/components/ui/overlays/dialog", () => ({
  Dialog: ({ children }: { children: ReactNode }) => (
    <dialog open>{children}</dialog>
  ),
}));

import { FeatureFlagsPanel } from "./panels/feature-flags-panel";
import { useAdminSystem } from "./use-admin-system";

const storageQuota: StorageQuota = {
  bucket: "media",
  usedBytes: 100,
  maxBytes: 200,
  usedFormatted: "100 B",
  limitFormatted: "200 B",
  percentUsed: 50,
  filesCount: 1,
};

const baseFlag: FeatureFlag = {
  key: "ai_flag",
  name: "AI tutor",
  enabled: false,
  category: "AI",
  description: "Hỗ trợ AI",
  updatedAt: "2026-11-28T00:00:00Z",
};

const makePage = (
  items: AuditLogEntry[],
  totalPages = 3
): ApiResult<PageResponse<AuditLogEntry>> => ({
  ok: true,
  data: {
    items,
    page: 0,
    size: 50,
    totalItems: 125,
    totalPages,
    hasNext: true,
  },
});

const makeLog = (id: string): AuditLogEntry => ({
  id,
  actorEmail: "admin@example.com",
  action: "UPDATE_FEATURE_FLAG",
  entityType: "FEATURE_FLAG",
  details: "test",
  timestamp: "2026-11-28T00:00:00Z",
  severity: "INFO",
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

async function setupHook(overrides: Partial<typeof mocks> = {}) {
  vi.useFakeTimers();
  mocks.fetchStorageQuota.mockImplementation(
    overrides.fetchStorageQuota ??
      (async () => ({ ok: true as const, data: storageQuota }))
  );
  mocks.fetchAiQuotaMetrics.mockImplementation(
    overrides.fetchAiQuotaMetrics ??
      (async () => ({ ok: true as const, data: [] as AiQuotaMetric[] }))
  );
  mocks.fetchFeatureFlags.mockImplementation(
    overrides.fetchFeatureFlags ??
      (async () => ({ ok: true as const, data: [baseFlag] }))
  );
  mocks.fetchAuditLogs.mockImplementation(
    overrides.fetchAuditLogs ?? (async () => makePage([]))
  );
  if (overrides.updateFeatureFlag) {
    mocks.updateFeatureFlag.mockImplementation(overrides.updateFeatureFlag);
  }

  const hook = renderHook(() => useAdminSystem());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(260);
  });
  return hook;
}

describe("admin system & feature flags", () => {
  it("quota lỗi không tạo số liệu giả, cho thử lại riêng và giữ dữ liệu đã tải khi lỗi lại", async () => {
    const offline: ApiResult<StorageQuota> = {
      ok: false,
      error: {
        code: "SERVER_ERROR",
        status: 503,
        retryable: true,
        message: "Kho lưu trữ tạm gián đoạn",
      },
    };
    let response: ApiResult<StorageQuota> = offline;
    let aiRequests = 0;

    const hook = await setupHook({
      fetchStorageQuota: vi.fn(async () => response),
      fetchAiQuotaMetrics: vi.fn(async () => {
        aiRequests++;
        return { ok: true as const, data: [] };
      }),
    });

    assert.equal(hook.result.current.storage.data, null);
    assert.equal(hook.result.current.storage.error, offline.error.message);
    assert.deepEqual(hook.result.current.ai.data, []);

    response = { ok: true, data: storageQuota };
    await act(async () => {
      await hook.result.current.storage.reload();
    });

    response = offline;
    await act(async () => {
      await hook.result.current.storage.reload();
    });

    assert.deepEqual(hook.result.current.storage.data, storageQuota);
    assert.equal(hook.result.current.storage.error, offline.error.message);
    assert.equal(aiRequests, 1);
  });

  it("nhật ký dùng trang 50 dòng và bỏ phản hồi từ bộ lọc trước", async () => {
    const requests: unknown[] = [];
    let release!: (val: ApiResult<PageResponse<AuditLogEntry>>) => void;
    const slow = new Promise<ApiResult<PageResponse<AuditLogEntry>>>(
      (resolve) => (release = resolve)
    );

    const hook = await setupHook({
      fetchAuditLogs: vi.fn(async (search, entity, index, size) => {
        requests.push([search, entity, index, size]);
        return search === "cũ" ? slow : makePage([makeLog(search || "đầu")]);
      }),
    });

    assert.equal(typeof hook.result.current.setLogPage, "function");

    await act(async () => {
      hook.result.current.setLogPage(2);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(260);
    });
    assert.deepEqual(requests.at(-1), ["", "ALL", 1, 50]);

    await act(async () => {
      hook.result.current.setLogSearch("cũ");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(260);
    });
    assert.deepEqual(requests.at(-1), ["cũ", "ALL", 0, 50]);

    await act(async () => {
      hook.result.current.setLogSearch("mới");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(260);
    });
    await act(async () => {
      release(makePage([makeLog("cũ")]));
    });
    assert.deepEqual(hook.result.current.logs.data?.items, [makeLog("mới")]);
  });

  it("mỗi cờ chỉ gửi một thay đổi và phản hồi máy chủ quyết định trạng thái", async () => {
    let release!: (val: ApiResult<FeatureFlag>) => void;
    let calls = 0;
    const pending = new Promise<ApiResult<FeatureFlag>>(
      (resolve) => (release = resolve)
    );

    const hook = await setupHook({
      updateFeatureFlag: vi.fn(() => {
        calls++;
        return pending;
      }),
    });

    await act(async () => {
      void hook.result.current.toggleFeatureFlag(baseFlag.key);
      void hook.result.current.toggleFeatureFlag(baseFlag.key);
    });
    assert.equal(calls, 1);
    assert.equal(hook.result.current.flags.data?.[0].enabled, false);

    await act(async () => {
      release({
        ok: true,
        data: {
          ...baseFlag,
          enabled: true,
          updatedAt: "2026-11-29T00:00:00Z",
        },
      });
    });
    assert.equal(hook.result.current.flags.data?.[0].enabled, true);
    assert.equal(
      hook.result.current.flags.data?.[0].updatedAt,
      "2026-11-29T00:00:00Z"
    );
  });

  it("chỉ hiện cờ điều khiển được và chỉ đổi sau khi xác nhận", () => {
    const flags: SystemResource<FeatureFlag[]> = {
      data: [
        {
          ...baseFlag,
          key: "ai_tutor_chat",
          name: "AI chat",
          controllable: true,
        },
        {
          ...baseFlag,
          key: "r2_direct_upload",
          name: "R2 upload",
          controllable: false,
        },
      ],
      isLoading: false,
      error: null,
      reload: () => {},
    };
    const toggled: string[] = [];

    render(
      <FeatureFlagsPanel
        flags={flags}
        pendingFlags={new Set()}
        flagErrors={new Map()}
        onToggle={(key) => toggled.push(key)}
      />
    );

    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(1);
    expect(screen.queryByText("r2_direct_upload")).not.toBeInTheDocument();

    fireEvent.click(switches[0]);
    assert.deepEqual(toggled, []);
    fireEvent.click(screen.getByRole("button", { name: "Hủy bỏ" }));
    assert.deepEqual(toggled, []);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(switches[0]);
    fireEvent.click(screen.getByRole("button", { name: "Bật tính năng" }));
    assert.deepEqual(toggled, ["ai_tutor_chat"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
