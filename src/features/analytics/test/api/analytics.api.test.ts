import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import {
  collection,
  getDocs,
  getCountFromServer,
  orderBy,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import {
  getPropertyGrowth,
  getPropertyDistribution,
} from "../../api/analytics.api";
type MockAuthState = {
  currentUser: { readonly uid: string } | null;
};
const mockAuth = vi.hoisted<MockAuthState>(() => ({
  currentUser: null,
}));
vi.mock("@/lib/firebase/firestore", () => ({
  db: { __name: "mock-db" },
}));
vi.mock("@/lib/firebase/auth", () => ({
  auth: mockAuth,
}));
vi.mock("firebase/firestore", async () => {
  const actual = await vi.importActual<typeof import("firebase/firestore")>(
    "firebase/firestore",
  );
  return {
    ...actual,
    collection: vi.fn(() => ({ __type: "collection" })),
    query: vi.fn((...args: unknown[]) => ({ __type: "query", args })),
    where: vi.fn((field: string, op: string, value: unknown) => ({
      field,
      op,
      value,
    })),
    orderBy: vi.fn((field: string, direction: string) => ({
      field,
      direction,
    })),
    getDocs: vi.fn(),
    getCountFromServer: vi.fn(),
  };
});
type MockDocEntry = {
  readonly id: string;
  readonly createdAt: unknown;
};
function createQuerySnapshot(docs: ReadonlyArray<MockDocEntry>) {
  return {
    forEach: (
      callback: (doc: { id: string; get: (field: string) => unknown }) => void,
    ): void => {
      for (const entry of docs) {
        callback({
          id: entry.id,
          get: (field: string) =>
            field === "createdAt" ? entry.createdAt : undefined,
        });
      }
    },
  };
}
describe("analytics.service", () => {
  const hostId = "host-uid-123";
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T10:00:00.000Z"));
    mockAuth.currentUser = { uid: hostId };
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  describe("getPropertyGrowth", () => {
    it("throws when user is unauthenticated", async () => {
      mockAuth.currentUser = null;
      await expect(getPropertyGrowth()).rejects.toThrow(
        "Authentication required to access property analytics.",
      );
      expect(getDocs).not.toHaveBeenCalled();
    });
    it("returns a 12-month zero-filled series when no documents exist", async () => {
      vi.mocked(getDocs).mockResolvedValueOnce(
        createQuerySnapshot([]) as never,
      );
      const result = await getPropertyGrowth();
      expect(collection).toHaveBeenCalledWith(
        { __name: "mock-db" },
        "propertyDrafts",
      );
      expect(where).toHaveBeenCalledWith("hostId", "==", hostId);
      expect(where).toHaveBeenCalledWith(
        "createdAt",
        ">=",
        expect.any(Timestamp),
      );
      expect(where).toHaveBeenCalledWith(
        "createdAt",
        "<=",
        expect.any(Timestamp),
      );
      expect(orderBy).toHaveBeenCalledWith("createdAt", "asc");
      expect(query).toHaveBeenCalledTimes(1);
      expect(result).toEqual([
        { month: "2026-01", properties: 0 },
        { month: "2026-02", properties: 0 },
        { month: "2026-03", properties: 0 },
        { month: "2026-04", properties: 0 },
        { month: "2026-05", properties: 0 },
        { month: "2026-06", properties: 0 },
        { month: "2026-07", properties: 0 },
        { month: "2026-08", properties: 0 },
        { month: "2026-09", properties: 0 },
        { month: "2026-10", properties: 0 },
        { month: "2026-11", properties: 0 },
        { month: "2026-12", properties: 0 },
      ]);
    });
    it("aggregates propertyDrafts documents across calendar months", async () => {
      vi.mocked(getDocs).mockResolvedValueOnce(
        createQuerySnapshot([
          {
            id: "doc-1",
            createdAt: Timestamp.fromDate(new Date("2026-01-15T12:00:00.000Z")),
          },
          {
            id: "doc-2",
            createdAt: Timestamp.fromDate(new Date("2026-01-22T09:00:00.000Z")),
          },
          {
            id: "doc-3",
            createdAt: Timestamp.fromDate(new Date("2026-12-05T08:30:00.000Z")),
          },
        ]) as never,
      );
      const result = await getPropertyGrowth();
      const byMonth = new Map(
        result.map((item) => [item.month, item.properties]),
      );
      expect(result).toHaveLength(12);
      expect(byMonth.get("2026-01")).toBe(2);
      expect(byMonth.get("2026-12")).toBe(1);
      expect(byMonth.get("2026-06")).toBe(0);
    });
    it("throws on malformed non-Timestamp createdAt field", async () => {
      vi.mocked(getDocs).mockResolvedValueOnce(
        createQuerySnapshot([
          {
            id: "corrupt-doc",
            createdAt: "2026-05-01",
          },
        ]) as never,
      );
      await expect(getPropertyGrowth()).rejects.toThrow(
        "Invalid createdAt timestamp in property document: corrupt-doc",
      );
    });
    it("propagates Firestore getDocs failures", async () => {
      const networkError = new Error("permission-denied");
      vi.mocked(getDocs).mockRejectedValueOnce(networkError);
      await expect(getPropertyGrowth()).rejects.toThrow("permission-denied");
    });
  });
  describe("getPropertyDistribution", () => {
    it("throws when user is unauthenticated", async () => {
      mockAuth.currentUser = null;

      await expect(getPropertyDistribution()).rejects.toThrow(
        "Authentication required to access property analytics.",
      );
      expect(getCountFromServer).not.toHaveBeenCalled();
    });
    it("queries all four statuses concurrently and maps server counts", async () => {
      vi.mocked(getCountFromServer)
        .mockResolvedValueOnce({ data: () => ({ count: 3 }) } as never)
        .mockResolvedValueOnce({ data: () => ({ count: 1 }) } as never)
        .mockResolvedValueOnce({ data: () => ({ count: 7 }) } as never)
        .mockResolvedValueOnce({ data: () => ({ count: 2 }) } as never);
      const distribution = await getPropertyDistribution();
      expect(getCountFromServer).toHaveBeenCalledTimes(4);
      expect(where).toHaveBeenCalledWith("hostId", "==", hostId);
      expect(where).toHaveBeenCalledWith("status", "==", "draft");
      expect(where).toHaveBeenCalledWith("status", "==", "pending");
      expect(where).toHaveBeenCalledWith("status", "==", "approved");
      expect(where).toHaveBeenCalledWith("status", "==", "rejected");
      expect(distribution).toEqual({
        draft: 3,
        pending: 1,
        approved: 7,
        rejected: 2,
      });
    });
    it("rejects if any aggregate count query fails", async () => {
      vi.mocked(getCountFromServer)
        .mockResolvedValueOnce({ data: () => ({ count: 1 }) } as never)
        .mockRejectedValueOnce(new Error("failed-precondition"));
       await expect(getPropertyDistribution()).rejects.toThrow(
        "failed-precondition",
      );
    });
  });
});