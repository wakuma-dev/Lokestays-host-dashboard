import { getDocs, where, collection, orderBy, query, Timestamp} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import { auth } from "@/lib/firebase/auth";
import type { HomePropertyGrowth } from "@/features/dashboard";
function getAuthenticatedHostId(): string {
    const user = auth.currentUser;
    if(!user){
        throw new Error("Authentication required to access dashboard");
    }
    return user.uid;
}
export async function getPropertyGrowth(): Promise<HomePropertyGrowth>{
    const hostId = getAuthenticatedHostId();
    const propertiesRef = collection(db, "propertyDrafts");
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const propertiesQuery = query(
        propertiesRef,
        where("hostId", "==", hostId),
        where("createdAt", ">=", Timestamp.fromDate(startDate)),
        where("createdAt", "<=", Timestamp.fromDate(now)),
        orderBy("createdAt", "asc")
    );
    const snapshot = await getDocs(propertiesQuery);
    const monthlyCounts = new Map<string, number>();
    for (let index = 0; index < 12; index++) {
    const date = new Date(
      startDate.getFullYear(),
      startDate.getMonth() + index,
      1,
    );
     const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}`;
    monthlyCounts.set(monthKey, 0);
  }
   snapshot.forEach((document) => {
    const createdAt = document.get("createdAt");
    if (!(createdAt instanceof Timestamp)) {
      throw new Error(
        `Invalid createdAt timestamp in property document: ${document.id}`
      );
   }
    const date = createdAt.toDate();
    const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}`;
    monthlyCounts.set(monthKey, (monthlyCounts.get(monthKey) ?? 0) + 1);
    });
    return Array.from(monthlyCounts, ([month, properties]) => ({
    month,
    properties,
  }));
}