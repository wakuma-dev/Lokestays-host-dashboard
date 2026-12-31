import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@/test/utils/render";
import BusinessTypeSelector from "../../components/BusinessTypeSelector";
import type { BusinessType } from "../../types/business.types";
describe("BusinessTypeSelector", () => {
  let onChange: ReturnType<typeof vi.fn<(nextValue: BusinessType) => void>>;
  beforeEach(() => {
    onChange = vi.fn<(nextValue: BusinessType) => void>();
  });
  it("renders both options and marks active radio with roving tabIndex", () => {
    render(<BusinessTypeSelector value="individual" onChange={onChange} />);
    const individualRadio = screen.getByRole("radio", { name: /Individual/i });
    const registeredRadio = screen.getByRole("radio", {
      name: /Registered business/i,
    });
    expect(
      screen.getByRole("radiogroup", { name: "Business type" }),
    ).toBeInTheDocument();
    expect(individualRadio).toHaveAttribute("aria-checked", "true");
    expect(individualRadio).toHaveAttribute("tabIndex", "0");
    expect(registeredRadio).toHaveAttribute("aria-checked", "false");
    expect(registeredRadio).toHaveAttribute("tabIndex", "-1");
  });
  it("falls back to individual when value is not in BUSINESS_TYPE_VALUES", () => {
    render(
      <BusinessTypeSelector
        value={"unknown" as BusinessType}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("radio", { name: /Individual/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("radio", { name: /Registered business/i }),
    ).toHaveAttribute("aria-checked", "false");
  });
  it("calls onChange when selecting an unselected option and moves focus", () => {
    render(<BusinessTypeSelector value="individual" onChange={onChange} />);
    const registeredRadio = screen.getByRole("radio", {
      name: /Registered business/i,
    });
    fireEvent.click(registeredRadio);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("registered");
    expect(document.activeElement).toBe(registeredRadio);
  });
  it("does not emit onChange when clicking the already selected option", () => {
    render(<BusinessTypeSelector value="registered" onChange={onChange} />);
    fireEvent.click(
      screen.getByRole("radio", { name: /Registered business/i }),
    );
    expect(onChange).not.toHaveBeenCalled();
  });
  it("cycles selection and focus across ArrowRight, ArrowDown, ArrowLeft, and ArrowUp", () => {
    const { rerender } = render(
      <BusinessTypeSelector value="individual" onChange={onChange} />,
    );
    const individualRadio = screen.getByRole("radio", { name: /Individual/i });
    const registeredRadio = screen.getByRole("radio", {
      name: /Registered business/i,
    });
    fireEvent.keyDown(individualRadio, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("registered");
    expect(document.activeElement).toBe(registeredRadio);
    rerender(<BusinessTypeSelector value="registered" onChange={onChange} />);
    fireEvent.keyDown(registeredRadio, { key: "ArrowDown" });
    expect(onChange).toHaveBeenLastCalledWith("individual");
    expect(document.activeElement).toBe(individualRadio);
    rerender(<BusinessTypeSelector value="individual" onChange={onChange} />);
    fireEvent.keyDown(individualRadio, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("registered");
    expect(document.activeElement).toBe(registeredRadio);
    rerender(<BusinessTypeSelector value="registered" onChange={onChange} />);
    fireEvent.keyDown(registeredRadio, { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith("individual");
    expect(document.activeElement).toBe(individualRadio);
  });
  it("ignores non-navigation keys", () => {
    render(<BusinessTypeSelector value="individual" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("radio", { name: /Individual/i }), {
      key: "Enter",
    });
    expect(onChange).not.toHaveBeenCalled();
  });
  it("disables fieldset and suppresses click/keyboard transitions when isDisabled is true", () => {
    render(
      <BusinessTypeSelector value="individual" onChange={onChange} isDisabled />,
    );
    const fieldset = screen.getByRole("group", { name: "Business type" });
    const registeredRadio = screen.getByRole("radio", {
      name: /Registered business/i,
    });
    expect(fieldset).toBeDisabled();
    expect(fieldset).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(registeredRadio);
    fireEvent.keyDown(registeredRadio, { key: "ArrowLeft" });
    expect(onChange).not.toHaveBeenCalled();
  });
});