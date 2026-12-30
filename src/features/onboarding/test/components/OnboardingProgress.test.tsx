import { describe, vi, it, expect, beforeEach } from "vitest";
import { render, screen } from "@/test/utils/render";
import OnboardingProgress from "../../components/OnboardingProgress";
const mockSteps = [
  { path: "/onboarding/structure", title: "Structure" },
  { path: "/onboarding/location", title: "Location" },
  { path: "/onboarding/pricing", title: "Pricing" },
  { path: "/onboarding/photos", title: "Photos" },
];
let currentPathname = mockSteps[0].path;
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useRouterState: ({
      select,
    }: {
      select: (state: { location: { pathname: string } }) => string;
    }) => select({ location: { pathname: currentPathname } }),
  };
});
vi.mock("@/features/onboarding", () => ({
  get onboardingSteps() {
    return mockSteps;
  },
}));
describe("OnboardingProgress", () => {
  beforeEach(() => {
    currentPathname = mockSteps[0].path;
  });
  it("renders first step title, counter, and 25% progress bar width", () => {
    currentPathname = mockSteps[0].path;
    const { container } = render(<OnboardingProgress />);
    expect(screen.getByText("Structure")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    const progressBar = container.querySelector(".bg-primary");
    expect(progressBar).toHaveStyle({ width: "25%" });
  });
  it("renders intermediate step title, counter, and 50% progress bar width", () => {
    currentPathname = mockSteps[1].path;
    const { container } = render(<OnboardingProgress />);
    expect(screen.getByText("Location")).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    const progressBar = container.querySelector(".bg-primary");
    expect(progressBar).toHaveStyle({ width: "50%" });
  });
  it("renders final step title, counter, and 100% progress bar width", () => {
    currentPathname = mockSteps[3].path;
    const { container } = render(<OnboardingProgress />);
    expect(screen.getByText("Photos")).toBeInTheDocument();
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    const progressBar = container.querySelector(".bg-primary");
    expect(progressBar).toHaveStyle({ width: "100%" });
  });
  it("falls back to the first step when pathname is unrecognized", () => {
    currentPathname = "/onboarding/unknown";
    const { container } = render(<OnboardingProgress />);
    expect(screen.getByText("Structure")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    const progressBar = container.querySelector(".bg-primary");
    expect(progressBar).toHaveStyle({ width: "25%" });
  });
});