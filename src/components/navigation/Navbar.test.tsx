import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import Navbar from "./Navbar";
import { useAuthStore } from "@/features/auth";
import { useProfileQuery } from "@/features/profile";

vi.mock("@/features/auth", () => ({
    useAuthStore: vi.fn(),
}));

vi.mock("@/features/profile", () => ({
    useProfileQuery: vi.fn(),
    ProfileAvatar: vi.fn(({ fullName, userId }: { fullName: string; userId?: string }) => (
        <div
            data-testid="profile-avatar"
            data-fullname={fullName}
            data-userid={userId ?? ""}
        />
    )),
}));

vi.mock("./MobileMenu", () => ({
    MobileMenu: vi.fn(
        ({
            isOpen,
            onOpenChange,
        }: {
            isOpen: boolean;
            onOpenChange: (open: boolean) => void;
        }) => (
            <button
                type="button"
                data-testid="mobile-menu"
                aria-expanded={isOpen}
                onClick={() => onOpenChange(!isOpen)}
            >
                Menu
            </button>
        )
    ),
}));

vi.mock("./ThemeToggle", () => ({
    default: vi.fn(() => <button type="button" data-testid="theme-toggle">Theme</button>),
}));

interface AuthUser {
    uid: string;
    displayName: string | null;
}

interface AuthState {
    user: AuthUser | null;
}

interface ProfileData {
    uid: string;
    fullName?: string | null;
    email: string;
}

describe("Navbar", () => {
    const mockedUseAuthStore = useAuthStore as unknown as Mock<
        (selector: (state: AuthState) => unknown) => unknown
    >;
    const mockedUseProfileQuery = useProfileQuery as unknown as Mock<
        (uid: string) => { data?: ProfileData }
    >;

    const setupNavbar = ({
        user = null,
        profile = undefined,
    }: {
        user?: AuthUser | null;
        profile?: ProfileData;
    } = {}) => {
        mockedUseAuthStore.mockImplementation((selector) => selector({ user }));
        mockedUseProfileQuery.mockReturnValue({ data: profile });

        const userSim = userEvent.setup();
        render(<Navbar />);

        return { userSim };
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("renders landmark header with all child controls", () => {
        setupNavbar();

        expect(screen.getByRole("banner")).toBeInTheDocument();
        expect(screen.getByTestId("mobile-menu")).toBeInTheDocument();
        expect(screen.getByTestId("theme-toggle")).toBeInTheDocument();
        expect(screen.getByTestId("profile-avatar")).toBeInTheDocument();
    });

    it("prioritizes profile.fullName over user.displayName when both exist", () => {
        setupNavbar({
            user: { uid: "user-123", displayName: "Fallback Auth Name" },
            profile: {
                uid: "user-123",
                fullName: "Wakuma Hailu",
                email: "wakuma@example.com",
            },
        });

        expect(mockedUseProfileQuery).toHaveBeenCalledWith("user-123");

        const avatar = screen.getByTestId("profile-avatar");
        expect(avatar).toHaveAttribute("data-fullname", "Wakuma Hailu");
        expect(avatar).toHaveAttribute("data-userid", "user-123");
    });

    it("falls back to user.displayName when profile.fullName is undefined", () => {
        setupNavbar({
            user: { uid: "user-123", displayName: "Fallback Auth Name" },
            profile: undefined,
        });

        const avatar = screen.getByTestId("profile-avatar");
        expect(avatar).toHaveAttribute("data-fullname", "Fallback Auth Name");
        expect(avatar).toHaveAttribute("data-userid", "user-123");
    });

    it("falls back to empty string and passes empty uid when user is signed out", () => {
        setupNavbar({
            user: null,
            profile: undefined,
        });

        expect(mockedUseProfileQuery).toHaveBeenCalledWith("");

        const avatar = screen.getByTestId("profile-avatar");
        expect(avatar).toHaveAttribute("data-fullname", "");
        expect(avatar).toHaveAttribute("data-userid", "");
    });

    it("manages isMenuOpen state and propagates state changes via MobileMenu", async () => {
        const { userSim } = setupNavbar();
        const menuTrigger = screen.getByTestId("mobile-menu");

        expect(menuTrigger).toHaveAttribute("aria-expanded", "false");

        await userSim.click(menuTrigger);
        expect(menuTrigger).toHaveAttribute("aria-expanded", "true");

        await userSim.click(menuTrigger);
        expect(menuTrigger).toHaveAttribute("aria-expanded", "false");
    });
});