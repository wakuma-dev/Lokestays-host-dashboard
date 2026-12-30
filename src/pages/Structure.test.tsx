import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { render } from "@/test/utils/render";
import Structure from "./Structure";
import type { PropertyStructure } from "@/features/onboarding";
const mockSetStructure = vi.fn();
let mockStructure: PropertyStructure | "" = "";
vi.mock("@/features/onboarding/store/onboardingStore", () => ({
  useOnboardingStore: vi.fn((selector) =>
    selector({
      structure: mockStructure,
      setStructure: mockSetStructure,
    }),
  ),
}));
function renderStructure() {
  return render(
    <HelmetProvider>
      <Structure />
    </HelmetProvider>,
  );
}
describe("Structure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStructure = "";
  });
  it("renders header, accessible group, and all 30 property structure options", () => {
    renderStructure();
    expect(
      screen.getByRole("heading", {
        name: "Which of these best describes your place?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Select the property type you want to host."),
    ).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Property structure" });
    expect(group).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(30);
    buttons.forEach((button) => {
      expect(button).toHaveAttribute("aria-pressed", "false");
    });
  });
it("sets document title via Helmet", async () => {
    renderStructure();
    await waitFor(() => {
      expect(document.title).toBe("Property structure | Lokestays");
    });
  });
it("marks only the stored structure option as pressed", () => {
    mockStructure = "Apartment";
    renderStructure();
    expect(screen.getByRole("button", { name: "Apartment" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "House" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
it("calls setStructure with the selected option value on click", async () => {
    const user = userEvent.setup();
    renderStructure();
    await user.click(screen.getByRole("button", { name: "Castle" }));
    expect(mockSetStructure).toHaveBeenCalledTimes(1);
    expect(mockSetStructure).toHaveBeenCalledWith("Castle");
  });
it("handles special characters in option labels such as Bed & breakfast and Shepherd’s hut", async () => {
    const user = userEvent.setup();
    renderStructure();
    await user.click(screen.getByRole("button", { name: "Bed & breakfast" }));
    expect(mockSetStructure).toHaveBeenLastCalledWith("Bed & breakfast");
    await user.click(screen.getByRole("button", { name: "Shepherd’s hut" }));
    expect(mockSetStructure).toHaveBeenLastCalledWith("Shepherd’s hut");
  });
it("renders decorative icons with aria-hidden", () => {
    renderStructure();
    const houseButton = screen.getByRole("button", { name: "House" });
    const svg = houseButton.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});