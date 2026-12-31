import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@/test/utils/render";
import { NotificationCard } from "../../components/NotificationCard";
import type { Notification } from "../../schema/notificationSchema";
type TimestampLike = {
  toMillis: () => number;
  toDate: () => Date;
};
function createTimestamp(ms: number): TimestampLike {
  return {
    toMillis: () => ms,
    toDate: () => new Date(ms),
  };
}
function createNotification(overrides?: Partial<Notification>): Notification {
  const createdAtMs = Date.parse("2026-12-31T12:00:00.000Z");
  return {
    id: "notif-1",
    event: "reservation_received",
    propertyName: "Bole Loft",
    propertyImage: "https://example.com/bole-loft.jpg",
    message: "New booking request from Abdi.",
    guestName: "Abdi",
    isRead: false,
    createdAt: createTimestamp(createdAtMs) as unknown as Notification["createdAt"],
    ...overrides,
  } as Notification;
}
describe("NotificationCard", () => {
  const baseNowMs = Date.parse("2026-12-31T12:00:00.000Z");
  let onMarkAsRead: ReturnType<typeof vi.fn<(notificationId: string) => void>>;
  beforeEach(() => {
    onMarkAsRead = vi.fn<(notificationId: string) => void>();
  });
  it("renders notification content, guest attribution, unread indicator, and relative time", () => {
    const notification = createNotification({ createdAt: createTimestamp(baseNowMs - 5 * 60_000) as unknown as Notification["createdAt"] });
    render(
      <NotificationCard
        notification={notification}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("aria-busy", "false");
    expect(screen.getByRole("heading", { level: 3, name: "Bole Loft" })).toBeInTheDocument();
    expect(screen.getByText("New booking request from Abdi.")).toBeInTheDocument();
    expect(screen.getByText("Guest: Abdi")).toBeInTheDocument();
    expect(screen.getByLabelText("Unread notification")).toBeInTheDocument();
    expect(screen.getByText("5m ago")).toHaveAttribute(
      "dateTime",
      new Date(baseNowMs - 5 * 60_000).toISOString(),
    );
    const img = screen.getByRole("img", { name: "Bole Loft" });
    expect(img).toHaveAttribute("src", "https://example.com/bole-loft.jpg");
    expect(img).toHaveAttribute("referrerPolicy", "no-referrer");
  });
  it("formats relative timestamps across Just now, hours, days, and locale date", () => {
    const { rerender } = render(
      <NotificationCard
        notification={createNotification({ createdAt: createTimestamp(baseNowMs + 30_000) as unknown as Notification["createdAt"] })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    expect(screen.getByText("Just now")).toBeInTheDocument();
    rerender(
      <NotificationCard
        notification={createNotification({ createdAt: createTimestamp(baseNowMs - 3 * 3_600_000) as unknown as Notification["createdAt"] })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    expect(screen.getByText("3h ago")).toBeInTheDocument();
    rerender(
      <NotificationCard
        notification={createNotification({ createdAt: createTimestamp(baseNowMs - 4 * 86_400_000) as unknown as Notification["createdAt"] })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    expect(screen.getByText("4d ago")).toBeInTheDocument();
    const oldMs = baseNowMs - 10 * 86_400_000;
    rerender(
      <NotificationCard
        notification={createNotification({ createdAt: createTimestamp(oldMs) as unknown as Notification["createdAt"] })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    expect(screen.getByText(new Date(oldMs).toLocaleDateString())).toBeInTheDocument();
  });
  it("hides guest attribution for non-reservation events", () => {
    render(
      <NotificationCard
        notification={createNotification({ event: "payout_sent" as Notification["event"] })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    expect(screen.queryByText(/Guest:/)).not.toBeInTheDocument();
  });
  it("calls onMarkAsRead once when unread and not marking", () => {
    render(
      <NotificationCard
        notification={createNotification({ id: "notif-42", isRead: false })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onMarkAsRead).toHaveBeenCalledTimes(1);
    expect(onMarkAsRead).toHaveBeenCalledWith("notif-42");
  });
  it("does not call onMarkAsRead when already read", () => {
    render(
      <NotificationCard
        notification={createNotification({ isRead: true })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Unread notification")).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(onMarkAsRead).not.toHaveBeenCalled();
  });
  it("shows Saving state, disables button, and suppresses onMarkAsRead while isMarking", () => {
    render(
      <NotificationCard
        notification={createNotification({ isRead: false })}
        onMarkAsRead={onMarkAsRead}
        isMarking
        nowMs={baseNowMs}
      />,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByLabelText("Unread notification")).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(onMarkAsRead).not.toHaveBeenCalled();
  });
  it("falls back to uppercase initial avatar when propertyImage fails to load", () => {
    render(
      <NotificationCard
        notification={createNotification({ propertyName: "addis suite" })}
        onMarkAsRead={onMarkAsRead}
        nowMs={baseNowMs}
      />,
    );
    fireEvent.error(screen.getByRole("img", { name: "addis suite" }));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("A")).toHaveAttribute("aria-hidden", "true");
  });
});