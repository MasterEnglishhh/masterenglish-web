import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "./badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
import { Field } from "./forms/field";
import { FilterBar } from "./data-display/filter-bar";
import { Input } from "./forms/input";
import { Pagination } from "./data-display/pagination";
import { Skeleton } from "./skeleton";
import { Textarea } from "./forms/textarea";

describe("Core UI primitives", () => {
  it("renders Card, Badge, and Skeleton cleanly with mobile-safe glass rules", () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Tiêu đề thẻ</CardTitle>
          <CardDescription>Mô tả ngắn</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="indigo">Cấp B1</Badge>
          <Skeleton variant="line-sm" />
        </CardContent>
        <CardFooter>Chân thẻ</CardFooter>
      </Card>
    );

    expect(
      screen.getByRole("heading", { name: "Tiêu đề thẻ" })
    ).toBeInTheDocument();
    expect(screen.getByText("Cấp B1").className).toContain("bg-lavender-wash");
    // Ensure backdrop-blur only activates at md: (>= 768px), never unprefixed on mobile
    const cardEl = container.firstElementChild!;
    expect(cardEl.className).toContain("md:backdrop-blur-md");
    expect(cardEl.className).not.toMatch(/(^|\s)backdrop-blur/);
  });

  it("wires Field label, hint, and error to Input and Textarea with aria-invalid", () => {
    render(
      <>
        <Field
          label="Email"
          hint="Dùng email trường"
          error="Email không hợp lệ"
          required
        >
          {(props) => <Input {...props} defaultValue="sai" />}
        </Field>
        <Field label="Ghi chú">
          {(props) => <Textarea {...props} placeholder="Nhập mô tả" />}
        </Field>
      </>
    );

    const emailInput = screen.getByLabelText(/Email/);
    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(emailInput.className).toContain("text-base");
    expect(screen.getByRole("alert")).toHaveTextContent("Email không hợp lệ");
    expect(emailInput.getAttribute("aria-describedby")).toContain("hint");
    expect(emailInput.getAttribute("aria-describedby")).toContain("error");

    const notes = screen.getByLabelText("Ghi chú");
    expect(notes).toHaveAttribute("aria-invalid", "false");
    expect(notes.className).toContain("text-base");
  });

  it("renders Pagination boundary states and FilterBar reset button", async () => {
    const user = userEvent.setup();
    const onPage = vi.fn();
    const onReset = vi.fn();

    render(
      <>
        <FilterBar hasActiveFilters onReset={onReset}>
          <Input aria-label="Tìm kiếm" />
        </FilterBar>
        <Pagination
          page={1}
          totalPages={3}
          onChange={onPage}
          summary="Hiển thị 10 / 30"
        />
      </>
    );

    await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
    assert.equal(onReset.mock.calls.length, 1);

    expect(screen.getByRole("button", { name: "Trang trước" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Trang tiếp" }));
    assert.deepEqual(onPage.mock.calls[0], [2]);
  });
});
