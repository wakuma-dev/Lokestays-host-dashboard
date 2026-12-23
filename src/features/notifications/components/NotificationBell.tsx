import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { useNotifications } from "../hooks/useNotification";
import { NotificationCard } from "./NotificationCard";
export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [mutationError, setMutationError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { notifications, unreadCount, isLoading, error, markAsRead, activeMarkingId } =
    useNotifications();
  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(intervalId);
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);
  const handleMarkAsRead = useCallback(
    (notificationId: string): void => {
      setMutationError(null);
      void markAsRead(notificationId).catch((err: unknown) => {
        setMutationError(err instanceof Error ? err.message : "Unable to mark notification as read.");
      });
    },
    [markAsRead],
  );
  const handleClose = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);
  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);
  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Notifications: ${unreadCount} unread`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => {
          setMutationError(null);
          setIsOpen((previous) => !previous);
        }}
        className="relative flex size-10 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white"
          >
            {badgeText}
          </span>
        )}
      </button>
      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Notifications"
          className="absolute right-0 top-12 z-50 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-background shadow-xl"
        >
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h2 className="font-semibold text-foreground">Notifications</h2>
              <p className="text-xs text-muted-foreground">{unreadCount} unread notifications</p>
            </div>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={handleClose}
              className="rounded-full p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          {mutationError && (
            <div
              role="alert"
              className="border-b bg-destructive/10 px-4 py-2 text-xs text-destructive"
            >
              {mutationError}
            </div>
          )}
          <div className="max-h-[420px] overflow-y-auto">
            {isLoading ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Loading notifications...
              </p>
            ) : error ? (
              <p className="p-6 text-center text-sm text-destructive">
                Unable to load notifications.
              </p>
            ) : notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                You&apos;re all caught up!
              </p>
            ) : (
              <ul className="divide-y">
                {notifications.map((notification) => (
                  <li key={`${notification.id}:${notification.propertyImage}`} role="none">
                    <NotificationCard
                      notification={notification}
                      isMarking={activeMarkingId === notification.id}
                      nowMs={nowMs}
                      onMarkAsRead={handleMarkAsRead}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}