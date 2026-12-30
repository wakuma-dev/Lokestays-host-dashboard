import { describe, vi, it, beforeEach, expect } from "vitest";
import userEvent from "@testing-library/user-event";
import { screen, waitFor } from "@testing-library/react";
import Pricing from "./Pricing";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
const mockSetPricing = vi.fn();
let mockPricePerNight = 0;
vi.mock("../features/onboarding/store/onboardingStore", () => ({
    useOnboardingStore: vi.fn((selector) =>
        selector({
            pricePerNight: mockPricePerNight,
            setPricing: mockSetPricing
        }))
}));
function renderPricing() {
    return render(
        <HelmetProvider>
            <Pricing />
        </HelmetProvider>
    );
}
describe("Pricing", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPricePerNight = 0;
    });
    it("renders initial empty state when stored price is 0", () => {
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)") as HTMLInputElement;
        expect(input.value).toBe("");
        expect(screen.getAllByText("0 ETB")).toHaveLength(2);
        expect(screen.getByRole("button", { name: "Decrease nightly price" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Increase nightly price" })).toBeEnabled();
    });
    it("hydrates input and preview from existing store value", () => {
        mockPricePerNight = 2500;
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)") as HTMLInputElement;
        expect(input.value).toBe("2500");
        expect(screen.getByText("2,500 ETB")).toBeInTheDocument();
        expect(screen.getByText("17,500 ETB")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Decrease nightly price" }),
        ).toBeEnabled();
    });
    it("resets store price to 0 when input is cleared", async () => {
        const user = userEvent.setup();
        mockPricePerNight = 500;
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)");
        await user.clear(input);
        expect(input).toHaveValue("");
        expect(mockSetPricing).toHaveBeenCalledWith(0);
        expect(screen.getAllByText("0 ETB")).toHaveLength(2);
    });
    it("sets document title via Helmet", async () => {
        renderPricing();
        await waitFor(() => {
            expect(document.title).toBe("Pricing | Lokestays");
        });
    });
    it("updates local state, preview, and store on valid numeric input", async () => {
        const user = userEvent.setup();
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)");
        await user.type(input, "1200");
        expect(input).toHaveValue("1200");
        expect(screen.getByText("1,200 ETB")).toBeInTheDocument();
        expect(screen.getByText("8,400 ETB")).toBeInTheDocument();
        expect(mockSetPricing).toHaveBeenLastCalledWith(1200);
    });
    it("rejects non-digit characters without mutating state or store", async () => {
        const user = userEvent.setup();
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)");
        await user.type(input, "12ab3.4-");
        expect(input).toHaveValue("1234");
        expect(mockSetPricing).toHaveBeenLastCalledWith(1234);
        expect(mockSetPricing).toHaveBeenCalledTimes(4);
    });
    it("resets store price to 0 and shows 0 ETB when input exceeds 1,000,000,000", async () => {
        const user = userEvent.setup();
        renderPricing();
        const input = screen.getByLabelText("Price per night (ETB)");
        await user.type(input, "1000000001");
        expect(mockSetPricing).toHaveBeenCalledWith(0);
        expect(screen.getAllByText("0 ETB")).toHaveLength(2);
        expect(screen.getByRole("button", { name: "Increase nightly price" })).toBeDisabled();
    });
    it("increments price by 100 on plus button click", async () => {
        const user = userEvent.setup();
        renderPricing();
        const incBtn = screen.getByRole("button", {
            name: "Increase nightly price"
        });
        await user.click(incBtn);
        expect(screen.getByText("700 ETB")).toBeInTheDocument();
        expect(screen.getByText("100 ETB")).toBeInTheDocument();
        expect(mockSetPricing).toHaveBeenCalledWith(100);
        expect(screen.getByLabelText("Price per night (ETB)")).toHaveValue("100");
    });
    it("decrements price by 100 on minus button click and clamps at 0", async () => {
        const user = userEvent.setup();
        mockPricePerNight = 50;
        renderPricing();
        const decBtn = screen.getByRole("button", {
            name: "Decrease nightly price"
        });
        await user.click(decBtn);
        expect(decBtn).toBeDisabled();
        expect(mockSetPricing).toHaveBeenCalledWith(0);
        expect(screen.getByLabelText("Price per night (ETB)")).toHaveValue("0");
    });
    it("disables increment button when price reaches 1,000,000,000", () => {
        mockPricePerNight = 1_000_000_000;
        renderPricing();
        expect(screen.getByRole("button", { name: "Increase nightly price" })).toBeDisabled();
    });
});