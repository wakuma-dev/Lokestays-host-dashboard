import { describe, vi, it, expect, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import PropertyDetails from "./PropertyDetails";
const mockUseParams = vi.fn();
const mockRefetch = vi.fn();
const mockUsePropertyQuery = vi.fn();
vi.mock("@tanstack/react-router", () => ({
    useParams: (options: unknown) => mockUseParams(options)
}));
vi.mock("@/features/properties", () => ({
  usePropertyQuery: (propertyId: string) => mockUsePropertyQuery(propertyId),
  PropertyDetailsSkeleton: () => <div data-testid="property-details-skeleton" />,
  PropertyDetailsHeader: () => <header data-testid="property-details-header" />,
  PropertyPhotos: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-photos">{property.id}</div>),
  PropertyBasicInfo: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-basic-info">{property.id}</div>),
  PropertyRooms: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-rooms">{property.id}</div>),
  PropertyLocation: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-location">{property.id}</div>),
  PropertyAmenities: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-amenities">{property.id}</div>),
  PropertySubmissionInfo: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-submission-info">{property.id}</div>),
  PropertyPayment: ({ property }: { property: { id: string } }) => (
    <div data-testid="property-payment">{property.id}</div>),
}));
function renderPropertyDetails(){
    return render(
        <HelmetProvider>
            <PropertyDetails />
        </HelmetProvider>
    )
}
describe("PropertyDetails", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseParams.mockReturnValue({ propertyId: "prop-123" });
        mockUsePropertyQuery.mockReturnValue({
            data: undefined,
            isPending: false,
            isError: false,
            error: null,
            refetch: mockRefetch,
            isFetching: false
        });
    });
    it("reads propertyId from the route and passes it to usePropertyQuery", () => {
        renderPropertyDetails();
        expect(mockUseParams).toHaveBeenCalledWith({from: "/_main/properties/$propertyId"});
        expect(mockUsePropertyQuery).toHaveBeenCalledWith("prop-123");
    });
    it("renders skeleton while query is pending", () => {
        mockUsePropertyQuery.mockReturnValue({
            data: undefined,
            isPending: true,
            isError: false,
            error: null,
            refetch: mockRefetch,
            isFetching: false
        });
        renderPropertyDetails();
        expect(screen.getByTestId("property-details-skeleton")).toBeInTheDocument();
        expect(screen.queryByRole("main")).not.toBeInTheDocument();
    });
    it("sets document title via Helmet when not pending", async () => {
        renderPropertyDetails();
        await waitFor(() => {
            expect(document.title).toBe("Property Details | Lokestays")
        });
    });
    it("renders error message and triggers refetch when Try Again is clicked", async () => {
        const user = userEvent.setup();
        mockUsePropertyQuery.mockReturnValue({
            data: undefined,
            isPending: false,
            isError: true,
            error: new Error("Network failure"),
            refetch: mockRefetch,
            isFetching: false
        });
        renderPropertyDetails();
        expect(screen.getByRole("heading", { name: "Unable to load property" })).toBeInTheDocument();
        expect(screen.getByText("Network failure")).toBeInTheDocument();
        const retryButton = screen.getByRole("button", { name: "Try Again"});
        expect(retryButton).toBeEnabled();
        await user.click(retryButton);
        expect(mockRefetch).toHaveBeenCalledTimes(1);
    });
    it("renders fallback error message when error is not an Error instance and disables button while refetching", () => {
        mockUsePropertyQuery.mockReturnValue({
            data: undefined,
            isPending: false,
            isError: true,
            error: "Unexpected error",
            refetch: mockRefetch,
            isFetching: true
        });
        renderPropertyDetails();
        expect(screen.getByText("Something went wrong while loading this property.")).toBeInTheDocument();
        const retryButton = screen.getByRole("button", { name: "Try Again" });
        expect(retryButton).toBeDisabled();
        expect(retryButton.querySelector("svg")).toHaveClass("animate-spin");
    })
    it("renders Property Not Found when query succeeds with no property", () => {
        mockUsePropertyQuery.mockReturnValue({ 
           data: null,
           isPending: false,
           isError: false,
           error: null,
           refetch: mockRefetch,
           isFetching: false
        });
        renderPropertyDetails();
        expect(screen.getByRole("heading", {
            name: "Property Not Found"
        })).toBeInTheDocument();
        expect(screen.getByText("This property doesn't exist or is no longer available.")).toBeInTheDocument();
    })
    it("renders all property detail sections with the loaded property", () => {
        mockUsePropertyQuery.mockReturnValue({
            data: { id: "prop-123" },
            isPending: false,
            isError: false,
            error: null,
            refetch: mockRefetch,
            isFetching: false
        });
        renderPropertyDetails();
        expect(screen.getByTestId("property-details-header")).toBeInTheDocument();
        for (const testId of [
            "property-photos",
            "property-basic-info",
            "property-rooms",
            "property-location",
            "property-amenities",
            "property-submission-info",
            "property-payment",
        ]){
            expect(screen.getByTestId(testId)).toHaveTextContent("prop-123");
        }
    })
})