import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadModule } from "./helpers/load-module.mjs";

test("chi phí AI nhập bằng USD và gửi đi bằng micro-USD nguyên", async () => {
  const sent = [];
  const policy = {
    userDailyRequests: 10,
    globalDailyRequests: 100,
    userDailyTokens: 1000,
    globalDailyTokens: 10000,
    userDailyCostMicros: 500000,
    globalDailyCostMicros: 2000000,
    userConcurrency: 1,
    globalConcurrency: 4,
  };
  const { AiQuotaPanel } = loadModule("src/features/admin/components/system/ai-quota-panel.tsx", {
    "@/components/shared/error-state": { ErrorState: () => null },
    "../../lib/admin-quota-client": {
      fetchAiQuotaConfig: async () => ({ success: true, data: {} }),
      fetchAiQuotaPolicy: async () => ({ success: true, data: policy }),
      updateAiQuotaPolicy: async (values) => (sent.push(values), { success: true, data: values }),
    },
  });
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(AiQuotaPanel));
  });
  const field = () => renderer.root.findByProps({ name: "userDailyCostMicros" });
  assert.equal(field().props.value, 0.5);
  await act(async () => field().props.onChange({ target: { valueAsNumber: 0.29 } }));
  await act(async () => renderer.root.findByType("form").props.onSubmit({ preventDefault() {} }));
  assert.equal(sent[0].userDailyCostMicros, 290000);
  assert.equal(sent[0].globalDailyCostMicros, 2000000);
  assert.equal(sent[0].userDailyRequests, 10);
  await act(async () => renderer.unmount());
});
