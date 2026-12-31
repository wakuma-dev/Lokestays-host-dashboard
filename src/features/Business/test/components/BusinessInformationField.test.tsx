import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@/test/utils/render";
import type { ReactNode } from "react";
import BusinessInformationField from "../../components/BusinessInformationFields";
import type { BusinessFormApi } from "../../form/business.form";
type MockFieldMeta = {
  isTouched: boolean;
  errors: readonly (string | { message?: unknown } | null | undefined)[];
};
type MockFieldState = {
  value: unknown;
  meta: MockFieldMeta;
};
type MockFormState = {
  values: { businessType: "individual" | "registered" };
  isSubmitting: boolean;
  isDirty: boolean;
};
type FieldChangeSpy = ReturnType<typeof vi.fn<(name: string, value: unknown) => void>>;
type FieldBlurSpy = ReturnType<typeof vi.fn<(name: string) => void>>;
type SubmitSpy = ReturnType<typeof vi.fn<() => Promise<void>>>;
type ResetSpy = ReturnType<typeof vi.fn<() => void>>;
type MockFieldConfig = {
  states: Partial<Record<string, MockFieldState>>;
  handleChange: FieldChangeSpy;
  handleBlur: FieldBlurSpy;
};
function createMockForm(
  overrides?: Partial<{
    formState: Partial<MockFormState>;
    fieldStates: Partial<Record<string, Partial<MockFieldState>>>;
    handleSubmit: SubmitSpy;
    reset: ResetSpy;
  }>,
): {
  form: BusinessFormApi;
  handleChange: FieldChangeSpy;
  handleBlur: FieldBlurSpy;
  handleSubmit: SubmitSpy;
  reset: ResetSpy;
} {
  const handleChange = vi.fn<(name: string, value: unknown) => void>();
  const handleBlur = vi.fn<(name: string) => void>();
  const handleSubmit = overrides?.handleSubmit ?? vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const reset = overrides?.reset ?? vi.fn<() => void>();
  const formState: MockFormState = {
    values: { businessType: "individual" },
    isSubmitting: false,
    isDirty: false,
    ...overrides?.formState,
  };
  const fieldDefaults: Record<string, MockFieldState> = {
    businessName: { value: "Lokestays Addis", meta: { isTouched: false, errors: [] } },
    description: { value: "Cozy stays", meta: { isTouched: false, errors: [] } },
    "contact.email": { value: "host@example.com", meta: { isTouched: false, errors: [] } },
    "contact.phone": { value: "+251911000000", meta: { isTouched: false, errors: [] } },
    "address.country": { value: "Ethiopia", meta: { isTouched: false, errors: [] } },
    "address.city": { value: "Addis Ababa", meta: { isTouched: false, errors: [] } },
    "address.subCity": { value: "Bole", meta: { isTouched: false, errors: [] } },
    "address.streetAddress": { value: "Street 1", meta: { isTouched: false, errors: [] } },
    "legal.legalStructure": { value: "", meta: { isTouched: false, errors: [] } },
    "legal.registeredName": { value: "", meta: { isTouched: false, errors: [] } },
    "legal.registrationNumber": { value: "", meta: { isTouched: false, errors: [] } },
  };
  const config: MockFieldConfig = {
    states: {},
    handleChange,
    handleBlur,
  };
  for (const [key, base] of Object.entries(fieldDefaults)) {
    const patch = overrides?.fieldStates?.[key];
    config.states[key] = {
      value: patch?.value ?? base.value,
      meta: {
        isTouched: patch?.meta?.isTouched ?? base.meta.isTouched,
        errors: patch?.meta?.errors ?? base.meta.errors,
      },
    };
  }
  const MockField = ({
    name,
    children,
  }: {
    name: string;
    children: (field: {
      name: string;
      state: MockFieldState;
      handleChange: (value: unknown) => void;
      handleBlur: () => void;
    }) => ReactNode;
  }) => {
    const state = config.states[name] ?? { value: "", meta: { isTouched: false, errors: [] } };
    return (
      <>
        {children({
          name,
          state,
          handleChange: (value: unknown) => config.handleChange(name, value),
          handleBlur: () => config.handleBlur(name),
        })}
      </>
    );
  };
  const MockSubscribe = ({
    selector,
    children,
  }: {
    selector: (state: MockFormState) => unknown;
    children: (selected: unknown) => ReactNode;
  }) => <>{children(selector(formState))}</>;
  const form = {
    Field: MockField,
    Subscribe: MockSubscribe,
    reset,
    handleSubmit,
  } as unknown as BusinessFormApi;
  return { form, handleChange, handleBlur, handleSubmit, reset };
}
describe("BusinessInformationField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("renders all sections, labels, and description character counter", () => {
    const { form } = createMockForm({
      fieldStates: {
        description: { value: "Hello" },
      },
    });
    render(<BusinessInformationField form={form} />);
    expect(screen.getByRole("heading", { name: "Business profile details" })).toBeInTheDocument();
    expect(screen.getByLabelText("Business name")).toHaveValue("Lokestays Addis");
    expect(screen.getByLabelText("Description")).toHaveValue("Hello");
    expect(screen.getByText("5/500")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveValue("host@example.com");
    expect(screen.getByLabelText("Phone number")).toHaveValue("+251911000000");
    expect(screen.getByLabelText("Country")).toHaveValue("Ethiopia");
    expect(screen.getByLabelText("City")).toHaveValue("Addis Ababa");
    expect(screen.getByLabelText("Sub-city")).toHaveValue("Bole");
    expect(screen.getByLabelText("Street address")).toHaveValue("Street 1");
  });
  it("updates field values and triggers blur handlers", () => {
    const { form, handleChange, handleBlur } = createMockForm();
    render(<BusinessInformationField form={form} />);
    const nameInput = screen.getByLabelText("Business name");
    fireEvent.change(nameInput, { target: { value: "New Name" } });
    fireEvent.blur(nameInput);
    expect(handleChange).toHaveBeenCalledWith("businessName", "New Name");
    expect(handleBlur).toHaveBeenCalledWith("businessName");
  });
  it("displays validation alerts only when field is touched and has string or object error messages", () => {
    const { form } = createMockForm({
      fieldStates: {
        businessName: { meta: { isTouched: true, errors: ["Name is required"] } },
        "contact.email": { meta: { isTouched: true, errors: [{ message: "Invalid email" }] } },
        "address.city": { meta: { isTouched: false, errors: ["Should stay hidden"] } },
      },
    });
    render(<BusinessInformationField form={form} />);
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    expect(screen.getByText("Name is required")).toBeInTheDocument();
    expect(screen.getByText("Invalid email")).toBeInTheDocument();
    expect(screen.queryByText("Should stay hidden")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Business name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email address")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("City")).toHaveAttribute("aria-invalid", "false");
  });
  it("disables legal fields for individual businessType and enables them for registered", () => {
    const { form: individualForm } = createMockForm({
      formState: { values: { businessType: "individual" } },
    });
    const { rerender } = render(<BusinessInformationField form={individualForm} />);
    expect(screen.getByLabelText("Legal structure")).toBeDisabled();
    expect(screen.getByLabelText("Registered name")).toBeDisabled();
    expect(screen.getByLabelText("Registration number")).toBeDisabled();
    const { form: registeredForm, handleChange } = createMockForm({
      formState: { values: { businessType: "registered" } },
    });
    rerender(<BusinessInformationField form={registeredForm} />);
    const legalSelect = screen.getByLabelText("Legal structure");
    expect(legalSelect).not.toBeDisabled();
    fireEvent.change(legalSelect, { target: { value: "private_limited_company" } });
    expect(handleChange).toHaveBeenCalledWith("legal.legalStructure", "private_limited_company");
    fireEvent.change(legalSelect, { target: { value: "" } });
    expect(handleChange).toHaveBeenCalledWith("legal.legalStructure", null);
  });
  it("resets form and calls onCancel when Cancel is clicked while dirty", () => {
    const onCancel = vi.fn();
    const { form, reset } = createMockForm({
      formState: { isDirty: true, isSubmitting: false },
    });
    render(<BusinessInformationField form={form} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
  it("disables Cancel when not dirty and locks both buttons while submitting or disabled", () => {
    const { form: cleanForm } = createMockForm({
      formState: { isDirty: false, isSubmitting: false },
    });
    const { rerender } = render(<BusinessInformationField form={cleanForm} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save" })).not.toBeDisabled();
    const { form: submittingForm } = createMockForm({
      formState: { isDirty: true, isSubmitting: true },
    });
    rerender(<BusinessInformationField form={submittingForm} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  });
  it("calls form.handleSubmit on Save and logs error if submission rejects", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { form: okForm, handleSubmit: okSubmit } = createMockForm();
    const { rerender } = render(<BusinessInformationField form={okForm} />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(okSubmit).toHaveBeenCalledTimes(1));
    const failure = new Error("save failed");
    const { form: failingForm } = createMockForm({
      handleSubmit: vi.fn<() => Promise<void>>().mockRejectedValueOnce(failure),
    });
    rerender(<BusinessInformationField form={failingForm} />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(consoleSpy).toHaveBeenCalledWith("Failed to save business details:", failure),
    );
    consoleSpy.mockRestore();
  });
});