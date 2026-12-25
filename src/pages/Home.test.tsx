import { cleanup, screen, within } from "@testing-library/react";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import Home from "./Home";
const propsContractSchema = z.object({
  hideCheckbox: z.boolean(),
  hidePagination: z.boolean(),
  hideSearch: z.boolean(),
  hideActions: z.boolean(),
  hideSorting: z.boolean(),
  pageSize: z.number().int().positive(),
});
type PropertiesTableProps = z.infer<typeof propsContractSchema>;
const EXPECTED_TABLE_PROPS: PropertiesTableProps = propsContractSchema.parse({
  hideCheckbox: true,
  hidePagination: true,
  hideSearch: true,
  hideActions: true,
  hideSorting: true,
  pageSize: 5,
});
const mockPropertiesTable = vi.fn((_props: PropertiesTableProps) => (
  <div data-testid="properties-table">Properties Table Stub</div>
));
vi.mock("@/features/properties", () => ({
  PropertiesTable: (props: PropertiesTableProps) => mockPropertiesTable(props),
}));
vi.mock("@/features/analytics", () => ({
  PropertyAreaChart: () => (
    <div data-testid="property-area-chart">Area Chart Stub</div>
  ),
  PropertyPieChart: () => (
    <div data-testid="property-pie-chart">Pie Chart Stub</div>
  ),
}));
interface RenderResult {
  container: HTMLElement;
}
function renderHome(): RenderResult {
  const { container } = render(
    <HelmetProvider>
      <Home />
    </HelmetProvider>,
  );
  return { container };
}
describe("Home page", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    mockPropertiesTable.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });
  it("renders main landmark, chart grid, and compact PropertiesTable contract", () => {
    const { container } = renderHome();
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass(
      "p-4",
      "min-w-0",
      "bg-[#ffffff]",
      "text-[#201b15]",
      "lg:px-6",
      "dark:bg-[#0A0A0A]",
      "dark:text-[#FFFFFF]",
    );
    const sections = container.querySelectorAll("section");
    expect(sections).toHaveLength(2);
    expect(sections[0]).toHaveClass("flex", "flex-col", "space-y-4", "md:space-y-6");
    expect(sections[1]).toHaveClass(
      "w-full",
      "grid",
      "grid-cols-1",
      "gap-4",
      "xl:grid-cols-3",
    );
    const areaChart = within(main).getByTestId("property-area-chart");
    const pieChart = within(main).getByTestId("property-pie-chart");
    expect(areaChart.parentElement).toHaveClass("xl:col-span-2");
    expect(pieChart.parentElement).toHaveClass("xl:col-span-1");
    expect(within(main).getByTestId("properties-table")).toBeInTheDocument();
    expect(mockPropertiesTable).toHaveBeenCalledTimes(1);
    const receivedProps = propsContractSchema.parse(
      mockPropertiesTable.mock.calls[0]?.[0],
    );
    expect(receivedProps).toEqual(EXPECTED_TABLE_PROPS);
  });
  it("registers Dashboard title and meta description via HelmetProvider", () => {
    renderHome();
    expect(document.title).toBe("Dashboard | Lokestays Host");
    const expectedDescription =
      "Manage your rental properties, track reservations, monitor your earnings, and grow your hosting business with the Lokestays Host Dashboard.";
    const metaDescription = document.querySelector('meta[name="description"]');
    expect(metaDescription).not.toBeNull();
    expect(metaDescription?.getAttribute("content")).toBe(expectedDescription);
  });
  it("renders successfully without a HelmetProvider boundary", () => {
    render(<Home />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});