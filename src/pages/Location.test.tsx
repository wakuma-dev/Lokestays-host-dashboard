import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PropertyLocation } from "../features/onboarding/types/location.types";
import { useOnboardingStore } from "../features/onboarding/store/onboardingStore";
import Location, { Location as NamedLocation } from "./Location";
interface StoreSlice {
  location: PropertyLocation | null;
  setLocation: (location: PropertyLocation | null) => void;
}
const mockSetLocation = vi.fn<(location: PropertyLocation | null) => void>();
let mockSavedLocation: PropertyLocation | null = null;
let capturedMapEvents: {
  zoomend?: () => void;
  moveend?: (event: { target: { getCenter: () => { lat: number; lng: number } } }) => void;
} = {};
const mockMapInstance = {
  getZoom: vi.fn(() => 16),
  getCenter: vi.fn(() => ({ lat: 9.03, lng: 38.74 })),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  flyTo: vi.fn(),
};
vi.mock("../features/onboarding/store/onboardingStore", () => ({
  useOnboardingStore: vi.fn(),
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  useMap: () => mockMapInstance,
  useMapEvents: (handlers: typeof capturedMapEvents) => {
    capturedMapEvents = { ...capturedMapEvents, ...handlers };
  },
}));
const mockedUseOnboardingStore = vi.mocked(useOnboardingStore);
function createFetchResponse(body: unknown, ok = true): Response {
  return {
    ok,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}
function renderLocation(savedLocation: PropertyLocation | null = null): void {
  mockSavedLocation = savedLocation;
  mockedUseOnboardingStore.mockImplementation((selector) =>
    selector({
      location: mockSavedLocation,
      setLocation: mockSetLocation,
    } as unknown as ReturnType<typeof useOnboardingStore.getState>),
  );
  render(
    <HelmetProvider>
      <Location />
    </HelmetProvider>,
  );
}
describe("Location component", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    capturedMapEvents = {};
    mockSetLocation.mockClear();
    mockMapInstance.getZoom.mockReturnValue(16);
    mockMapInstance.getCenter.mockReturnValue({ lat: 9.03, lng: 38.74 });
    mockMapInstance.zoomIn.mockClear();
    mockMapInstance.zoomOut.mockClear();
    mockMapInstance.flyTo.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        createFetchResponse({
          features: [
            {
              geometry: { coordinates: [38.74, 9.03] },
              properties: { city: "Addis Ababa", country: "Ethiopia" },
            },
          ],
        }),
      ),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });
  it("exports the same memoized component as both named and default exports", () => {
    expect(NamedLocation).toBe(Location);
  });
  it("renders landmark, Helmet metadata, map controls, and initial store sync", () => {
    renderLocation(null);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Is the pin in the right spot?",
      }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Location | Lokestays");
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe("Choose the location of your accommodation.");
    expect(screen.getByTestId("map-container")).toBeInTheDocument();
    expect(screen.getByTestId("tile-layer")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Zoom in" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Zoom out" }),
    ).toBeInTheDocument();
    expect(mockSetLocation).toHaveBeenCalledWith({
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    });
  });
  it("hydrates from savedLocation without overriding initial store state", () => {
    const saved: PropertyLocation = {
      latitude: 8.98,
      longitude: 38.79,
      address: "Bole, Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: "Bole",
    };
    renderLocation(saved);
    expect(screen.getByText("Bole, Addis Ababa, Ethiopia")).toBeInTheDocument();
    expect(mockSetLocation).not.toHaveBeenCalled();
  });
  it("invokes zoomIn and zoomOut and disables bounds at MIN_ZOOM and MAX_ZOOM", () => {
    renderLocation({
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    });
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    fireEvent.click(zoomIn);
    fireEvent.click(zoomOut);
    expect(mockMapInstance.zoomIn).toHaveBeenCalledTimes(1);
    expect(mockMapInstance.zoomOut).toHaveBeenCalledTimes(1);
    mockMapInstance.getZoom.mockReturnValue(19);
    act(() => {
      capturedMapEvents.zoomend?.();
    });
    expect(zoomIn).toBeDisabled();
    expect(zoomOut).toBeEnabled();
    mockMapInstance.getZoom.mockReturnValue(5);
    act(() => {
      capturedMapEvents.zoomend?.();
    });
    expect(zoomOut).toBeDisabled();
  });
  it("searches Photon suggestions, selects a result, and updates Zustand store", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValueOnce(
      createFetchResponse({
        features: [
          {
            geometry: { coordinates: [38.789, 8.995] },
            properties: {
              name: "Bole Medhanialem",
              district: "Bole",
              city: "Addis Ababa",
              country: "Ethiopia",
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderLocation({
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    });
    const input = screen.getByRole("textbox", {
      name: "Search property address",
    });
    fireEvent.change(input, { target: { value: "Bole" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    const suggestionText = "Bole Medhanialem, Bole, Addis Ababa, Ethiopia";
    const suggestionButton = screen.getByRole("button", {
      name: new RegExp(suggestionText),
    });
    fireEvent.click(suggestionButton);
    expect(mockSetLocation).toHaveBeenLastCalledWith({
      latitude: 8.995,
      longitude: 38.789,
      address: suggestionText,
      city: "Addis Ababa",
      neighborhood: "Bole",
    });
    expect(screen.getByText(suggestionText)).toBeInTheDocument();
    expect(mockMapInstance.flyTo).toHaveBeenCalledWith([8.995, 38.789], 16, {
      duration: 0.8,
    });
  });
  it("resolves reverse geocoding and surfaces alert on invalid response", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(createFetchResponse({ invalid: true }));
    vi.stubGlobal("fetch", fetchMock);
    renderLocation({
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(mockSetLocation).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to resolve this location. Try again.",
    );
  });
  it("updates coordinates on map moveend and ignores short search queries", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue(
      createFetchResponse({
        features: [
          {
            geometry: { coordinates: [38.76, 9.04] },
            properties: {
              city: "Addis Ababa",
              district: "Kirkos",
              country: "Ethiopia",
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderLocation({
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    });
    const input = screen.getByRole("textbox", {
      name: "Search property address",
    });
    fireEvent.change(input, { target: { value: "Bo" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => {
      capturedMapEvents.moveend?.({
        target: { getCenter: () => ({ lat: 9.04, lng: 38.76 }) },
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(mockSetLocation).toHaveBeenLastCalledWith({
      latitude: 9.04,
      longitude: 38.76,
      address: "Kirkos, Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: "Kirkos",
    });
  });
  it("renders successfully without a HelmetProvider boundary", () => {
    mockSavedLocation = {
      latitude: 9.03,
      longitude: 38.74,
      address: "Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      neighborhood: null,
    };
    mockedUseOnboardingStore.mockImplementation((selector) =>
      selector({
        location: mockSavedLocation,
        setLocation: mockSetLocation,
      } as unknown as ReturnType<typeof useOnboardingStore.getState>),
    );
    render(<Location />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});