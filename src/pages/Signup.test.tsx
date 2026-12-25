import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { render } from "@/test/utils/render";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";
import Signup from "./Signup";
const mockNavigate = vi.fn();
const mockMutateAsync = vi.fn();
const mockToastAdd = vi.fn();
let mockIsPending = false;
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
  Link: ({
    children,
    to,
    className
  }: {
    children: ReactNode;
    to: string;
    className?: string;
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/ui/toast", () => ({
  useToast: () => ({
    add: mockToastAdd,
  }),
}));
vi.mock("@/features/auth", async () => {
  const [{ MyInput }, { MyCheckbox }, { registerSchema }] = await Promise.all([
    import("@/features/auth/components/FormInput"),
    import("@/features/auth/components/FormCheckbox"),
    import("@/features/auth/schema/authSchema"),
  ]);
  return {
    MyInput,
    MyCheckbox,
    registerSchema,
    useSignup: () => ({
      mutateAsync: mockMutateAsync,
      get isPending() {
        return mockIsPending;
      },
    }),
  };
});
describe("Signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsPending = false;
    mockNavigate.mockResolvedValue(undefined);
  });
 it("renders the registration form, submit action, and login link", () => {
    render(<Signup />);
    expect(screen.getByText("Join as a Host")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Full name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email address")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Password")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Confirm password")).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(
      screen.getByRole("button", { name: /create an account/i })
    ).toBeEnabled();
    const loginLink = screen.getByRole("link", { name: /log in/i });
    expect(loginLink).toHaveAttribute("href", "/login");
  });
it("blocks submission when form fields are empty or invalid", async () => {
    const user = userEvent.setup();
    render(<Signup />);
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await waitFor(() => {
      expect(mockMutateAsync).not.toHaveBeenCalled();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockToastAdd).not.toHaveBeenCalled();
  });
  it("blocks submission when passwords do not match or terms are unchecked", async () => {
    const user = userEvent.setup();
    render(<Signup />);
    await user.type(screen.getByPlaceholderText("Full name"), "Wakuma Hailu");
    await user.type(screen.getByPlaceholderText("Email address"), "host@lokestays.et");
    await user.type(screen.getByPlaceholderText("Password"), "StrongPass123!");
    await user.type(screen.getByPlaceholderText("Confirm password"), "Mismatch123!");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await waitFor(() => {
      expect(mockMutateAsync).not.toHaveBeenCalled();
    });
  });
  it("submits valid registration data, shows success toast, and redirects to /login", async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValueOnce({ uid: "host-1" });
    render(<Signup />);
    await user.type(screen.getByPlaceholderText("Full name"), "Wakuma Hailu");
    await user.type(
      screen.getByPlaceholderText("Email address"),
      "host@lokestays.et"
    );
    await user.type(screen.getByPlaceholderText("Password"), "StrongPass123!");
    await user.type(
      screen.getByPlaceholderText("Confirm password"),
      "StrongPass123!"
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await waitFor(() => {
    expect(mockMutateAsync).toHaveBeenCalledWith({
        fullName: "Wakuma Hailu",
        email: "host@lokestays.et",
        password: "StrongPass123!",
        confirmPassword: "StrongPass123!",
        agreeTerms: true,
      });
    });
   expect(mockToastAdd).toHaveBeenCalledWith({
      type: "success",
      title: "Success",
      description: "User Login successfully",
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/login",
        replace: true,
      });
    });
  });
 it("maps FirebaseError codes to user-facing alerts and error toast", async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockMutateAsync.mockRejectedValueOnce(
      new FirebaseError("auth/email-already-in-use", "Email already in use")
    );
    render(<Signup />);
    await user.type(screen.getByPlaceholderText("Full name"), "Wakuma Hailu");
    await user.type(
      screen.getByPlaceholderText("Email address"),
      "host@lokestays.et"
    );
    await user.type(screen.getByPlaceholderText("Password"), "StrongPass123!");
    await user.type(
      screen.getByPlaceholderText("Confirm password"),
      "StrongPass123!"
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "This email is already registered. Please log in."
    );
    expect(mockToastAdd).toHaveBeenCalledWith({
      type: "error",
      title: "Error",
      description: "User couldn't login",
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
it("renders fallback alert for non-Firebase errors", async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockMutateAsync.mockRejectedValueOnce(new Error("Network down"));
    render(<Signup />);
    await user.type(screen.getByPlaceholderText("Full name"), "Wakuma Hailu");
    await user.type(
      screen.getByPlaceholderText("Email address"),
      "host@lokestays.et");
    await user.type(screen.getByPlaceholderText("Password"), "StrongPass123!");
    await user.type(
      screen.getByPlaceholderText("Confirm password"),
      "StrongPass123!");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong. Please try again");
    expect(mockNavigate).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
  it("disables submit button while signupMutation is pending", () => {
    mockIsPending = true;
    render(<Signup />);
    expect(screen.getByRole("button", { name: /create an account/i })).toBeDisabled();
  });
});