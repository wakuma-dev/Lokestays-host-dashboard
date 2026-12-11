import { describe, beforeEach, expect, it, vi, type Mock } from "vitest";
import { render, screen} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeToggle from "./ThemeToggle";
import { useTheme } from "@/hooks/useTheme";

vi.mock("@/hooks/useTheme", () => ({
    useTheme: vi.fn()
}));

type Theme = "light" | "dark";

interface UseThemeReturn {
    theme: Theme,
    setTheme: (theme: Theme) => void;
}
describe("ThemeToggle", () => {
    const mockSetTheme = vi.fn<(theme: Theme) => void>();
    const mockedUseTheme = useTheme as Mock<() => UseThemeReturn>;

    beforeEach(() => {
        vi.clearAllMocks();
    });

   const renderWithTheme = (initialTheme: Theme) => {
        mockedUseTheme.mockReturnValue({
            theme: initialTheme,
            setTheme: mockSetTheme,
        });

        const user = userEvent.setup();
        render(<ThemeToggle />);

        return {
            user,
            button: screen.getByRole("button", {
                name: new RegExp(`switch to ${initialTheme === "dark" ? "light" : "dark"} mode`, "i"),
            }),
        };
    };

    it("renders light mode state accurately and transitions to dark mode on click", async () => {
        const { user, button } = renderWithTheme("light");

        expect(button).toBeInTheDocument();
        expect(button).toHaveAccessibleName("Switch to dark mode");
        const svgIcon = button.querySelector("svg");
        expect(svgIcon).toHaveAttribute("aria-hidden", "true");
        await user.click(button);
        expect(mockSetTheme).toHaveBeenCalledTimes(1);
        expect(mockSetTheme).toHaveBeenCalledWith("dark");
    });

    it("renders dark mode state accurately and transitions to light mode on click", async () => {
        const { user, button } = renderWithTheme("dark");

        expect(button).toBeInTheDocument();
        expect(button).toHaveAccessibleName("Switch to light mode");

        const svgIcon = button.querySelector("svg");
        expect(svgIcon).toHaveAttribute("aria-hidden", "true");

        await user.click(button);

        expect(mockSetTheme).toHaveBeenCalledTimes(1);
        expect(mockSetTheme).toHaveBeenCalledWith("light");
    });

    it("supports keyboard activation (Enter/Space) for WCAG compliance", async () => {
        const { user, button } = renderWithTheme("light");

        button.focus();
        expect(button).toHaveFocus();

        await user.keyboard("{Enter}");
        expect(mockSetTheme).toHaveBeenCalledWith("dark");

        await user.keyboard(" ");
        expect(mockSetTheme).toHaveBeenCalledTimes(2);
    });

    it("handles indeterminate or uninitialized theme values defensively (e.g., 'system' or undefined)", async () => {
        // Simulates SSR hydration mismatch or system-preference fallback before resolution
        mockedUseTheme.mockReturnValue({
            theme: "system" as unknown as Theme,
            setTheme: mockSetTheme,
        });

        const user = userEvent.setup();
        render(<ThemeToggle />);

        // Because `theme === "dark"` evaluates to false, it defaults to light-mode presentation
        const button = screen.getByRole("button", { name: "Switch to dark mode" });
        await user.click(button);

        expect(mockSetTheme).toHaveBeenCalledWith("dark");
    });
});