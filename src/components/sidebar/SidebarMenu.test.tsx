import { describe, vi, it, beforeEach } from "vitest";
import  SidebarMenu from "./SidebarMenu";
import userEvent from "@testing-library/user-event";
import { screen, waitFor } from "@testing-library/react";
import { render } from "@/test/utils/render";
import { useRouterState } from "@tanstack/react-router";
import { useMenuStore } from "./sidebar.store";
import React from "react";
vi.mock("@tanstack/react-router", () => ({
    useRouterState: vi.fn(),
    Link: ({
        to,
        children,
        onClick,
        "aria-current": ariaCurrent,
        "aria-expanded": ariaExpanded,
        className
    }: {
        readonly to: string;
        readonly children: React.ReactNode;
        readonly onClick: () => void;
        readonly "aria-current"?: "page" | undefined;
        readonly "aria-expanded"?: "true" | undefined;
        readonly className?: string
}) => (
    <a href={to}
       onClick={(e) => {
        e.preventDefault();
        onClick?.()
       }}
       aria-current={ariaCurrent}
       aria-expanded={ariaExpanded}
       className={className}>
        {children}
       </a>
)
}));
vi.mock("./sidebar.store", () => ({
    useMenuStore: vi.fn()
}));
type MenuStoreState = { isCollapsed: boolean };
const mockUseMenuStore = vi.mocked(useMenuStore);
const mockUseRouterState = vi.mocked(useRouterState);
function setupTestState(options: {
    readonly pathname?: string;
    readonly isCollapsed?: boolean;
}){
    const { pathname = "/dashboard", isCollapsed = false } = options;
    mockUseRouterState.mockReturnValue({
        location: { pathname }
    } as ReturnType<typeof useRouterState>);
    mockUseMenuStore.mockImplementation((selector) => 
     selector({ isCollapsed } as MenuStoreState as Parameters<typeof selector>[0])
    );
}
describe("SidebarMenu", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        setupTestState({});
    });
    it("renders accessible navigation landmark with primary links", () => {
        render(<SidebarMenu />);
        const navigation = screen.getByRole("navigation", {
            name: /main navigation/i
        });
        expect(navigation).toBeInTheDocument();
        expect(screen.getByRole("link", {
            name: /dashboard/i
        })).toHaveAttribute("href", "/dashboard");
        expect(screen.getByRole("button", {
            name: /properties/i
        })).toBeInTheDocument();
    });
    it("marks active top-level link with aria-current='page'", () => {
        setupTestState({ pathname: "/analytics" });
        render(<SidebarMenu />);
        expect(screen.getByRole("link", {
            name: /analytics/i
        })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", {
            name: /dashboard/i
        })).not.toHaveAttribute("aria-current");
    });
    it("auto-expands parent accordion and highlights sub-link when child route is active", () => {
         setupTestState({ pathname: "/finance/transactions" });
         render(<SidebarMenu />);
         const financeButton = screen.getByRole("button", { name: /finance/i});
         expect(financeButton).toHaveAttribute("aria-expanded", "true");
         const transactionLink = screen.getByRole("link", {
              name: /transaction/i
         });
         expect(transactionLink).toHaveAttribute("aria-expanded", "true");
         expect(transactionLink).toHaveAttribute("href", "/finance/transactions");
    });
    it("toggles accordion expansion on click and manages AnimatePresence exit", async () => {
     const user = userEvent.setup();
     setupTestState({ pathname: "/dashboard"});
     render(<SidebarMenu />);
     const propertiesButton = screen.getByRole("button", {
        name: /properties/i
     });
     expect(propertiesButton).toHaveAttribute("aria-expanded", "false");
     expect(screen.queryByRole("link", {
        name: /add property/i
     })).not.toBeInTheDocument();
     await user.click(propertiesButton);
     expect(await screen.findByRole("link", { name: /add property/i})).toBeVisible();
     await user.click(propertiesButton);
     expect(propertiesButton).toHaveAttribute("aria-expanded", "false");
     await waitFor(() => {
    expect(
        screen.queryByRole("link", { name: /add property/i }),
      ).not.toBeInTheDocument();
     })
    });
    it("hides labels and locks accordion expansion when desktop sidebar is collapsed", async () => {
    const user = userEvent.setup();
    setupTestState({ pathname: "/dashboard", isCollapsed: true});
    render(<SidebarMenu variant="desktop" />);
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("properties")).not.toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
    await user.click(buttons[0]);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /all properties/i })).not.toBeInTheDocument();
  });
   it("ignores store isCollapsed state when variant is 'mobile'", () => {
    setupTestState({ pathname: "/dashboard", isCollapsed: true});
    render(<SidebarMenu variant="mobile" />);
    expect(screen.getByText("Dashboard")).toBeVisible();
    expect(screen.getByText("Properties")).toBeVisible();
   });
   it("invokes onItemClick when a leaf link or sub-link is clicked", async () => {
    const user = userEvent.setup();
    const handleItemClick = vi.fn();
    setupTestState({ pathname: "/reservations/pending" });
    render(<SidebarMenu onItemClick={handleItemClick} />);
    await user.click(screen.getByRole("link", { name: /messages/i }));
    expect(handleItemClick).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("link", { name: /confirmed/i }));
    expect(handleItemClick).toHaveBeenCalledTimes(2);
   });
});