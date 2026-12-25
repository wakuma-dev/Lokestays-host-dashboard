import type { ReactNode } from "react";
import { beforeEach, describe, vi, it, expect } from "vitest";
import { MyCheckbox } from "../../components/FormCheckbox";
import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
vi.mock("@tanstack/react-router", () => ({
    Link: ({
         children,
         to,
         className,
         onClick
    }: {
       to: string;
       className?: string;
       children: ReactNode;
       onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    }) => (
        <a href={to}
           className={className}
           onClick={onClick}>
            {children}
        </a>
    )
}));
interface CreateFieldOptions {
    name?: string;
    value?: boolean;
    isTouched?: boolean;
    errors?: readonly unknown[];
}
function createField(options: CreateFieldOptions = {}){
    const handleChange = vi.fn();
    const handleBlur = vi.fn();
    return {
        field: {
            name: options.name ?? "agreeTerms",
            state: {
              value: options.value ?? false,
              meta: {
              isTouched: options.isTouched ?? false,
              errors: options.errors ?? [],
               },
              },
              handleChange,
              handleBlur
            },
            handleChange,
            handleBlur
    };
}
describe("MyCheckbox", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it("renders the checkbox, legal links, and unchecked default state", () => {
       const { field } = createField();
       render(<MyCheckbox field={field} />);
       const checkbox = screen.getByRole("checkbox", {
        name: /i agree to the terms of service and privacy policy/i,
       });
       expect(checkbox).toBeInTheDocument();
       expect(checkbox).not.toBeChecked();
       expect(checkbox).toHaveAttribute("aria-invalid", "false");
       expect(checkbox).not.toHaveAttribute("aria-describedby");
       expect(screen.getByRole("link", { name: /terms of service/i })).toHaveAttribute("href", "/terms-of-services");
       expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy-policy");
    });
    it("calls handleChange and handleBlur on user interaction", async () => {
       const user = userEvent.setup();
       const { field, handleChange, handleBlur } = createField({ value: false });
       render(<MyCheckbox field={field} />);
       const checkbox = screen.getByRole("checkbox");
       await user.click(checkbox);
       expect(handleChange).toHaveBeenCalledWith(true);
       await user.tab();
       expect(handleBlur).toHaveBeenCalledTimes(1);
    });
    it("does not display errors when untouched even if errors exist", () => {
      const { field } = createField({isTouched: false, errors: ["You must accept the terms"]});
      render(<MyCheckbox field={field} />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).toHaveAttribute("aria-invalid", "false");
      expect(screen.queryByText("You must accept the terms")).not.toBeInTheDocument();
  });
it("displays deduplicated string and object error messages when touched", () => {
      const { field } = createField({
      name: "agreeTerms",
      isTouched: true,
      errors: [
        "Accept terms",
        "Accept terms",
        { message: "Required" },
        { message: "Required" },
        { code: "no-message" },
        null,
        "",
        ],
       });
      render(<MyCheckbox field={field} />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).toHaveAttribute("aria-invalid", "true");
      expect(checkbox).toHaveAttribute("aria-describedby", "agreeTerms-errors");
      const errorEl = screen.getByText("Accept terms, Required");
      expect(errorEl).toHaveAttribute("id", "agreeTerms-errors");
  });
    it("stops event propagation when clicking legal links without toggling the checkbox", async () => {
     const user = userEvent.setup();
     const parentClick = vi.fn();
     const { field, handleChange } = createField({ value: false });
     render(
      <div onClick={parentClick}>
        <MyCheckbox field={field} />
      </div>
     );
     await user.click(screen.getByRole("link", { name: /terms of service/i }));
     await user.click(screen.getByRole("link", { name: /privacy policy/i }));
     expect(parentClick).not.toHaveBeenCalled();
     expect(handleChange).not.toHaveBeenCalled();
  });
})