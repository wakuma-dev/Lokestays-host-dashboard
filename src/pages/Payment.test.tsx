import { describe, vi, it, expect, beforeEach } from "vitest";
import { screen, waitFor} from "@testing-library/react"
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { render } from "@/test/utils/render";
import Payment from "./Payment";
import type { PaymentProvider } from "@/features/onboarding/types/payment.types";
const mockSetPaymentProvider = vi.fn();
const mockSetPaymentAccount = vi.fn();
let mockPaymentProvider: PaymentProvider | null = null;
let mockPaymentAccount = "";
vi.mock("@/features/onboarding/store/onboardingStore", () => ({
  useOnboardingStore: vi.fn((selector) =>
    selector({
      paymentProvider: mockPaymentProvider,
      setPaymentProvider: mockSetPaymentProvider,
      paymentAccount: mockPaymentAccount,
      setPaymentAccount: mockSetPaymentAccount,
    }),
  ),
}));
vi.mock("@/features/onboarding/types/payment.types", () => ({
  PAYMENT_PROVIDERS: [
    "telebirr",
    "mpesa",
    "cbe",
    "awash",
    "dashen",
    "abyssinia",
  ],
}));
function renderPayment(){
    return render(
        <HelmetProvider>
            <Payment />
        </HelmetProvider>
      );
}
describe("Payment", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPaymentProvider = null;
        mockPaymentAccount = "";
    });
    it("renders header, provider select with all options, and hides account input initially", () => {
        renderPayment();
        expect(screen.getByRole("heading", { name: "Add your payment details" })).toBeInTheDocument();
        const select = screen.getByLabelText("Payment provider") as HTMLSelectElement;
        expect(select.value).toBe("");
        const options = screen.getAllByRole("option");
        expect(options).toHaveLength(7);
        expect(options[0]).toBeDisabled();
        expect(options[0]).toHaveTextContent("Select a payment provider");
    });
    it("sets document title via Helmet", async () => {
        renderPayment();
        await waitFor(() => {
        expect(document.title).toBe("Payment details | Lokestays");
        })
    });
    it("updates payment provider and resets payment account when a valid provider is selected", async () => {
        const user = userEvent.setup();
        renderPayment();
        const select = screen.getByLabelText("Payment provider");
        await user.selectOptions(select, "telebirr");
        expect(mockSetPaymentProvider).toHaveBeenCalledTimes(1);
        expect(mockSetPaymentProvider).toHaveBeenCalledWith("telebirr");
        expect(mockSetPaymentAccount).toHaveBeenCalledTimes(1);
        expect(mockSetPaymentAccount).toHaveBeenCalledWith("");
    });
    it("hydrates tel input metadata when a mobile money provider is selected", () => {
        mockPaymentProvider = "telebirr";
        mockPaymentAccount = "0911223344";
        renderPayment();
        expect(screen.getByText("Pay using your Telebirr account.")).toBeInTheDocument();
        const input = screen.getByLabelText("Telebirr phone number");
        expect(input).toHaveAttribute("type", "tel");
        expect(input).toHaveAttribute("placeholder", "09XXXXXXXX");
        expect(input).toHaveAttribute("maxlength", "50");
        expect(input).toHaveAttribute("autocomplete", "off");
        expect(input).toBeRequired();
        expect(input).toHaveValue("0911223344");
    });
    it("hydrates text input metadata when a bank provider is selected", () => {
        mockPaymentProvider = "cbe";
        mockPaymentAccount = "1000123456789";
        renderPayment();
        expect(screen.getByText("Pay through CBE banking services.")).toBeInTheDocument();
        const input = screen.getByLabelText("CBE account number");
        expect(input).toHaveAttribute("type", "text");
        expect(input).toHaveValue("1000123456789");
        expect(input).toHaveAttribute("placeholder", "Enter your CBE account number");
    });
    it("calls setPaymentAccount on account input changes", async () => {
        const user = userEvent.setup();
        mockPaymentProvider="mpesa";
        renderPayment();
        const input = screen.getByLabelText("M-Pesa phone number");
        await user.type(input, "07");
        expect(mockSetPaymentAccount).toHaveBeenCalledTimes(2);
        expect(mockSetPaymentAccount).toHaveBeenNthCalledWith(1, "0");
        expect(mockSetPaymentAccount).toHaveBeenNthCalledWith(2, "7");
    });
})