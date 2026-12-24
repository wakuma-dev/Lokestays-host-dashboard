import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { useNotifications } from "../hooks/useNotification";
import { NotificationCard } from "./NotificationCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
const TRIGGER_SURFACE_CLASS =
  "relative rounded-full bg-transparent hover:bg-transparent active:bg-transparent focus:bg-transparent focus-visible:bg-transparent data-[state=open]:bg-transparent dark:bg-transparent dark:hover:bg-transparent dark:active:bg-transparent dark:focus:bg-transparent dark:focus-visible:bg-transparent border-none shadow-none ring-0 focus:ring-0 focus-visible:ring-0 focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent] cursor-pointer text-[#222222] dark:text-[#f9fafb]";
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
  const totalCount = notifications.length;
  const badgeText = unreadCount > 9 ? "9+" : String(unreadCount);
  return (
    <div ref={containerRef} className="relative inline-flex flex-col items-end">
      <Button
        ref={triggerRef}
        variant="outline"
        size="icon"
        type="button"
        aria-label={`Notifications: ${unreadCount} unread, ${totalCount} total`}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={() => {
          setMutationError(null);
          setIsOpen((previous) => !previous);
        }}
        className={TRIGGER_SURFACE_CLASS}
      >
        <Bell className="size-5 stroke-[2.2]" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[#ffffff] tabular-nums dark:ring-[#000000]"
          >
            {badgeText}
          </span>
        )}
      </Button>
      {isOpen && (
        <Card
          id={menuId}
          role="menu"
          aria-label="Notifications"
          className="absolute right-0 top-13 z-50 w-[380px] max-w-[calc(100vw-2rem)] gap-0 overflow-hidden rounded-xl border border-border bg-[#ffffff] py-0 shadow-2xl dark:bg-[#171717]"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <CardHeader className="gap-0.5 p-0">
              <CardTitle className="text-base font-semibold">
                Notifications
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground tabular-nums">
                {totalCount} total · {unreadCount} unread
              </CardDescription>
            </CardHeader>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={handleClose}
              className="rounded-full p-2 text-[#222222] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-[#f9fafb]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          {mutationError && (
            <div
              role="alert"
              className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
            >
              {mutationError}
            </div>
          )}
          <CardContent className="max-h-[420px] overflow-y-auto p-0">
            {isLoading ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Loading notifications...
              </p>
            ) : error ? (
              <p className="p-6 text-center text-sm text-destructive">
                Unable to load notifications.
              </p>
            ) : totalCount === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                You&apos;re all caught up!
              </p>
            ) : (
              <ul className="divide-y divide-border">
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}