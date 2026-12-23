import { memo, useCallback, useMemo, useState } from "react";
import type { Notification } from "../schema/notificationSchema";
export interface NotificationCardProps {
  notification: Notification;
  onMarkAsRead: (notificationId: string) => void;
  isMarking?: boolean;
  nowMs?: number;
}
function formatRelativeTime(timestamp: Notification["createdAt"], nowMs: number): string {
  const elapsed = Math.max(0, nowMs - timestamp.toMillis());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return timestamp.toDate().toLocaleDateString();
}
function hasGuestAttribution(notification: Notification): boolean {
  return (
    notification.event === "reservation_received" ||
    notification.event === "reservation_confirmed" ||
    notification.event === "reservation_cancelled" ||
    notification.event === "reservation_completed"
  );
}
export const NotificationCard = memo(function NotificationCard({
  notification,
  onMarkAsRead,
  isMarking = false,
  nowMs,
}: NotificationCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const effectiveNowMs = nowMs ?? Date.now();
  const formattedTime = useMemo(
    () => formatRelativeTime(notification.createdAt, effectiveNowMs),
    [notification.createdAt, effectiveNowMs],
  );
  const handleSelect = useCallback(() => {
    if (notification.isRead || isMarking) return;
    onMarkAsRead(notification.id);
  }, [isMarking, notification.id, notification.isRead, onMarkAsRead]);
  const handleImageError = useCallback(() => {
    setImageFailed(true);
  }, []);
  const showGuest = hasGuestAttribution(notification);
  const isoDate = useMemo(
    () => notification.createdAt.toDate().toISOString(),
    [notification.createdAt],
  );
  return (
    <button
      type="button"
      disabled={isMarking}
      aria-busy={isMarking}
      aria-pressed={notification.isRead}
      onClick={handleSelect}
      className={`flex w-full items-start gap-3 border-b p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:opacity-70 ${!notification.isRead ? "bg-muted/30" : ""}`}
    >
      {imageFailed ? (
        <div
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
        >
          {notification.propertyName.slice(0, 1).toUpperCase()}
        </div>
      ) : (
        <img
          src={notification.propertyImage}
          alt={notification.propertyName}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="size-12 shrink-0 rounded-full object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {notification.propertyName}
          </h3>
          {isMarking ? (
            <span className="shrink-0 text-[11px] text-muted-foreground">Saving...</span>
          ) : !notification.isRead ? (
            <span
              aria-label="Unread notification"
              className="size-2 shrink-0 rounded-full bg-primary"
            />
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
        {showGuest && (
          <p className="mt-1 text-xs text-muted-foreground">Guest: {notification.guestName}</p>
        )}
        <time dateTime={isoDate} className="mt-2 block text-xs text-muted-foreground">
          {formattedTime}
        </time>
      </div>
    </button>
  );
});