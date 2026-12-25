import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BusinessDetails from "./BusinessDetails";
import type { BusinessType } from "@/features/Business/types/business.types"; 
import { render } from "@/test/utils/render";
interface MockFormValues {
  businessType: BusinessType;
  legal: {
    legalStructure: string | null;
    registeredName: string;
    registrationNumber: string;
  };
}
const mockSetFieldValue = vi.fn();
const mockFormState: { values: MockFormValues } = {
  values: {
    businessType: "registered",
    legal: {
      legalStructure: "private_limited_company",
      registeredName: "LokeStays Holdings",
      registrationNumber: "REG-001",
    },
  },
};

vi.mock("@/features/Business", () => ({
  useBusinessForm: () => ({
    setFieldValue: mockSetFieldValue,
    Subscribe: ({
      selector,
      children,
    }: {
      selector: (state: { values: MockFormValues }) => BusinessType;
      children: (value: BusinessType) => ReactNode;
    }) => children(selector(mockFormState)),
  }),
  BusinessTypeSelector: ({
    value,
    onChange,
  }: {
    value: BusinessType;
    onChange: (next: BusinessType) => void;
  }) => (
    <div>
      <span data-testid="business-type-value">{value}</span>
      <button type="button" onClick={() => onChange("individual")}>
        Select Individual
      </button>
      <button type="button" onClick={() => onChange("registered")}>
        Select Registered
      </button>
    </div>
  ),
  BusinessInformationFields: () => (
    <div data-testid="business-information-fields">Business Information Fields</div>
  ),
}));
function renderBusinessDetails() {
  return render(
    <HelmetProvider>
      <BusinessDetails />
    </HelmetProvider>,
  );
}
describe("BusinessDetails", () => {
  beforeEach(() => {
    mockSetFieldValue.mockReset();
    mockFormState.values = {
      businessType: "registered",
      legal: {
        legalStructure: "private_limited_company",
        registeredName: "LokeStays Holdings",
        registrationNumber: "REG-001",
      },
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });
  it("renders heading, description, separator, selector value, and information fields", async () => {
    renderBusinessDetails();
    expect(
      await screen.findByRole("heading", { name: "Business Details" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Provide information about your rental business."),
    ).toBeInTheDocument();
    expect(screen.getByRole("separator")).toBeInTheDocument();
    expect(screen.getByTestId("business-type-value")).toHaveTextContent("registered");
    expect(screen.getByTestId("business-information-fields")).toBeInTheDocument();
  });
  it("updates document title and meta description via Helmet", async () => {
    renderBusinessDetails();
    await waitFor(() => {
      expect(document.title).toBe("Business Details | Lokestays");
    });
    const descriptionMeta = document.querySelector('meta[name="description"]');
    expect(descriptionMeta).toHaveAttribute(
      "content",
      "Manage your Lokestays business information.",
    );
  });

  it("clears legal fields when switching businessType to individual", async () => {
    const user = userEvent.setup();
    renderBusinessDetails();
    await user.click(
      await screen.findByRole("button", { name: "Select Individual" }),
    );
    expect(mockSetFieldValue).toHaveBeenCalledTimes(4);
    expect(mockSetFieldValue).toHaveBeenNthCalledWith(1, "businessType", "individual");
    expect(mockSetFieldValue).toHaveBeenNthCalledWith(2, "legal.legalStructure", null);
    expect(mockSetFieldValue).toHaveBeenNthCalledWith(3, "legal.registeredName", "");
    expect(mockSetFieldValue).toHaveBeenNthCalledWith(4, "legal.registrationNumber", "");
  });
  it("sets only businessType when switching to registered", async () => {
    const user = userEvent.setup();
    mockFormState.values.businessType = "individual";
    renderBusinessDetails();
    await user.click(
      await screen.findByRole("button", { name: "Select Registered" }),
    );
    expect(mockSetFieldValue).toHaveBeenCalledTimes(1);
    expect(mockSetFieldValue).toHaveBeenCalledWith("businessType", "registered");
  });
});