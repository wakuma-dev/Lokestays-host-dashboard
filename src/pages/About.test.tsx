import { cleanup, screen } from "@testing-library/react";
import { render } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import About, { About as NamedAbout, type AboutProps } from "./About";
const aboutDefaultsSchema = z.object({
  stepNumber: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  imageAlt: z.string().min(1),
  mockImagePath: z.string().min(1),
});
const DEFAULTS = aboutDefaultsSchema.parse({
  stepNumber: 1,
  title: "Tell us about your place",
  description:
    "In this step, we’ll ask you which type of property you have and if guests will book the entire place or just a room. Then let us know the location and how many guests can stay.",
  imageAlt: "Illustration of a furnished multi-level home interior",
  mockImagePath: "mocked-about-image.png",
});
vi.mock("../assets/image.png", () => ({
  default: "mocked-about-image.png",
}));
interface RenderAboutResult {
  rerenderWithProps: (nextProps: AboutProps) => void;
  container: HTMLElement;
}
function renderAbout(props: AboutProps = {}): RenderAboutResult {
  const { container, rerender } = render(
    <HelmetProvider>
      <About {...props} />
    </HelmetProvider>,
  );
   return {
    container,
    rerenderWithProps: (nextProps: AboutProps) => {
      rerender(
        <HelmetProvider>
          <About {...nextProps} />
        </HelmetProvider>,
      );
    },
  };
}
describe("About component", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });
  it("exports the same memoized component as both named and default exports", () => {
    expect(NamedAbout).toBe(About);
  });
  it("renders default copy, landmark classes, and Helmet metadata", () => {
    renderAbout();
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass(
      "fixed",
      "inset-0",
      "overscroll-none",
      "overflow-hidden",
      "h-dvh",
      "w-full",
      "bg-[#FDFDFD]",
      "text-[#201b15]",
      "dark:bg-[#0A0A0A]",
      "dark:text-[#ffffff]",
    );
    expect(screen.getByText(`Step ${DEFAULTS.stepNumber}`)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: DEFAULTS.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(DEFAULTS.description)).toBeInTheDocument();
    const expectedMetaTitle = `Step ${DEFAULTS.stepNumber}: ${DEFAULTS.title}`;
    expect(document.title).toBe(expectedMetaTitle);
    const metaDescription = document.querySelector('meta[name="description"]');
    expect(metaDescription).not.toBeNull();
    expect(metaDescription?.getAttribute("content")).toBe(DEFAULTS.description);
  });
it("renders the hero illustration with eager loading and high fetch priority", () => {
    renderAbout();
    const img = screen.getByRole("img", { name: DEFAULTS.imageAlt });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", DEFAULTS.mockImagePath);
    expect(img).toHaveAttribute("width", "500");
    expect(img).toHaveAttribute("height", "500");
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("decoding", "async");
    expect(img).toHaveAttribute("fetchpriority", "high");
    expect(img).toHaveClass("aspect-square", "select-none", "object-contain");
  });
   it("renders custom props and synchronizes Helmet metadata on update", () => {
    const customProps: AboutProps = {
      stepNumber: 2,
      title: "Make your place stand out",
      description: "Upload photos, set a title, and write an accurate description.",
    };
    const { rerenderWithProps } = renderAbout(customProps);
    expect(screen.getByText("Step 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: customProps.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(customProps.description ?? "")).toBeInTheDocument();
    expect(document.title).toBe("Step 2: Make your place stand out");
    const updatedProps: AboutProps = {
      stepNumber: 3,
      title: "Finish up and publish",
      description: "Choose a starting price and verify your listing details.",
    };
    rerenderWithProps(updatedProps);
    expect(screen.getByText("Step 3")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: updatedProps.title }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Step 3: Finish up and publish");
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe(updatedProps.description);
  });
   it("renders successfully without a HelmetProvider boundary", () => {
    render(<About />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});