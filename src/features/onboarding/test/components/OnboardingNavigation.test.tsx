import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";
import { OnboardingNavigation } from "../../components/OnboardingNavigation";
const mockNavigate = vi.fn();
const mockAddToast = vi.fn();
const mockResetOnboarding = vi.fn();
const mockGetPropertyDraftById = vi.fn();
const mockUpdatePropertyDraft = vi.fn();
const mockSubmitPropertyDraft = vi.fn();
const mockInitializePropertyDraft = vi.fn();
const mockSteps = [
  { path: "/onboarding/structure", label: "Structure" },
  { path: "/onboarding/location", label: "Location" },
  { path: "/onboarding/pricing", label: "Pricing" },
];
interface MockOnboardingState {
  draftId: string | null;
  structure: string | null;
  privacyType: string | null;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    neighborhood: string;
  } | null;
  guestCapacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: string[];
  roomAmenities: string[];
  photos: string[];
  paymentProvider: string | null;
  paymentAccount: string;
  pricePerNight: number;
  currency: string;
  resetOnboarding: () => void;
}
const createBaseState = (
  overrides?: Partial<MockOnboardingState>,
): MockOnboardingState => ({
  draftId: "draft-123",
  structure: "house",
  privacyType: "entire_place",
  location: {
    latitude: 9.03,
    longitude: 38.74,
    address: "Bole Road",
    city: "Addis Ababa",
    neighborhood: "Bole",
  },
  guestCapacity: 4,
  bedrooms: 2,
  beds: 2,
  bathrooms: 1,
  amenities: ["wifi"],
  roomAmenities: ["tv"],
  photos: ["https://example.com/photo.jpg"],
  paymentProvider: "telebirr",
  paymentAccount: "0911223344",
  pricePerNight: 1500,
  currency: "ETB",
  resetOnboarding: mockResetOnboarding,
  ...overrides,
});
let currentStoreState: MockOnboardingState = createBaseState();
let currentPathname = mockSteps[0].path;
let mockCurrentUser: { uid: string } | null = { uid: "user-abc" };
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => string;
  }) => select({ location: { pathname: currentPathname } }),
}));
vi.mock("@/features/onboarding", () => ({
  get onboardingSteps() {
    return mockSteps;
  },
}));
vi.mock("@/components/ui/toast", () => ({
  useToast: () => ({ add: mockAddToast }),
}));
vi.mock("../../api/onboarding.api", () => ({
  getPropertyDraftById: (...args: unknown[]) =>
    mockGetPropertyDraftById(...args),
  updatePropertyDraft: (...args: unknown[]) => mockUpdatePropertyDraft(...args),
  submitPropertyDraft: (...args: unknown[]) => mockSubmitPropertyDraft(...args),
}));
vi.mock("../../lib/initializePropertyDraft", () => ({
  initializePropertyDraft: (...args: unknown[]) =>
    mockInitializePropertyDraft(...args),
}));
vi.mock("@/lib/firebase/auth", () => ({
  auth: {
    get currentUser() {
      return mockCurrentUser;
    },
  },
}));
vi.mock("@/lib/firebase/env", () => ({
  env: {},
}));
vi.mock("@/lib/firebase/config", () => ({
  app: {},
  db: {},
}));
vi.mock("@/lib/firebase/firestore", () => ({
  db: {},
}));
vi.mock("../../store/onboardingStore", () => {
  const useOnboardingStore = <T,>(
    selector: (state: MockOnboardingState) => T,
  ): T => selector(currentStoreState);
  useOnboardingStore.getState = () => currentStoreState;
  return { useOnboardingStore };
});
describe("OnboardingNavigation", () => {
  const user = userEvent.setup();
  beforeEach(() => {
    vi.clearAllMocks();
    currentStoreState = createBaseState();
    currentPathname = mockSteps[0].path;
    mockCurrentUser = { uid: "user-abc" };
    mockGetPropertyDraftById.mockResolvedValue({
      id: "draft-123",
      status: "draft",
    });
    mockInitializePropertyDraft.mockResolvedValue("new-draft-999");
    mockUpdatePropertyDraft.mockResolvedValue(undefined);
    mockSubmitPropertyDraft.mockResolvedValue(undefined);
    mockNavigate.mockResolvedValue(undefined);
  });
  describe("Rendering and step state", () => {
    it("renders 'Create property' without a Back button on the first step", () => {
      currentPathname = mockSteps[0].path;
      render(<OnboardingNavigation />);
      expect(
        screen.queryByRole("button", {
          name: /go to previous onboarding step/i,
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Create property" }),
      ).toBeEnabled();
    });
    it("renders 'Back' and 'Continue' on intermediate steps", () => {
      currentPathname = mockSteps[1].path;
      render(<OnboardingNavigation />);
      expect(
        screen.getByRole("button", {
          name: /go to previous onboarding step/i,
        }),
      ).toBeEnabled();
      expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
    });
    it("renders 'Submit property' on the last step", () => {
      currentPathname = mockSteps[2].path;
      render(<OnboardingNavigation />);
      expect(
        screen.getByRole("button", { name: "Submit property" }),
      ).toBeEnabled();
    });
    it("falls back to first step when pathname is unrecognized", () => {
      currentPathname = "/unknown/path";
      render(<OnboardingNavigation />);
      expect(
        screen.getByRole("button", { name: "Create property" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", {
          name: /go to previous onboarding step/i,
        }),
      ).not.toBeInTheDocument();
    });
    it("disables primary action when isValid is false", () => {
      currentPathname = mockSteps[1].path;
      render(<OnboardingNavigation isValid={false} />);
      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    });
    it("disables both buttons and shows busy state when external isSubmitting is true", () => {
      currentPathname = mockSteps[1].path;
      render(<OnboardingNavigation isSubmitting={true} />);
      const backButton = screen.getByRole("button", {
        name: /go to previous onboarding step/i,
      });
      const continueButton = screen.getByRole("button", { name: "..." });
      expect(backButton).toBeDisabled();
      expect(continueButton).toBeDisabled();
      expect(continueButton).toHaveAttribute("aria-busy", "true");
    });
    it("disables 'Submit property' on last step if paymentProvider is null or paymentAccount is blank", () => {
      currentPathname = mockSteps[2].path;
      currentStoreState = createBaseState({
        paymentProvider: null,
        paymentAccount: "0911223344",
      });
      const { rerender } = render(<OnboardingNavigation />);
      expect(
        screen.getByRole("button", { name: "Submit property" }),
      ).toBeDisabled();
      currentStoreState = createBaseState({
        paymentProvider: "telebirr",
        paymentAccount: "   ",
      });
      rerender(<OnboardingNavigation />);
      expect(
        screen.getByRole("button", { name: "Submit property" }),
      ).toBeDisabled();
    });
  });
  describe("Back navigation", () => {
    it("navigates to the previous step when Back is clicked", async () => {
      currentPathname = mockSteps[1].path;
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", {
          name: /go to previous onboarding step/i,
        }),
      );
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith({ to: mockSteps[0].path });
    });
  });
  describe("Draft lifecycle and continue flow", () => {
    it("reuses existing draft if status is 'draft' and navigates to next step", async () => {
      currentPathname = mockSteps[0].path;
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Create property" }),
      );
      await waitFor(() => {
        expect(mockGetPropertyDraftById).toHaveBeenCalledWith(
          "draft-123",
          "user-abc",
        );
        expect(mockInitializePropertyDraft).not.toHaveBeenCalled();
        expect(mockNavigate).toHaveBeenCalledWith({ to: mockSteps[1].path });
      });
    });
    it("calls custom onContinue callback instead of navigating when provided", async () => {
      const onContinue = vi.fn();
      currentPathname = mockSteps[1].path;
      render(<OnboardingNavigation onContinue={onContinue} />);
      await user.click(screen.getByRole("button", { name: "Continue" }));
      await waitFor(() => {
        expect(onContinue).toHaveBeenCalledTimes(1);
        expect(mockNavigate).not.toHaveBeenCalled();
      });
    });
    it("resets onboarding and initializes a new draft if existing draft is not in 'draft' status", async () => {
      mockGetPropertyDraftById.mockResolvedValueOnce({
        id: "draft-123",
        status: "submitted",
      });
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Create property" }),
      );
      await waitFor(() => {
        expect(mockResetOnboarding).toHaveBeenCalledTimes(1);
        expect(mockInitializePropertyDraft).toHaveBeenCalledTimes(1);
        expect(mockNavigate).toHaveBeenCalledWith({ to: mockSteps[1].path });
      });
    });
    it("resets onboarding and re-initializes draft on Firebase 'permission-denied' error", async () => {
      mockGetPropertyDraftById.mockRejectedValueOnce(
        new FirebaseError("permission-denied", "Insufficient permissions"),
      );
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Create property" }),
      );
      await waitFor(() => {
        expect(mockResetOnboarding).toHaveBeenCalledTimes(1);
        expect(mockInitializePropertyDraft).toHaveBeenCalledTimes(1);
        expect(mockAddToast).not.toHaveBeenCalled();
      });
    });
    it("surfaces error toast and does not reset onboarding on non-permission Firebase errors", async () => {
      mockGetPropertyDraftById.mockRejectedValueOnce(
        new FirebaseError("unavailable", "Network partition"),
      );
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Create property" }),
      );
      await waitFor(() => {
        expect(mockResetOnboarding).not.toHaveBeenCalled();
        expect(mockInitializePropertyDraft).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith({
          type: "error",
          title: "Unable to continue property setup",
          description: expect.stringContaining("Network partition"),
        });
      });
    });
    it("shows error toast if draftId exists but auth.currentUser is null", async () => {
      mockCurrentUser = null;
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Create property" }),
      );
      await waitFor(() => {
        expect(mockGetPropertyDraftById).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith({
          type: "error",
          title: "Unable to continue property setup",
          description: "Authentication required.",
        });
      });
    });
  });
  describe("Final submission flow", () => {
    it("updates draft, submits, resets store, toasts success, and navigates to first step", async () => {
      currentPathname = mockSteps[2].path;
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Submit property" }),
      );
      await waitFor(() => {
        expect(mockUpdatePropertyDraft).toHaveBeenCalledWith("draft-123", {
          structure: "house",
          privacyType: "entire_place",
          location: {
            latitude: 9.03,
            longitude: 38.74,
            address: "Bole Road",
            city: "Addis Ababa",
            neighborhood: "Bole",
          },
          guestCapacity: 4,
          bedrooms: 2,
          beds: 2,
          bathrooms: 1,
          amenities: ["wifi"],
          roomAmenities: ["tv"],
          photos: ["https://example.com/photo.jpg"],
          paymentProvider: "telebirr",
          paymentAccount: "0911223344",
          pricePerNight: 1500,
          currency: "ETB",
          currentStep: "pricing",
        });
        expect(mockSubmitPropertyDraft).toHaveBeenCalledWith("draft-123");
        expect(mockResetOnboarding).toHaveBeenCalledTimes(1);
        expect(mockAddToast).toHaveBeenCalledWith({
          type: "success",
          title: "Property submitted",
          description: "Your property has been submitted for review.",
        });
        expect(mockNavigate).toHaveBeenCalledWith({ to: mockSteps[0].path });
      });
    });
    it("omits pricePerNight from update payload when pricePerNight <= 0", async () => {
      currentPathname = mockSteps[2].path;
      currentStoreState = createBaseState({ pricePerNight: 0 });
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Submit property" }),
      );
      await waitFor(() => {
        const [, payload] = (mockUpdatePropertyDraft as Mock).mock.calls[0];
        expect(payload).not.toHaveProperty("pricePerNight");
      });
    });
    it("rejects submission with error toast when location coordinates are invalid or missing", async () => {
      currentPathname = mockSteps[2].path;
      currentStoreState = createBaseState({
        location: {
          latitude: Number.NaN,
          longitude: 38.74,
          address: "Bole Road",
          city: "Addis Ababa",
          neighborhood: "Bole",
        },
      });
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Submit property" }),
      );
      await waitFor(() => {
        expect(mockUpdatePropertyDraft).not.toHaveBeenCalled();
        expect(mockSubmitPropertyDraft).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith({
          type: "error",
          title: "Property submission failed",
          description:
            "Please select a valid property location before submitting.",
        });
      });
    });
    it("handles non-Error thrown values with a fallback error message", async () => {
      currentPathname = mockSteps[2].path;
      mockSubmitPropertyDraft.mockRejectedValueOnce("unexpected-string-error");
      render(<OnboardingNavigation />);
      await user.click(
        screen.getByRole("button", { name: "Submit property" }),
      );
      await waitFor(() => {
        expect(mockResetOnboarding).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith({
          type: "error",
          title: "Property submission failed",
          description: "Something went wrong while submitting your property.",
        });
      });
    });
  });
});