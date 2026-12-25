import type { ReactNode } from "react";
import { beforeEach, describe, vi, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { render } from "@/test/utils/render";
import Login from "./Login";
import { FirebaseError } from "firebase/app";
import userEvent from "@testing-library/user-event";
const mockNavigate = vi.fn();
const mockMutateAsync = vi.fn();
const mockToastAdd = vi.fn();
let mockIsPending = false;
vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => mockNavigate,
    Link: ({
        to,
        children,
        className,
    }: {
        children: ReactNode,
        to: string,
        className?: string
    }) => (
        <a href={to}
           className={className}>
            {children}
           </a>
    )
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
  const [{ MyInput }, { loginSchema }] = await Promise.all([
    import("@/features/auth/components/FormInput"),
    import("@/features/auth/schema/authSchema"),
  ]);
  return {
    MyInput,
    loginSchema,
    useLogin: () => ({
      mutateAsync: mockMutateAsync,
      get isPending() {
        return mockIsPending;
      },
    }),
  };
});
describe("Login", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockIsPending = false;
        mockNavigate.mockResolvedValue(undefined);
    });
    it("render the login form, submit action, and sign up link", () => {
     render(<Login />);
     expect(screen.getByText("Welcome Back")).toBeInTheDocument();
     expect(screen.getByPlaceholderText("Email address")).toBeInTheDocument();
     expect(screen.getByPlaceholderText("Password")).toBeInTheDocument();
     expect(screen.getByRole("button", {
        name: /log in/i
     })).toBeEnabled();
     const signupLink = screen.getByRole("link", { name: /sign up/i });
     expect(signupLink).toHaveAttribute("href", "/signup");
    });
    it("submits valid credentials, shows success toast, and replaces route to /en", async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValueOnce({ uid: "host-1"});
    render(<Login />);
    await user.type(screen.getByPlaceholderText("Email address"),"host@lokestays.et");
    await user.type(screen.getByPlaceholderText("Password"), "StrongPassword123");
    await user.click(screen.getByRole("button", { name: /log in/i}));
    await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith({
            email: "host@lokestays.et",
            password: "StrongPassword123"
        });
    });
    expect(mockToastAdd).toHaveBeenCalledWith({
        type: "success",
        title: "Success",
        description: "User login successfully"
    });
    await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith({
            to: "/en",
            replace: true
        });
    });
    });
    it("maps FirebaseError codes to user-facing alerts and error toast", async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi
          .spyOn(console, "error")
          .mockImplementation(() => {});
          mockMutateAsync.mockRejectedValueOnce(
           new FirebaseError("auth/invalid-credential", "Invalid credential")
    );
    render(<Login />);
    await user.type(
        screen.getByPlaceholderText("Email address"), "host@lokestays.et");
    await user.type(
        screen.getByPlaceholderText("Password"), "WrongPass123");
    await user.click(
        screen.getByRole("button", {
            name: /log in/i
        }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Incorrect email or password.");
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
    mockMutateAsync.mockRejectedValueOnce(new Error("Socket hang up"));
    render(<Login />);
    await user.type(screen.getByPlaceholderText("Email address"), "host@lokestays.et");
    await user.type(screen.getByPlaceholderText("Password"), "StrongPass123");
    await user.click(screen.getByRole("button", {
        name: /log in/i
    }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong. Please try again");
    expect(mockNavigate).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
  it("disables submit button while loginMutation is pending", () => {
   mockIsPending = true;
   render(<Login />);
   expect(screen.getByRole("button", { name: "Loading" })).toBeDisabled();
  });
});
