import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth";
import { markNotificationAsRead, subscribeNotifications } from "../api/notification.api";
import type { Notification } from "../schema/notificationSchema";
const EMPTY_NOTIFICATIONS: readonly Notification[] = [];
export const notificationKeys = {
  all: ["notifications"] as const,
  user: (userId: string) => [...notificationKeys.all, userId] as const,
} as const;
export interface UseNotificationsResult {
  notifications: readonly Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: Error | null;
  markAsRead: (notificationId: string) => Promise<void>;
  markAsReadAsync: (notificationId: string) => Promise<void>;
  isMarkingAsRead: boolean;
  activeMarkingId: string | null;
  markAsReadError: Error | null;
}
interface MarkAsReadContext {
  previousNotifications: Notification[] | undefined;
  targetUserId: string;
}
export function useNotifications(): UseNotificationsResult {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.uid ?? "");
  const queryKey = useMemo(() => notificationKeys.user(userId), [userId]);
  const [subscriptionError, setSubscriptionError] = useState<Error | null>(null);
  const [activeMarkingId, setActiveMarkingId] = useState<string | null>(null);
  const userIdRef = useRef<string>(userId);
  userIdRef.current = userId;
  const { data: notifications } = useQuery<Notification[]>({
    queryKey,
    queryFn: () => Promise.reject(new Error("Notifications require a Firestore subscription.")),
    enabled: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (!userId) {
      setSubscriptionError(null);
      return;
    }
    const boundUserId = userId;
    const boundQueryKey = notificationKeys.user(boundUserId);
    let isActive = true;
    setSubscriptionError(null);
    const unsubscribe = subscribeNotifications(boundUserId, {
      onData: (data) => {
        if (!isActive || userIdRef.current !== boundUserId) {
          return;
        }
        queryClient.setQueryData<Notification[]>(boundQueryKey, data);
        setSubscriptionError(null);
      },
      onError: (error) => {
        if (!isActive || userIdRef.current !== boundUserId) {
          return;
        }
        setSubscriptionError(error);
      },
      onMalformedDocument: (docId, issues) => {
        if (!isActive) {
          return;
        }
        if (import.meta.env.DEV) {
          console.warn(`[notifications] Quarantined malformed doc "${docId}":`, issues);
        }
      },
    });
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [userId, queryClient]);
  const markAsReadMutation = useMutation<void, Error, string, MarkAsReadContext>({
    mutationFn: async (notificationId: string) => {
      const targetUserId = userIdRef.current;
      if (!targetUserId) {
        throw new Error("Authenticated user ID is required.");
      }
      await markNotificationAsRead(notificationId, targetUserId);
    },
    onMutate: async (notificationId: string) => {
      const targetUserId = userIdRef.current;
      const targetKey = notificationKeys.user(targetUserId);
      setActiveMarkingId(notificationId);
      await queryClient.cancelQueries({ queryKey: targetKey });
      const previousNotifications = queryClient.getQueryData<Notification[]>(targetKey);
      if (previousNotifications) {
        queryClient.setQueryData<Notification[]>(targetKey, (current) =>
          (current ?? []).map((item) =>
            item.id === notificationId ? { ...item, isRead: true } : item,
          ),
        );
      }
      return { previousNotifications, targetUserId };
    },
    onError: (_error, _notificationId, context) => {
      if (!context?.targetUserId) {
        return;
      }
      const targetKey = notificationKeys.user(context.targetUserId);
      if (context.previousNotifications !== undefined) {
        queryClient.setQueryData<Notification[]>(targetKey, context.previousNotifications);
      }
    },
    onSettled: (_data, _error, _notificationId, context) => {
      setActiveMarkingId(null);
      if (context?.targetUserId) {
        void queryClient.invalidateQueries({
          queryKey: notificationKeys.user(context.targetUserId),
          refetchType: "none",
        });
      }
    },
  });
  const markAsRead = useCallback(
    (notificationId: string): Promise<void> => markAsReadMutation.mutateAsync(notificationId),
    [markAsReadMutation],
  );
  const unreadCount = useMemo(() => {
    if (!notifications) {
      return 0;
    }
    let count = 0;
    for (const notification of notifications) {
      if (!notification.isRead) {
        count += 1;
      }
    }
    return count;
  }, [notifications]);
  return {
    notifications: notifications ?? EMPTY_NOTIFICATIONS,
    unreadCount,
    isLoading:
      Boolean(userId) && notifications === undefined && subscriptionError === null,
    error: subscriptionError,
    markAsRead,
    markAsReadAsync: markAsRead,
    isMarkingAsRead: markAsReadMutation.isPending,
    activeMarkingId,
    markAsReadError: markAsReadMutation.error ?? null,
  };
}