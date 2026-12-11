import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

describe("Tabs", () => {
  it("switches active tabpanel and invokes onValueChange via Radix Tabs", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs defaultValue="PRACTICE" onValueChange={onValueChange}>
        <TabsList aria-label="Chế độ làm bài TOEIC">
          <TabsTrigger value="PRACTICE">Luyện tập</TabsTrigger>
          <TabsTrigger value="EXAM">Làm full test</TabsTrigger>
        </TabsList>
        <TabsContent value="PRACTICE">Nội dung luyện tập</TabsContent>
        <TabsContent value="EXAM">Nội dung thi thử</TabsContent>
      </Tabs>
    );

    const practiceTab = screen.getByRole("tab", { name: "Luyện tập" });
    const examTab = screen.getByRole("tab", { name: "Làm full test" });

    expect(practiceTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Nội dung luyện tập")).toBeVisible();

    await user.click(examTab);
    expect(examTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Nội dung thi thử")).toBeVisible();
    assert.deepEqual(onValueChange.mock.calls, [["EXAM"]]);
  });
});
