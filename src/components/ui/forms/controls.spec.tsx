import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "../overlays/popover";
import { Checkbox } from "./checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

describe("Radix Form Controls & Popover", () => {
  it("renders Checkbox and toggles checked state", () => {
    const onCheckedChange = vi.fn();
    render(
      <label>
        <Checkbox aria-label="Đồng ý" onCheckedChange={onCheckedChange} />
        <span>Chấp nhận</span>
      </label>
    );

    const box = screen.getByRole("checkbox", { name: "Đồng ý" });
    expect(box).toHaveAttribute("aria-checked", "false");
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("renders Select trigger and Popover trigger/content", () => {
    render(
      <div>
        <Select defaultValue="B1">
          <SelectTrigger aria-label="Trình độ">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="B1">B1</SelectItem>
            <SelectItem value="B2">B2</SelectItem>
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button">Mở gợi ý</button>
          </PopoverTrigger>
          <PopoverContent>Nội dung chi tiết</PopoverContent>
        </Popover>
      </div>
    );

    expect(
      screen.getByRole("combobox", { name: "Trình độ" })
    ).toHaveTextContent("B1");
    fireEvent.click(screen.getByRole("button", { name: "Mở gợi ý" }));
    expect(screen.getByText("Nội dung chi tiết")).toBeInTheDocument();
  });
});
