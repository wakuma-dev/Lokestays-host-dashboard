import { cleanup, screen, within } from "@testing-library/react";
import { render } from "@/test/utils/render";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AMENITY_CATEGORIES } from "@/features/onboarding/constants/amenities.constants";
import type { PropertyAmenity } from "@/features/onboarding/types/onboarding.types";
import { useOnboardingStore } from "@/features/onboarding/store/onboardingStore";
import Amenities, { Amenities as NamedAmenities } from "./Amenities";
const mockToggleAmenity = vi.fn<(amenity: PropertyAmenity) => void>();
const actualToggleAmenity = useOnboardingStore.getState().toggleAmenity;
function renderAmenities(initialAmenities: PropertyAmenity[] = []): void {
  useOnboardingStore.setState({
    amenities: initialAmenities,
    toggleAmenity: mockToggleAmenity,
  });
  render(
    <HelmetProvider>
      <Amenities />
    </HelmetProvider>,
  );
}
describe("Amenities component", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    mockToggleAmenity.mockClear();
    useOnboardingStore.setState({
      amenities: [],
      toggleAmenity: mockToggleAmenity,
    });
  });
  afterEach(() => {
    cleanup();
    useOnboardingStore.setState({
      amenities: [],
      toggleAmenity: actualToggleAmenity,
    });
    vi.clearAllMocks();
  });
  it("exports the same memoized component as both named and default exports", () => {
    expect(NamedAmenities).toBe(Amenities);
  });
  it("renders main landmark, heading, Helmet metadata, and all amenity categories", () => {
    renderAmenities(["wifi"]);
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass(
      "min-h-0",
      "w-full",
      "overflow-x-hidden",
      "bg-[#FDFDFD]",
      "text-[#201b15]",
      "dark:bg-[#0A0A0A]",
      "dark:text-white",
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Tell guests which amenities they'll find at your place",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You can add more amenities after you publish your listing."),
    ).toBeInTheDocument();
    expect(document.title).toBe("Choose your amenities | Lokestays");
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe("Tell guests which amenities they'll find at your property.");
    for (const category of AMENITY_CATEGORIES) {
      const region = screen.getByRole("region", { name: category.title });
      expect(region).toBeInTheDocument();
      for (const amenity of category.amenities) {
        const label = within(region).getByText(amenity.label, { exact: true });
        expect(label.closest("button")).toBeInTheDocument();
      }
    }
  });
  it("auto-selects the first amenity via useEffect when amenities list is empty", () => {
    renderAmenities([]);
    expect(mockToggleAmenity).toHaveBeenCalledTimes(1);
    expect(mockToggleAmenity).toHaveBeenCalledWith(
      AMENITY_CATEGORIES[0].amenities[0].value,
    );
  });
  it("does not auto-select when at least one amenity is already selected", () => {
    renderAmenities(["wifi"]);
    expect(mockToggleAmenity).not.toHaveBeenCalled();
  });
  it("reflects aria-pressed state and calls toggleAmenity when clicked", async () => {
    const user = userEvent.setup();
    const firstAmenity = AMENITY_CATEGORIES[0].amenities[0];
    const secondAmenity = AMENITY_CATEGORIES[0].amenities[1];
    renderAmenities([firstAmenity.value]);
    const selectedButton = screen.getByRole("button", {
      name: new RegExp(firstAmenity.label, "i"),
    });
    const unselectedButton = screen.getByRole("button", {
      name: new RegExp(`^${secondAmenity.label}$`, "i"),
    });
    expect(selectedButton).toHaveAttribute("aria-pressed", "true");
    expect(unselectedButton).toHaveAttribute("aria-pressed", "false");
    await user.click(unselectedButton);
    expect(mockToggleAmenity).toHaveBeenCalledWith(secondAmenity.value);
    await user.click(selectedButton);
    expect(mockToggleAmenity).toHaveBeenCalledWith(firstAmenity.value);
  });
  it("renders successfully without a HelmetProvider boundary", () => {
    useOnboardingStore.setState({ amenities: ["wifi"] });
    render(<Amenities />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});