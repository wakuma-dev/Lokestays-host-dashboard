import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
import userEvent from "@testing-library/user-event";
import Profile from "./Profile";
import { useAuthStore } from "@/features/auth";
import type { AuthStore } from "@/features/auth/store/authStore";
import {
  useProfileQuery,
  PROFILE_INFORMATION_SECTION_ID,
} from "@/features/profile";
vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="helmet">{children}</div>
  ),
}));
vi.mock("@/features/auth", () => ({
  useAuthStore: vi.fn(),
}));
vi.mock("@/features/profile", () => ({
  PROFILE_INFORMATION_SECTION_ID: "profile-information",
  ProfileSkeleton: () => <div data-testid="profile-skeleton">Loading...</div>,
  ProfileCard: ({ fullName, userId }: { fullName: string; userId: string }) => (
    <div data-testid="profile-card" data-fullname={fullName} data-userid={userId}>
      {fullName}
    </div>
  ),
  ProfileInformation: (props: {
    uid: string;
    fullName: string;
    email: string;
    phoneNumber: string;
  }) => (
    <div
      data-testid="profile-information"
      data-uid={props.uid}
      data-fullname={props.fullName}
      data-email={props.email}
      data-phone={props.phoneNumber}
    />
  ),
  useProfileQuery: vi.fn(),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = "button",
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));
type AuthUser = {
  uid: string;
  displayName?: string | null;
  email?: string | null;
} | null;
type ProfileData = {
  uid?: string;
  fullName?: string;
  email?: string;
} | null;
function setAuthState(user: AuthUser) {
  const state: AuthStore = {
    user: user as AuthStore["user"],
    loading: false,
    isSubmitting: false,
    error: null,
    setUser: vi.fn(),
    setLoading: vi.fn(),
    login: vi.fn(),
    signup: vi.fn(),
    logOut: vi.fn(),
  };
  vi.mocked(useAuthStore).mockImplementation((selector) => selector(state));
}
type QueryOverrides = Partial<{
  data: ProfileData;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: ReturnType<typeof vi.fn>;
  isFetching: boolean;
}>;
function setProfileQueryState(overrides: QueryOverrides = {}) {
  const refetch = overrides.refetch ?? vi.fn();
  vi.mocked(useProfileQuery).mockReturnValue({
    data: overrides.data ?? null,
    isPending: overrides.isPending ?? false,
    isError: overrides.isError ?? false,
    error: overrides.error ?? null,
    refetch,
    isFetching: overrides.isFetching ?? false,
  } as unknown as ReturnType<typeof useProfileQuery>);
  return { refetch };
}
describe("Profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("renders ProfileSkeleton and passes empty uid when query is pending", () => {
    setAuthState(null);
    setProfileQueryState({ isPending: true });
    render(<Profile />);
    expect(useProfileQuery).toHaveBeenCalledWith("");
    expect(screen.getByTestId("profile-skeleton")).toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });
  it("renders Error message, retries on click, and disables button while fetching", async () => {
    const user = userEvent.setup();
    setAuthState({ uid: "usr_1" });
    const refetch = vi.fn();
    setProfileQueryState({
      isError: true,
      error: new Error("Firestore permission denied"),
      isFetching: false,
      refetch,
    });
    render(<Profile />);
    expect(useProfileQuery).toHaveBeenCalledWith("usr_1");
    expect(
      screen.getByRole("heading", { name: "Unable to load property" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Firestore permission denied"),
    ).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /try again/i });
    expect(retryBtn).not.toBeDisabled();
    await user.click(retryBtn);
    expect(refetch).toHaveBeenCalledTimes(1);
    setProfileQueryState({
      isError: true,
      error: "non-error-payload",
      isFetching: true,
      refetch,
    });
    render(<Profile />);
    expect(
      screen.getByText("Something went wrong while loading this property."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /try again/i })[1],
    ).toBeDisabled();
  });
  it("passes profile fields preferentially to ProfileCard and ProfileInformation", () => {
    setAuthState({
      uid: "auth_uid",
      displayName: "Auth Name",
      email: "auth@example.com",
    });
    setProfileQueryState({
      data: {
        uid: "profile_uid",
        fullName: "Profile Full Name",
        email: "profile@example.com",
      },
    });
    render(<Profile />);
    const card = screen.getByTestId("profile-card");
    expect(card).toHaveAttribute("data-fullname", "Profile Full Name");
    expect(card).toHaveAttribute("data-userid", "auth_uid");
    const section = document.getElementById(PROFILE_INFORMATION_SECTION_ID);
    expect(section).toBeInTheDocument();
    const info = screen.getByTestId("profile-information");
    expect(info).toHaveAttribute("data-uid", "auth_uid");
    expect(info).toHaveAttribute("data-fullname", "Profile Full Name");
    expect(info).toHaveAttribute("data-email", "profile@example.com");
    expect(info).toHaveAttribute("data-phone", "");
  });
  it("falls back to auth user metadata and 'User' sentinel when profile is absent", () => {
    setAuthState({
      uid: "auth_only",
      displayName: "Fallback User",
      email: "fallback@example.com",
    });
    setProfileQueryState({ data: null });
    render(<Profile />);
    expect(screen.getByTestId("profile-card")).toHaveAttribute(
      "data-fullname",
      "Fallback User",
    );
    expect(screen.getByTestId("profile-information")).toHaveAttribute(
      "data-email",
      "fallback@example.com",
    );
    setAuthState({ uid: "no_name", displayName: null, email: null });
    render(<Profile />);
    expect(
      screen.getAllByTestId("profile-card")[1],
    ).toHaveAttribute("data-fullname", "User");
  });
});