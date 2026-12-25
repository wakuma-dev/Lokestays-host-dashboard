import { beforeEach, afterEach, vi, it, expect, describe } from "vitest";
import { z } from "zod";
import { screen, cleanup, within } from "@testing-library/react";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import Analytics from "./Analytics";
const chartContractSchema = z.object({
  areaTestId: z.string().min(1),
  pieTestId: z.string().min(1),
});
const CHART_CONTRACT = chartContractSchema.parse({
  areaTestId: "property-area-chart",
  pieTestId: "property-pie-chart",
});
vi.mock("@/features/analytics", () => ({
    PropertyAreaChart: () => (
        <div data-testid={CHART_CONTRACT.areaTestId}>Area Chart Stub</div>
    ),
    PropertyPieChart: () => (
        <div data-testid={CHART_CONTRACT.pieTestId}>Pie Chart Stub</div>
    )
}));
function renderAnalytics() {
    const { container } = render(
        <HelmetProvider>
            <Analytics />
        </HelmetProvider>
    )
    return { container }
}
describe("Analytics", () => {
    beforeEach(() => {
        document.head.innerHTML = ""
    });
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });
    it("renders main landmark, responsive grid layout, and both chart modules", () => {
    const { container } = renderAnalytics();
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass(
      "p-4",
      "min-w-0",
      "bg-[#ffffff]",
      "text-[#201b15]",
      "lg:px-6",
      "dark:bg-[#0A0A0A]",
      "dark:text-[#FFFFFF]"
    );
    const gridSelection = container.querySelector("section");
    expect(gridSelection).not.toBeNull();
    if(!gridSelection){
        throw new Error("Expected <section> grid container to be mounted.")
    }
    expect(gridSelection).toHaveClass("w-full", "grid", "grid-cols-1", "gap-4", "xl:grid-cols-3");
    const areaChart = within(main).getByTestId(CHART_CONTRACT.areaTestId);
    const pieChart = within(main).getByTestId(CHART_CONTRACT.pieTestId);
    expect(areaChart.parentElement).toHaveClass("xl:col-span-2");
    expect(pieChart.parentElement).toHaveClass("xl:col-span-1");
   });
    it("registers Lokestays title and meta description via HelmetProvider", () => {
    renderAnalytics();
    expect(document.title).toBe("Analytics | Lokestays");
    const metaDescription = document.querySelector('meta[name="description"]');
    expect(metaDescription).not.toBeNull();
    expect(metaDescription?.getAttribute("content")).toBe(
      "Monitor your property growth and analytics on Lokestays.",
    );
    });
    it("renders successfully without a HelmetProvider boundary", () => {
        render(<Analytics />);
        expect(screen.getByRole("main")).toBeInTheDocument();
    })
})
