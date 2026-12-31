import { describe, vi, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@/test/utils/render";
import DashboardWelcome from "../../components/DashboardWelcome";
import { useAuthStore } from "@/features/auth";
import { useProfileQuery } from "@/features/profile";
vi.stubEnv("VITE_APP_ENV", "development");
vi.stubEnv("VITE_SHOW_ERROR_DETAILS", "false");
vi.mock("@/lib/firebase/env", () => ({
  env: {
    appEnv: "development",
    showErrorDetails: false,
  },
}));
vi.mock("@/lib/firebase/auth", () => ({
  auth: { currentUser: null },
}));
vi.mock("@/features/auth", () => ({
  useAuthStore: vi.fn(),
}));
vi.mock("@/features/profile", () => ({
  useProfileQuery: vi.fn(),
}));
type AuthStoreState = Parameters<Parameters<typeof useAuthStore>[0]>[0];
type ProfileQueryResult = {
  data: { fullName?: string } | undefined;
  isPending: boolean;
  isError: boolean;
  error: { message: string } | null;
};
function mockAuthState(user: { uid: string } | null): void {
  const storeState = { user } as AuthStoreState;
  vi.mocked(useAuthStore).mockImplementation(
    ((selector: (state: AuthStoreState) => unknown) => selector(storeState)) as never,
  );
}
function mockProfileQuery(overrides: Partial<ProfileQueryResult>): void {
  vi.mocked(useProfileQuery).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as never);
}
describe("DashboardWelcome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T08:00:00"));
    mockAuthState({ uid: "host-1" });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });
  it("renders WelcomeSkeleton while profile query is pending", () => {
    mockProfileQuery({ isPending: true });
    const { container } = render(<DashboardWelcome />);
    expect(useProfileQuery).toHaveBeenCalledWith("host-1");
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(2);
  });

  it("renders error alert when profile query fails", () => {
    mockProfileQuery({
      isError: true,
      error: { message: "Failed to load profile" },
    });
    render(<DashboardWelcome />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("aria-live", "assertive");
    expect(alert).toHaveTextContent("Failed to load profile");
  });
  it("renders morning greeting and fullName when profile resolves", () => {
    mockProfileQuery({ data: { fullName: "Wakuma Hailu" } });
    render(<DashboardWelcome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Good morning, Wakuma Hailu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Here's your business performance and daily tasks"),
    ).toBeInTheDocument();
  });
  it("renders afternoon and evening greetings based on local hour", () => {
    mockProfileQuery({ data: { fullName: "Wakuma Hailu" } });
    vi.setSystemTime(new Date("2026-12-31T14:00:00"));
    const afternoonView = render(<DashboardWelcome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Good afternoon, Wakuma Hailu" }),
    ).toBeInTheDocument();
    afternoonView.unmount();
    vi.setSystemTime(new Date("2026-12-31T20:00:00"));
    render(<DashboardWelcome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Good evening, Wakuma Hailu" }),
    ).toBeInTheDocument();
  });
  it("passes empty string to useProfileQuery when user is null", () => {
    mockAuthState(null);
    mockProfileQuery({ data: {} });
    render(<DashboardWelcome />);
    expect(useProfileQuery).toHaveBeenCalledWith("");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Good morning,");
  });

  it("registers a 60s interval and clears it on unmount", () => {
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");
    mockProfileQuery({ data: { fullName: "Wakuma Hailu" } });
    const { unmount } = render(<DashboardWelcome />);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    unmount();
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    clearIntervalSpy.mockRestore();
  });
});