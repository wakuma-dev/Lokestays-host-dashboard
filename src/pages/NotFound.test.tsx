import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
import NotFound from "./NotFound";
vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="helmet-mock">{children}</div>
  ),
}));
describe("NotFound", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it("renders accessible 404 landmark, heading hierarchy, and error code", () => {
    render(<NotFound />);
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("aria-labelledby", "not-found-title");
    const heading = screen.getByRole("heading", { level: 1, name: "OOPS!" });
    expect(heading).toHaveAttribute("id", "not-found-title");
    expect(screen.getByRole("heading", {
        level: 2,
        name: "We can't seem to find the page you're looking for.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Error code: 404")).toBeInTheDocument();
  });
  it("declares expected Helmet title, description, and robots metadata", () => {
    render(<NotFound />);
    const helmet = screen.getByTestId("helmet-mock");
    expect(helmet).toBeInTheDocument();
    const title = document.head.querySelector("title");
    expect(title).toHaveTextContent("404 Page Not Found - Lokestays Host");
    const description = document.head.querySelector('meta[name="description"]');
    expect(description).toHaveAttribute(
      "content",
      "Sorry, the page you're looking for couldn't be found. Return to the Lokestays Host Dashboard to manage your properties and rental listings.",
    );
    const robots = document.head.querySelector('meta[name="robots"]');
    expect(robots).toHaveAttribute("content", "noindex, follow");
  });
});