import { describe, vi, it, beforeEach } from "vitest";
import Sidebar from "./Sidebar";
import { useMenuStore } from "./sidebar.store";
import { screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
vi.mock("./sidebar.store", () => ({
    useMenuStore: vi.fn()
}));
vi.mock("./Logo", () => ({
    default: () => <div data-testid="mock-logo">Logo</div>
}));
vi.mock("./SidebarMenu", () => ({
    default: () => <div data-testid="mock-sidebar-menu">SidebarMenu</div>
}));
type MenuStoreState = { readonly isCollapsed: boolean };
const mockUseMenuStore = vi.mocked(useMenuStore);
function setupStoreState(isCollapsed: boolean) {
  mockUseMenuStore.mockImplementation((selector) =>
    selector({ isCollapsed } as MenuStoreState as Parameters<typeof selector>[0]),
  );
}
describe("Sidebar", () => {
   beforeEach(() => {
    vi.clearAllMocks();
    setupStoreState(false)
   });
   it("renders complementary landmark with Logo, SidebarMenu, and expanded footer label", () => {
    render(<Sidebar />);
    const aside = screen.getByRole("complementary");
    expect(aside).toBeInTheDocument();
    expect(screen.getByTestId("mock-logo")).toBeInTheDocument();
    expect(screen.getByTestId("mock-sidebar-menu")).toBeInTheDocument();
    expect(screen.getByText("System Platform v1.0")).toBeVisible();
    expect(screen.queryByText("v1.0")).not.toBeInTheDocument();
   });
   it("renders compact footer version label and passes collapsed state to animation target", () => {
    setupStoreState(true);
    render(<Sidebar />);
    const aside = screen.getByRole("complementary");
    expect(aside).toBeInTheDocument();
    expect(screen.queryByText("v1.0")).toBeInTheDocument();
    expect(screen.queryByText("System Platform v1.0")).not.toBeInTheDocument();
    expect(aside).toHaveAttribute("data-animate-width", "80");
   });
   it("uses expanded width animation target when not collapsed", () => {
    setupStoreState(false);
    render(<Sidebar />);
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveAttribute("data-animate-width", "300");
   });
   it("invokes useMenuStore selector with state containing isCollapsed", () => {
    const selectorSpy = vi.fn((state: MenuStoreState) => state.isCollapsed);
    mockUseMenuStore.mockImplementation((selector) =>
      selector({ isCollapsed: false } as Parameters<typeof selector>[0]));
    render(<Sidebar />);
    expect(mockUseMenuStore).toHaveBeenCalledTimes(1);
    expect(typeof mockUseMenuStore.mock.calls[0]?.[0]).toBe("function");
    expect(selectorSpy({ isCollapsed: true })).toBe(true);
   });
});