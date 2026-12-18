import {
  collection,
  getDocs,
  getCountFromServer,
  Timestamp,
  orderBy,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase/firestore";
import { auth } from "@/lib/firebase/auth";

import type {
  HomePropertyGrowth,
  HomePropertyDistribution,
} from "../types/analytics.types";

/**
 * Returns the authenticated user's UID.
 *
 * @throws Error when no authenticated user exists.
 */
function getAuthenticatedHostId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error(
      "Authentication required to access property analytics."
    );
  }

  return user.uid;
}

/**
 * Returns monthly property registrations for the authenticated host.
 *
 * Reads only documents belonging to the authenticated host
 * within the most recent 12 calendar months.
 *
 * Time complexity: O(n), where n is the number of matching documents.
 * Space complexity: O(12), for the monthly aggregation map.
 */
export async function getPropertyGrowth(): Promise<HomePropertyGrowth> {
  const hostId = getAuthenticatedHostId();

  const propertiesRef = collection(db, "propertyDrafts");

  const now = new Date();

  const startDate = new Date(
    now.getFullYear(),
    now.getMonth() - 11,
    1
  );

  const propertiesQuery = query(
    propertiesRef,
    where("hostId", "==", hostId),
    where("createdAt", ">=", Timestamp.fromDate(startDate)),
    where("createdAt", "<=", Timestamp.fromDate(now)),
    orderBy("createdAt", "asc")
  );

  const snapshot = await getDocs(propertiesQuery);

  const monthlyCounts = new Map<string, number>();

  // Initialize all 12 months, including months with zero registrations.
  for (let index = 0; index < 12; index++) {
    const date = new Date(
      startDate.getFullYear(),
      startDate.getMonth() + index,
      1
    );

    const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    monthlyCounts.set(monthKey, 0);
  }

  // Aggregate property registrations by calendar month.
  snapshot.forEach((document) => {
    const createdAt = document.get("createdAt");

    if (!(createdAt instanceof Timestamp)) {
      throw new Error(
        `Invalid createdAt timestamp in property document: ${document.id}`
      );
    }

    const date = createdAt.toDate();

    const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    monthlyCounts.set(
      monthKey,
      (monthlyCounts.get(monthKey) ?? 0) + 1
    );
  });

  return Array.from(
    monthlyCounts,
    ([month, properties]) => ({
      month,
      properties,
    })
  );
}

/**
 * Returns property counts grouped by status for the authenticated host.
 *
 * Executes four independent aggregate count queries concurrently.
 *
 * Time complexity: O(1) application-side processing.
 * Database work depends on Firestore's aggregation query execution.
 */
export async function getPropertyDistribution(): Promise<HomePropertyDistribution> {
  const hostId = getAuthenticatedHostId();

  const propertiesRef = collection(db, "propertyDrafts");

  const statuses = [
    "draft",
    "pending",
    "approved",
    "rejected",
  ] as const;

  const snapshots = await Promise.all(
    statuses.map((status) => {
      const statusQuery = query(
        propertiesRef,
        where("hostId", "==", hostId),
        where("status", "==", status)
      );

      return getCountFromServer(statusQuery);
    })
  );

  return {
    draft: snapshots[0].data().count,
    pending: snapshots[1].data().count,
    approved: snapshots[2].data().count,
    rejected: snapshots[3].data().count,
  };
}