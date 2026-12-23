import {
  Timestamp,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
} from "firebase/firestore";
import { z } from "zod";
export const notificationEventSchema = z.enum([
  "property_submitted",
  "property_approved",
  "property_rejected",
  "reservation_received",
  "reservation_confirmed",
  "reservation_cancelled",
  "reservation_completed",
]);
const firestoreTimestampSchema = z.custom<Timestamp>(
  (val): val is Timestamp => val instanceof Timestamp,
  { message: "Expected Firestore Timestamp instance" },
);
const timestampInputSchema = z.union([
  firestoreTimestampSchema,
  z.date().transform((d) => Timestamp.fromDate(d)),
  z
    .object({
      seconds: z.number().int().nonnegative(),
      nanoseconds: z.number().int().min(0).max(999_999_999),
    })
    .transform((raw) => new Timestamp(raw.seconds, raw.nanoseconds)),
]);
const nullableTimestampInputSchema = timestampInputSchema.nullable();
const httpsImageUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Image URL must use https protocol");
const notificationBaseFields = {
  id: z.string().trim().min(1).max(128),
  recipientId: z.string().trim().min(1).max(128),
  propertyId: z.string().trim().min(1).max(128),
  propertyName: z.string().trim().min(1).max(150),
  propertyImage: httpsImageUrlSchema,
  message: z.string().trim().min(1).max(500),
  isRead: z.boolean(),
  createdAt: timestampInputSchema,
  readAt: nullableTimestampInputSchema,
} as const;
export const notificationSchema = z.discriminatedUnion("event", [
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("property_submitted"),
    reservationId: z.null(),
    guestName: z.null(),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("property_approved"),
    reservationId: z.null(),
    guestName: z.null(),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("property_rejected"),
    reservationId: z.null(),
    guestName: z.null(),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("reservation_received"),
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("reservation_confirmed"),
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("reservation_cancelled"),
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
  }),
  z.strictObject({
    ...notificationBaseFields,
    event: z.literal("reservation_completed"),
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
  }),
]);
export const notificationCollectionSchema = z.array(notificationSchema);
export const createNotificationInputSchema = z.discriminatedUnion("event", [
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("property_submitted"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.null(),
    guestName: z.null(),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("property_approved"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.null(),
    guestName: z.null(),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("property_rejected"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.null(),
    guestName: z.null(),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("reservation_received"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("reservation_confirmed"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("reservation_cancelled"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
  z.strictObject({
    recipientId: notificationBaseFields.recipientId,
    event: z.literal("reservation_completed"),
    propertyId: notificationBaseFields.propertyId,
    propertyName: notificationBaseFields.propertyName,
    propertyImage: notificationBaseFields.propertyImage,
    message: notificationBaseFields.message,
    reservationId: z.string().trim().min(1).max(128),
    guestName: z.string().trim().min(1).max(120),
    isRead: z.boolean().default(false),
    readAt: z.null().default(null),
  }),
]);
export type Notification = z.infer<typeof notificationSchema>;
export type NotificationEvent = z.infer<typeof notificationEventSchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationInputSchema>;
export const notificationFirestoreConverter: FirestoreDataConverter<Notification> = {
  toFirestore(notification: Notification) {
    const parsed = notificationSchema.parse(notification);
    const { id: _documentId, ...persistedFields } = parsed;
    return persistedFields;
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions,
  ): Notification {
    const rawData = snapshot.data(options);
    return notificationSchema.parse({
      id: snapshot.id,
      ...rawData,
    });
  },
};