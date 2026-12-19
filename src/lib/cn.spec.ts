import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("combines conditional classes and lets later Tailwind utilities override earlier ones", () => {
    assert.equal(
      cn("p-4 bg-paper", false && "hidden", "p-2 bg-indigo"),
      "p-2 bg-indigo"
    );
    assert.equal(
      cn("text-muted font-medium", undefined, null, "text-ink"),
      "font-medium text-ink"
    );
  });
});
