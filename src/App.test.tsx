import { describe, vi, test, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
interface AuthUser {
  uid: string;
}
interface AuthState {
  user: AuthUser | null;
  loading: boolean;
}
interface RouterContext {
  authLoading: boolean;
  authUser: AuthUser | null;
}
vi.stubEnv("VITE_APP_ENV", "development");
vi.stubEnv("VITE_SHOW_ERROR_DETAILS", "false");
const mocks = vi.hoisted(() => ({
  authState: {
    user: null as AuthUser | null,
    loading: true,
  },
  invalidate: vi.fn().mockResolvedValue(undefined),
  unsubscribe: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  RouterProvider: ({ context }: { context: RouterContext }) => (
    <div
      data-testid="router-provider"
      data-loading={String(context.authLoading)}
      data-user={context.authUser?.uid ?? "null"}
    >
      Router rendered
    </div>
  ),
}));
vi.mock("./app/router/router", () => ({
  router: {
    invalidate: mocks.invalidate,
  },
}));
vi.mock("./features/auth/hooks/useAuth", () => ({
  default: vi.fn(() => mocks.unsubscribe),
}));
vi.mock("./features/auth/store/authStore", () => ({
  useAuthStore: vi.fn((selector: (state: AuthState) => unknown) =>
    selector(mocks.authState),
  ),
}));
const { default: App } = await import("./App");
const { default: useAuth } = await import("./features/auth/hooks/useAuth");
const { useAuthStore } = await import("./features/auth/store/authStore");
describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authState = {
      user: null,
      loading: true,
    };
    mocks.invalidate.mockResolvedValue(undefined);
  });
  test("should render RouterProvider", () => {
    render(<App />);
    expect(screen.getByTestId("router-provider")).toBeInTheDocument();
  });
  test("should initialize authentication and clean up subscription on unmount", () => {
    const { unmount } = render(<App />);
    expect(useAuth).toHaveBeenCalledTimes(1);
    unmount();
    expect(mocks.unsubscribe).toHaveBeenCalledTimes(1);
  });
  test("should read authentication state from Zustand", () => {
    render(<App />);
    expect(useAuthStore).toHaveBeenCalledTimes(2);
  });
  test("should pass loading state to RouterProvider", () => {
    render(<App />);
    expect(screen.getByTestId("router-provider")).toHaveAttribute(
      "data-loading",
      "true",
    );
  });
  test("should pass authenticated user to RouterProvider", () => {
    mocks.authState = {
      user: { uid: "user-123" },
      loading: false,
    };
    render(<App />);
    const routerProvider = screen.getByTestId("router-provider");
    expect(routerProvider).toHaveAttribute("data-user", "user-123");
    expect(routerProvider).toHaveAttribute("data-loading", "false");
  });
});
