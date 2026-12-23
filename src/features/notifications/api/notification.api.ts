import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type FirestoreError,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import {
  notificationFirestoreConverter,
  notificationSchema,
  type Notification,
} from "../schema/notificationSchema";
const NOTIFICATIONS_COLLECTION = "notifications" as const;
const NOTIFICATION_LIMIT = 50;
export interface NotificationSubscriptionCallbacks {
  onData: (notifications: Notification[]) => void;
  onError: (error: Error) => void;
  onMalformedDocument?: (docId: string, issues: readonly string[]) => void;
}
export interface NotificationParseFailure {
  id: string;
  reasons: string[];
}
function assertNonEmptyId(value: string, fieldName: string): string {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error(`${fieldName} is required.`);
  }
  return normalized;
}
function parseSnapshotNotifications(
  docs: readonly {
    id: string;
    data: (options?: { serverTimestamps?: "estimate" | "previous" | "none" }) => Record<string, unknown>;
  }[],
): {
  items: Notification[];
  failures: NotificationParseFailure[];
} {
  const items: Notification[] = [];
  const failures: NotificationParseFailure[] = [];
  for (const snapshotDoc of docs) {
    const rawData = snapshotDoc.data({ serverTimestamps: "estimate" });
    const parsed = notificationSchema.safeParse({
      ...rawData,
      id: snapshotDoc.id,
    });
    if (parsed.success) {
      items.push(parsed.data);
    } else {
      failures.push({
        id: snapshotDoc.id,
        reasons: parsed.error.issues.map(
          (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
        ),
      });
    }
  }
  return { items, failures };
}
export function subscribeNotifications(
  userId: string,
  callbacks: NotificationSubscriptionCallbacks,
): Unsubscribe {
  const { onData, onError, onMalformedDocument } = callbacks;
  let isUnsubscribed = false;
  let unsubscribeSnapshot: Unsubscribe = () => {};
  try {
    const normalizedUserId = assertNonEmptyId(userId, "User ID");
    const notificationQuery = query(
      collection(db, NOTIFICATIONS_COLLECTION).withConverter(
        notificationFirestoreConverter,
      ),
      where("recipientId", "==", normalizedUserId),
      orderBy("createdAt", "desc"),
      limit(NOTIFICATION_LIMIT),
    );
    unsubscribeSnapshot = onSnapshot(
      notificationQuery,
      (snapshot) => {
        if (isUnsubscribed) {
          return;
        }
        const { items, failures } = parseSnapshotNotifications(snapshot.docs);
        if (failures.length > 0 && onMalformedDocument) {
          for (const failure of failures) {
            onMalformedDocument(failure.id, failure.reasons);
          }
        }
        onData(items);
      },
      (error: FirestoreError) => {
        if (isUnsubscribed) {
          return;
        }
        onError(error);
      },
    );
  } catch (error: unknown) {
    if (!isUnsubscribed) {
      onError(
        error instanceof Error
          ? error
          : new Error("Unable to subscribe to notifications."),
      );
    }
  }
  return () => {
    isUnsubscribed = true;
    unsubscribeSnapshot();
  };
}
export async function markNotificationAsRead(
  notificationId: string,
  userId: string,
): Promise<void> {
  const normalizedNotificationId = assertNonEmptyId(
    notificationId,
    "Notification ID",
  );
  assertNonEmptyId(userId, "User ID");
  const notificationRef = doc(
    db,
    NOTIFICATIONS_COLLECTION,
    normalizedNotificationId,
  );
  await updateDoc(notificationRef, {
    isRead: true,
    readAt: serverTimestamp(),
  });
}