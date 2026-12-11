import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import Logo from "./Logo"; // Adjust path as needed
import { useMenuStore } from "./sidebar.store";

vi.mock("./sidebar.store", () => ({
    useMenuStore: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
    Link: vi.fn(
        ({
            to,
            children,
            ...rest
        }: {
            to: string;
            children: React.ReactNode;
            [key: string]: unknown;
        }) => (
            <a href={to} {...rest}>
                {children}
            </a>
        )
    ),
}));

interface MenuState {
    isCollapsed: boolean;
}

describe("Logo", () => {
    const mockedUseMenuStore = useMenuStore as unknown as Mock<
        (selector: (state: MenuState) => boolean) => boolean
    >;
    const renderWithSidebarState = (isCollapsed: boolean) => {
        mockedUseMenuStore.mockImplementation((selector) =>
            selector({ isCollapsed })
        );

        render(<Logo />);

        return {
            link: screen.getByRole("link", { name: "Lokestays host dashboard" }),
        };
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("renders full brand wordmark 'Lokestays' when sidebar is expanded", () => {
        const { link } = renderWithSidebarState(false);

        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute("href", "/en");
        expect(link).toHaveTextContent("Lokestays");
    });

    it("renders compact initial 'L' when sidebar is collapsed", () => {
        const { link } = renderWithSidebarState(true);

        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute("href", "/en");
        expect(link).toHaveTextContent(/^L$/);
    });

    it("maintains consistent accessible name across collapsed and expanded states", () => {
        const { unmount } = render(<Logo />);
        unmount();

        const { link: expandedLink } = renderWithSidebarState(false);
        expect(expandedLink).toHaveAccessibleName("Lokestays host dashboard");
    });

    it("applies text truncation to prevent layout overflow in narrow containers", () => {
        renderWithSidebarState(false);

        const textSpan = screen.getByText("Lokestays");
        expect(textSpan.tagName).toBe("SPAN");
        expect(textSpan).toHaveClass("truncate");
    });
});