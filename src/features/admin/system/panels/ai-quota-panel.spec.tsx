import assert from "node:assert/strict";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, it, vi } from "vitest";
import type { AiQuotaConfig, AiQuotaPolicy } from "../system.model";

const mocks = vi.hoisted(() => ({
  fetchAiQuotaConfig: vi.fn(),
  fetchAiQuotaPolicy: vi.fn(),
  updateAiQuotaPolicy: vi.fn(),
}));

vi.mock("../system.api", () => mocks);

import { AiQuotaPanel } from "./ai-quota-panel";

describe("AiQuotaPanel", () => {
  it("chi phí AI nhập bằng USD và gửi đi bằng micro-USD nguyên", async () => {
    const sent: AiQuotaPolicy[] = [];
    const policy: AiQuotaPolicy = {
      userDailyRequests: 10,
      globalDailyRequests: 100,
      userDailyTokens: 1000,
      globalDailyTokens: 10000,
      userDailyCostMicros: 500000,
      globalDailyCostMicros: 2000000,
      userConcurrency: 1,
      globalConcurrency: 4,
    };
    const config: AiQuotaConfig = {
      masterEnabled: true,
      providerAvailable: true,
      budgetConfigured: true,
      flagEnabled: true,
    };

    mocks.fetchAiQuotaConfig.mockResolvedValue({ ok: true, data: config });
    mocks.fetchAiQuotaPolicy.mockResolvedValue({ ok: true, data: policy });
    mocks.updateAiQuotaPolicy.mockImplementation(
      async (values: AiQuotaPolicy) => {
        sent.push(values);
        return { ok: true, data: values };
      }
    );

    await act(async () => {
      render(<AiQuotaPanel />);
    });

    const input = screen.getByLabelText(
      "Chi phí mỗi người mỗi ngày (USD)"
    ) as HTMLInputElement;
    assert.equal(input.value, "0.5");

    fireEvent.change(input, { target: { value: "0.29" } });

    await act(async () => {
      fireEvent.submit(input.form!);
    });

    assert.equal(sent[0].userDailyCostMicros, 290000);
    assert.equal(sent[0].globalDailyCostMicros, 2000000);
    assert.equal(sent[0].userDailyRequests, 10);
  });
});
