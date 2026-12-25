import { cleanup, screen, within } from "@testing-library/react";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import AllProperties from "./AllProperties";
const contractSchema = z.object({
  tableTestId: z.string().min(1),
  header: z.string().min(1),
  paragraph: z.string().min(1),
});
const CONTRACT = contractSchema.parse({
  tableTestId: "properties-table",
  header: "Your properties",
  paragraph:
    "Manage your listings, update property details, and keep track of your accommodation on Lokestays.",
});
vi.mock("@/features/properties", () => ({
  PropertiesTable: () => (
    <div data-testid={CONTRACT.tableTestId}>Properties Table Stub</div>
  ),
}));
interface RenderResult {
  container: HTMLElement;
}
function renderAllProperties(): RenderResult {
  const { container } = render(
    <HelmetProvider>
      <AllProperties />
    </HelmetProvider>,
  );
  return { container };
}
describe("AllProperties page", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });
  it("renders main landmark, heading, description, divider, and PropertiesTable", () => {
    const { container } = renderAllProperties();
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass(
      "p-4",
      "md:px-6",
      "h-auto",
      "min-w-0",
      "bg-[#ffffff]",
      "text-[#201b15]",
      "dark:bg-[#0A0A0A]",
      "dark:text-[#FFFFFF]",
    );
    expect(
      within(main).getByRole("heading", { level: 1, name: CONTRACT.header }),
    ).toBeInTheDocument();
    expect(within(main).getByText(CONTRACT.paragraph)).toBeInTheDocument();
    const divider = container.querySelector(".border-b");
    expect(divider).not.toBeNull();
    expect(divider).toHaveClass(
      "w-full",
      "border-b",
      "my-3",
      "border-b-[#E5E7EB]",
      "dark:border-b-[#27272a]",
    );
    const section = container.querySelector("section");
    expect(section).not.toBeNull();
    if (!section) {
      throw new Error("Expected <section> container to be mounted.");
    }
    expect(section).toHaveClass("flex", "flex-col", "gap-3");
    expect(within(section).getByTestId(CONTRACT.tableTestId)).toBeInTheDocument();
  });
  it("registers empty title and meta description tags via HelmetProvider", () => {
    renderAllProperties();
    expect(document.title).toBe("");
    const metaDescription = document.querySelector('meta[name="description"]');
    expect(metaDescription).not.toBeNull();
    expect(metaDescription?.getAttribute("content")).toBe("");
  });
  it("renders successfully without a HelmetProvider boundary", () => {
    render(<AllProperties />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});