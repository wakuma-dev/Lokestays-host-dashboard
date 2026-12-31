import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@/test/utils/render";
import NotificationBell from "../../components/NotificationBell";
import { useNotifications } from "../../hooks/useNotification";
import type { Notification } from "../../schema/notificationSchema";
vi.stubEnv("VITE_APP_ENV", "development");
vi.stubEnv("VITE_SHOW_ERROR_DETAILS", "false");
vi.mock("@/lib/firebase/env", () => ({
  env: {
    appEnv: "development",
    showErrorDetails: false,
  },
}));
vi.mock("@/lib/firebase/auth", () => ({
  auth: { currentUser: null },
}));
vi.mock("../../hooks/useNotification", () => ({
  useNotifications: vi.fn(),
}));
vi.mock("../../components/NotificationCard", () => ({
  NotificationCard: ({
    notification,
    onMarkAsRead,
    isMarking,
  }: {
    notification: Notification;
    onMarkAsRead: (id: string) => void;
    isMarking: boolean;
  }) => (
    <button
      type="button"
      data-testid={`notification-${notification.id}`}
      disabled={isMarking}
      onClick={() => onMarkAsRead(notification.id)}>
      {notification.propertyName}
    </button>
  ),
}));
type NotificationsHookReturn = ReturnType<typeof useNotifications>;
type MarkAsReadSpy = ReturnType<typeof vi.fn<(notificationId: string) => Promise<void>>>;
function createNotification(overrides?: Partial<Notification>): Notification {
  return {
    id: "notif-1",
    event: "reservation_received",
    propertyName: "Bole Loft",
    propertyImage: "https://example.com/bole.jpg",
    message: "New booking request",
    guestName: "Abdi",
    isRead: false,
    createdAt: {
      toMillis: () => Date.parse("2026-12-31T12:00:00.000Z"),
      toDate: () => new Date("2026-12-31T12:00:00.000Z"),
    },
    ...overrides,
  } as Notification;
}
function mockNotificationsHook(
  overrides?: Partial<NotificationsHookReturn>,
): { markAsRead: MarkAsReadSpy } {
  const markAsRead: MarkAsReadSpy =
    (overrides?.markAsRead as MarkAsReadSpy | undefined) ??
    vi.fn<(notificationId: string) => Promise<void>>().mockResolvedValue(undefined);
  const markAsReadAsync: MarkAsReadSpy =
    (overrides?.markAsReadAsync as MarkAsReadSpy | undefined) ?? markAsRead;
  vi.mocked(useNotifications).mockReturnValue({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    error: null,
    markAsRead,
    markAsReadAsync,
    isMarkingAsRead: false,
    activeMarkingId: null,
    markAsReadError: null,
    ...overrides,
  } as NotificationsHookReturn);
  return { markAsRead };
}
describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });
  it("renders closed bell without badge when unreadCount is 0", () => {
    mockNotificationsHook({ unreadCount: 0, notifications: [] });
    render(<NotificationBell />);
    const trigger = screen.getByRole("button", {
      name: "Notifications: 0 unread, 0 total",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
  it("caps unread badge at 9+ and toggles menu open/close", () => {
    const notifications = Array.from({ length: 12 }, (_, index) =>
      createNotification({ id: `n-${index + 1}`, propertyName: `Property ${index + 1}` }),
    );
    mockNotificationsHook({ unreadCount: 12, notifications });
    render(<NotificationBell />);
    const trigger = screen.getByRole("button", {
      name: "Notifications: 12 unread, 12 total",
    });
    expect(screen.getByText("9+")).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByText("12 total · 12 unread")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close notifications" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
  it("renders loading and error menu states", () => {
    mockNotificationsHook({ isLoading: true });
    const { rerender } = render(<NotificationBell />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Loading notifications...")).toBeInTheDocument();
    mockNotificationsHook({ isLoading: false, error: new Error("fetch failed") });
    rerender(<NotificationBell />);
    expect(screen.getByText("Unable to load notifications.")).toBeInTheDocument();
  });
  it("closes menu on outside mousedown and on Escape while restoring focus", () => {
    mockNotificationsHook({ notifications: [createNotification()] });
    render(
      <div>
        <button type="button">Outside</button>
        <NotificationBell />
      </div>,
    );
    const trigger = screen.getByRole("button", {
      name: "Notifications: 0 unread, 1 total",
    });
    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
  it("calls markAsRead and shows mutationError alert on rejection, then clears on reopen", async () => {
    const markAsRead: MarkAsReadSpy = vi
      .fn<(notificationId: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("Permission denied"))
      .mockResolvedValueOnce(undefined);
    mockNotificationsHook({
      notifications: [createNotification({ id: "n-1" })],
      unreadCount: 1,
      markAsRead,
    });
    render(<NotificationBell />);
    const trigger = screen.getByRole("button", {
      name: "Notifications: 1 unread, 1 total",
    });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId("notification-n-1"));
    expect(markAsRead).toHaveBeenCalledWith("n-1");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Permission denied");
    fireEvent.click(screen.getByRole("button", { name: "Close notifications" }));
    fireEvent.click(trigger);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("notification-n-1"));
    await waitFor(() => expect(markAsRead).toHaveBeenCalledTimes(2));
  });
  it("passes activeMarkingId to matching NotificationCard and clears interval on close", () => {
    vi.useFakeTimers();
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");
    mockNotificationsHook({
      notifications: [
        createNotification({ id: "n-1", propertyName: "Bole Loft" }),
        createNotification({ id: "n-2", propertyName: "Kazanchis Studio" }),
      ],
      unreadCount: 2,
      activeMarkingId: "n-1",
    });
    render(<NotificationBell />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("notification-n-1")).toBeDisabled();
    expect(screen.getByTestId("notification-n-2")).not.toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Close notifications" }));
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    clearIntervalSpy.mockRestore();
  });
});