import { describe, vi, it, expect } from "vitest";
import userEvent from "@testing-library/user-event";
import { MyInput, type InputProps } from "../../components/FormInput";
import { fireEvent, screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
vi.mock("@/components/ui/input", () => ({
    Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
}))
vi.mock("@/components/ui/field", () => ({
  Field: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
  FieldError: ({
    children,
    id,
    className,
  }: {
    children: React.ReactNode;
    id?: string;
    className?: string;
  }) => (
    <div role="alert" id={id} className={className}>
      {children}
    </div>
  ),
}));
type FieldOverrides={
    name?: string;
    value?: string;
    isTouched?: boolean;
    errors?: readonly unknown[];
    handleChange?: (value: string) => void;
    handleBlur?: () => void;
}
function createFieldApi(overrides: FieldOverrides = {}): InputProps["field"] {
  return {
    name: overrides.name ?? "email",
    state: {
      value: overrides.value ?? "",
      meta: {
        isTouched: overrides.isTouched ?? false,
        errors: overrides.errors ?? [],
      },
    },
    handleChange: overrides.handleChange ?? vi.fn(),
    handleBlur: overrides.handleBlur ?? vi.fn(),
  };
}
function renderInput(
  overrides: Omit<Partial<InputProps>, "field"> & { field?: FieldOverrides } = {},
) {
  const { field: fieldOverrides, ...rest } = overrides;
  const field = createFieldApi(fieldOverrides);
  const props: InputProps = {
    field,
    placeholder: rest.placeholder ?? "Enter email",
    autoComplete: rest.autoComplete ?? "email",
    type: rest.type,
    isPasswordField: rest.isPasswordField,
  };
  return { ...render(<MyInput {...props} />), field };
}
describe("MyInput", () => {
    describe("rendering and form integration", () => {
    it("renders input with accessibility attributes and forwards change/blur events", async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      const handleBlur = vi.fn();
      renderInput({
        placeholder: "Email address",
        autoComplete: "email",
        type: "email",
        field: { name: "email", handleChange, handleBlur },
      });
        const input = screen.getByPlaceholderText("Email address");
        expect(input).toHaveAttribute("id", "email");
        expect(input).toHaveAttribute("name", "email");
        expect(input).toHaveAttribute("type", "email");
        expect(input).toHaveAttribute("autoComplete", "email");
        expect(input).toHaveAttribute("aria-invalid", "false");
        expect(input).not.toHaveAttribute("aria-describedby");
        await user.type(input, "dev@example.com");
        expect(handleChange).toHaveBeenCalledTimes("dev@example.com".length);
        expect(handleChange).toHaveBeenLastCalledWith("dev@example.com");
        await user.tab();
        expect(handleBlur).toHaveBeenCalledTimes(1);
    });
    it("dispatches raw target value on synthetic change event", () => {
      const handleChange = vi.fn();
      renderInput({ field: { handleChange } });
      const input = screen.getByPlaceholderText("Enter email");
      fireEvent.change(input, { target: { value: "  trimmed-check  " } });
      expect(handleChange).toHaveBeenCalledWith("  trimmed-check  ");
    });
    describe("password visibility toggle", () => {
    it("toggles password visibility, aria-pressed, and aria-label", async () => {
      const user = userEvent.setup();
      renderInput({
        placeholder: "Password",
        autoComplete: "current-password",
        isPasswordField: true,
        type: "email",
        field: { name: "password" },
      });
      const input = screen.getByPlaceholderText("Password");
      const toggle = screen.getByRole("button", { name: "Show password" });
      expect(input).toHaveAttribute("type", "password");
      expect(toggle).toHaveAttribute("aria-pressed", "false");
      expect(toggle).toHaveAttribute("type", "button");
      await user.click(toggle);
      expect(input).toHaveAttribute("type", "text");
      expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: "Hide password" }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Hide password" }));
      expect(input).toHaveAttribute("type", "password");
      expect(toggle).toHaveAttribute("aria-pressed", "false");
    });

    it("does not render password toggle button when isPasswordField is false", () => {
      renderInput({ isPasswordField: false });
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });
  });

  describe("error state and getErrorMessage normalization", () => {
    it("suppresses errors when field is not touched", () => {
      renderInput({
        field: {
          name: "email",
          isTouched: false,
          errors: ["Invalid email", { message: "Required" }],
        },
      });

      const input = screen.getByPlaceholderText("Enter email");
      expect(input).toHaveAttribute("aria-invalid", "false");
      expect(input).not.toHaveAttribute("aria-describedby");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("deduplicates and joins string and { message } errors when touched", () => {
      renderInput({
        field: {
          name: "email",
          isTouched: true,
          errors: [
            "Required",
            { message: "Required" },
            { message: "Invalid format" },
            { message: 123 },
            null,
            undefined,
            {},
            "",
          ],
        },
      });

      const input = screen.getByPlaceholderText("Enter email");
      const alert = screen.getByRole("alert");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", "email-errors");
      expect(alert).toHaveAttribute("id", "email-errors");
      expect(alert).toHaveTextContent("Required, Invalid format");
    });
    it("treats empty or unparseable error arrays as valid even when touched", () => {
      renderInput({
        field: {
          name: "email",
          isTouched: true,
          errors: [null, { message: null }],
        },
      });
      const input = screen.getByPlaceholderText("Enter email");
      expect(input).toHaveAttribute("aria-invalid", "false");
      expect(input).not.toHaveAttribute("aria-describedby");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });
});
