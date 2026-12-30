import { describe, vi, it, expect, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render } from "@/test/utils/render";
import Rooms from "./Rooms";
import { HelmetProvider } from "react-helmet-async";
import type { RoomAmenities } from "@/features/onboarding/types/onboarding.types";
const mockToggleRoomAmenity = vi.fn();
let mockRoomAmenities: RoomAmenities[] = [];
vi.mock("@/features/onboarding/store/onboardingStore", () => ({
    useOnboardingStore: vi.fn((selector) => 
     selector({
        roomAmenities: mockRoomAmenities,
        toggleRoomAmenity: mockToggleRoomAmenity
     }))
}));
function renderRooms(){
    return render(
        <HelmetProvider>
            <Rooms />
        </HelmetProvider>
    );
}
describe("Rooms", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRoomAmenities = [];
    });
    it("renders header, all five categories, all 30 amenities, and initial zero count", () => {
    renderRooms();
    expect(screen.getByRole("heading", {
        name: "Tell guests which amenities they'll find at your place",
    })).toBeInTheDocument();
    expect(
      screen.getByText("You can add more amenities after you publish your listing."),
    ).toBeInTheDocument();
    for (const heading of ["Basics", "Popular", "Features", "Location", "Safety"]) {
      expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    }
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(30);
    for(const button of buttons){
        expect(button).toHaveAttribute("aria-pressed", "false")
    }
    expect(screen.getByText("0 amenities selected")).toBeInTheDocument();
    });
    it("sets document title via Helmet", async () => {
        renderRooms();
        await waitFor(() => {
            expect(document.title).toBe("Room amenities | Lokestays")
        });
    });
    it("hydrates selected amenities from store with aria-pressed and count", () => {
        mockRoomAmenities = ["Wifi", "Pool", "Smoke alarm"];
        renderRooms();
        expect(screen.getByRole("button", {
            name: /Wifi/i
        })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", {
            name: /Pool/i
        })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", {
            name: /Smoke alarm/i
        })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", {
            name: /Kitchen/i
        })).toHaveAttribute("aria-pressed", "false");
        expect(screen.getByText("3 amenities selected")).toBeInTheDocument();
    })
    it("calls toggleRoomAmenity with the exact RoomAmenities value when clicked", async () => {
        const user = userEvent.setup();
        renderRooms();
        await user.click(screen.getByRole("button", { name: /Dedicated workspace/i }));
        expect(mockToggleRoomAmenity).toHaveBeenCalledTimes(1);
        expect(mockToggleRoomAmenity).toHaveBeenCalledWith("Dedicated workspace");
        await user.click(
        screen.getByRole("button", {
        name: /Towels, bed sheets, soap, and toilet paper/i,
        }));
        expect(mockToggleRoomAmenity).toHaveBeenLastCalledWith("Towels, bed sheets, soap, and toilet paper");
    })
    it("marks decorative icons as aria-hidden", () => {
        renderRooms();
        const wifiButton = screen.getByRole("button", { name: /wifi/i });
        const icon = wifiButton.querySelector("svg");
        expect(icon).toHaveAttribute("aria-hidden", "true");
    })
})