import { cleanup, screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { useOnboardingStore } from "@/features/onboarding/store/onboardingStore";
import Basics, { Basics as NamedBasics } from "./Basics";
const basicsSchema = z.object({
  guestCapacity: z.number().int().min(1).max(16),
  bedrooms: z.number().int().min(0).max(50),
  beds: z.number().int().min(0).max(50),
  bathrooms: z.number().int().min(0).max(50),
});
type BasicsState = z.infer<typeof basicsSchema>;
const mockSetPropertyBasics = vi.fn<(basics: BasicsState) => void>();
let mockState: BasicsState = {
  guestCapacity: 2,
  bedrooms: 1,
  beds: 1,
  bathrooms: 1,
};
vi.mock("@/features/onboarding/store/onboardingStore", () => ({
  useOnboardingStore: vi.fn(),
}));
const mockedUseOnboardingStore = vi.mocked(useOnboardingStore);
interface RenderResult {
  rerenderWithBasics: (overrides: Partial<BasicsState>) => void;
}
function renderBasics(
  overrides: Partial<BasicsState> = {},
  withHelmetProvider = true,
): RenderResult {
  mockState = basicsSchema.parse({
    guestCapacity: 2,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    ...overrides,
  });
  mockedUseOnboardingStore.mockImplementation((() => ({
    ...mockState,
    setPropertyBasics: mockSetPropertyBasics,
  })) as unknown as typeof useOnboardingStore);
  const page = <Basics key={JSON.stringify(mockState)} />;
  const { rerender } = render(
    withHelmetProvider ? (
      <HelmetProvider>
        {page}
      </HelmetProvider>
    ) : (
      page
    ),
  );
  return {
    rerenderWithBasics: (nextOverrides) => {
      mockState = basicsSchema.parse({ ...mockState, ...nextOverrides });
      const nextPage = <Basics key={JSON.stringify(mockState)} />;
      rerender(
        withHelmetProvider ? (
          <HelmetProvider>
            {nextPage}
          </HelmetProvider>
        ) : (
          nextPage
        ),
      );
    },
  };
}
describe("Basics component", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.className = "";
    mockSetPropertyBasics.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });
  it("exports the same memoized component as both named and default exports", () => {
    expect(NamedBasics).toBe(Basics);
  });
  it("renders landmark, heading, counters, and Helmet metadata", () => {
    renderBasics();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Share some basics about your place",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You'll add more details later, like bed types."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Property basics" }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Select the total guest | Lokestays");
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe(
      "Tell us about the guest capacity, bedrooms, beds and bathrooms of your property.",
    );
    expect(document.body).toHaveClass(
      "overflow-hidden",
      "overscroll-none",
      "h-dvh",
    );
  });
  it("increments and decrements counters within bounds via setPropertyBasics", async () => {
    const user = userEvent.setup();
    const { rerenderWithBasics } = renderBasics({
      guestCapacity: 2,
      bedrooms: 1,
      beds: 2,
      bathrooms: 1,
    });
    await user.click(
      screen.getByRole("button", { name: "Increase Overnight guests" }),
    );
    expect(mockSetPropertyBasics).toHaveBeenLastCalledWith({
      guestCapacity: 3,
      bedrooms: 1,
      beds: 2,
      bathrooms: 1,
    });
    rerenderWithBasics({ guestCapacity: 3 });
    await user.click(screen.getByRole("button", { name: "Decrease Beds" }));
    expect(mockSetPropertyBasics).toHaveBeenLastCalledWith({
      guestCapacity: 3,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
    });
  });
  it("disables decrement at minimum bounds and skips setPropertyBasics calls", async () => {
    const user = userEvent.setup();
    renderBasics({
      guestCapacity: 1,
      bedrooms: 0,
      beds: 0,
      bathrooms: 0,
    });
    const decGuests = screen.getByRole("button", {
      name: "Decrease Overnight guests",
    });
    const decBedrooms = screen.getByRole("button", {
      name: "Decrease Bedrooms",
    });
    expect(decGuests).toBeDisabled();
    expect(decBedrooms).toBeDisabled();
    await user.click(decGuests);
    await user.click(decBedrooms);
    expect(mockSetPropertyBasics).not.toHaveBeenCalled();
  });
  it("disables increment at maximum bounds and skips setPropertyBasics calls", async () => {
    const user = userEvent.setup();
    renderBasics({
      guestCapacity: 16,
      bedrooms: 50,
      beds: 50,
      bathrooms: 50,
    });
    const incGuests = screen.getByRole("button", {
      name: "Increase Overnight guests",
    });
    const incBathrooms = screen.getByRole("button", {
      name: "Increase Bathrooms",
    });
    expect(incGuests).toBeDisabled();
    expect(incBathrooms).toBeDisabled();
    await user.click(incGuests);
    await user.click(incBathrooms);
    expect(mockSetPropertyBasics).not.toHaveBeenCalled();
  });
  it("renders successfully without a HelmetProvider boundary", () => {
    renderBasics({}, false);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});