import { describe, it, expect, vi, beforeEach } from "vitest";
import { FirebaseError } from "firebase/app";
import {
  createPropertyDraft,
  getPropertyDraftById,
  getPropertyDraftsByHostId,
  submitPropertyDraft,
  updatePropertyDraft,
} from "../../api/onboarding.api";
const mockAuth = vi.hoisted(() => ({
  currentUser: { uid: "host-1" } as { uid: string } | null,
}));
const mockFirestore = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => "SERVER_TS"),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
}));
const mockSchemas = vi.hoisted(() => ({
  propertyDraftParse: vi.fn(),
  updatePropertyDraftParse: vi.fn(),
}));
vi.mock("@/lib/firebase/auth", () => ({
  auth: mockAuth,
}));
vi.mock("@/lib/firebase/firestore", () => ({
  db: { __name: "mock-db" },
}));
vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...actual,
    collection: (...args: unknown[]) => mockFirestore.collection(...args),
    doc: (...args: unknown[]) => mockFirestore.doc(...args),
    getDoc: (...args: unknown[]) => mockFirestore.getDoc(...args),
    getDocs: (...args: unknown[]) => mockFirestore.getDocs(...args),
    query: (...args: unknown[]) => mockFirestore.query(...args),
    runTransaction: (...args: unknown[]) => mockFirestore.runTransaction(...args),
    serverTimestamp: () => mockFirestore.serverTimestamp(),
    setDoc: (...args: unknown[]) => mockFirestore.setDoc(...args),
    updateDoc: (...args: unknown[]) => mockFirestore.updateDoc(...args),
    where: (...args: unknown[]) => mockFirestore.where(...args),
  };
});
vi.mock("../../types/payment.types", () => ({
  PAYMENT_PROVIDERS: ["telebirr", "cbe_birr"] as const,
}));
vi.mock("../../schema/property-draft.schema", () => ({
  propertyDraftSchema: {
    parse: (...args: unknown[]) => mockSchemas.propertyDraftParse(...args),
  },
}));
vi.mock("../../schema/update-property-draft.schema", () => ({
  updatePropertyDraftSchema: {
    parse: (...args: unknown[]) => mockSchemas.updatePropertyDraftParse(...args),
  },
}));
const createValidDraftRecord = (overrides: Record<string, unknown> = {}) => ({
  hostId: "host-1",
  structure: "House",
  privacyType: "entire_place",
  location: {
    latitude: 9.03,
    longitude: 38.74,
    address: "Bole Road",
    city: "Addis Ababa",
    neighborhood: "Bole",
  },
  guestCapacity: 4,
  bedrooms: 2,
  beds: 2,
  bathrooms: 1,
  amenities: ["wifi"],
  roomAmenities: ["TV"],
  photos: [
    {
      id: "photo-1",
      url: "https://example.com/photo.jpg",
      publicId: "lokestays/photo-1",
      width: 1200,
      height: 800,
      format: "jpg",
      bytes: 204800,
      position: 0,
    },
  ],
  pricePerNight: 2500,
  currency: "ETB" as const,
  paymentProvider: "telebirr" as const,
  paymentAccount: "0911223344",
  paymentStatus: "unpaid" as const,
  paymentReference: null,
  currentStep: "pricing",
  status: "draft" as const,
  submittedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});
describe("onboarding.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.currentUser = { uid: "host-1" };
    mockFirestore.doc.mockImplementation((...segments: unknown[]) => ({
      id: String(segments[segments.length - 1] ?? "generated-draft-id"),
      path: segments.join("/"),
    }));
    mockFirestore.collection.mockReturnValue({ __collection: "propertyDrafts" });
    mockFirestore.query.mockReturnValue({ __query: true });
    mockFirestore.where.mockReturnValue({ __where: true });
    mockFirestore.serverTimestamp.mockReturnValue("SERVER_TS");
    mockSchemas.updatePropertyDraftParse.mockImplementation((input) => input);
    mockSchemas.propertyDraftParse.mockImplementation((input) => input);
  });
  describe("updatePropertyDraft", () => {
    it("validates inputs, updates Firestore document with serverTimestamp, and succeeds", async () => {
      mockFirestore.updateDoc.mockResolvedValueOnce(undefined);
      await expect(
        updatePropertyDraft("draft-1", { currentStep: "pricing" } as never),
      ).resolves.toBeUndefined();
      expect(mockSchemas.updatePropertyDraftParse).toHaveBeenCalledWith({
        currentStep: "pricing",
      });
      expect(mockFirestore.doc).toHaveBeenCalledWith(
        expect.anything(),
        "propertyDrafts",
        "draft-1",
      );
      expect(mockFirestore.updateDoc).toHaveBeenCalledWith(
        expect.objectContaining({ id: "draft-1" }),
        {
          currentStep: "pricing",
          updatedAt: "SERVER_TS",
        },
      );
    });
    it("throws before auth check when draftId is blank", async () => {
      await expect(
        updatePropertyDraft("   ", { currentStep: "pricing" } as never),
      ).rejects.toThrow("Draft ID must not be empty.");
      expect(mockFirestore.updateDoc).not.toHaveBeenCalled();
    });
    it("throws Authentication required when unauthenticated", async () => {
      mockAuth.currentUser = null;
      await expect(
        updatePropertyDraft("draft-1", { currentStep: "pricing" } as never),
      ).rejects.toThrow("Authentication required.");
      expect(mockFirestore.updateDoc).not.toHaveBeenCalled();
    });
    it("wraps Firestore failures with draft ID context", async () => {
      mockFirestore.updateDoc.mockRejectedValueOnce(new Error("write failed"));
      await expect(
        updatePropertyDraft("draft-1", { currentStep: "pricing" } as never),
      ).rejects.toThrow(
        "Failed to update property draft [draft-1]: write failed",
      );
    });
  });
  describe("getPropertyDraftById", () => {
    it("returns parsed draft with snapshot id when owned by authenticated host", async () => {
      const record = createValidDraftRecord();
      mockFirestore.getDoc.mockResolvedValueOnce({
        exists: () => true,
        id: "draft-1",
        data: () => record,
      });
      const result = await getPropertyDraftById("draft-1", "host-1");
      expect(result).toEqual({ ...record, id: "draft-1" });
    });
    it("returns null when draft document does not exist", async () => {
      mockFirestore.getDoc.mockResolvedValueOnce({
        exists: () => false,
      });
      await expect(getPropertyDraftById("missing-id", "host-1")).resolves.toBeNull();
    });
    it("rejects when currentUser is missing or uid mismatches hostId", async () => {
      mockAuth.currentUser = { uid: "other-host" };
      await expect(getPropertyDraftById("draft-1", "host-1")).rejects.toThrow(
        "Authorization failure: Invalid host.",
      );
      expect(mockFirestore.getDoc).not.toHaveBeenCalled();
    });
    it("rejects when parsed draft hostId does not match requested hostId", async () => {
      const foreignDraft = createValidDraftRecord({ hostId: "host-2" });
      mockSchemas.propertyDraftParse.mockReturnValueOnce(foreignDraft);
      mockFirestore.getDoc.mockResolvedValueOnce({
        exists: () => true,
        id: "draft-1",
        data: () => foreignDraft,
      });
      await expect(getPropertyDraftById("draft-1", "host-1")).rejects.toThrow(
        "Authorization failure: You do not own this draft.",
      );
    });
    it("rethrows Firebase permission-denied errors directly", async () => {
      const permissionError = new FirebaseError(
        "permission-denied",
        "Missing or insufficient permissions.",
      );
      mockFirestore.getDoc.mockRejectedValueOnce(permissionError);
      await expect(getPropertyDraftById("draft-1", "host-1")).rejects.toBe(
        permissionError,
      );
    });
    it("wraps unexpected database errors with draft ID context", async () => {
      mockFirestore.getDoc.mockRejectedValueOnce("raw-failure");
      await expect(getPropertyDraftById("draft-1", "host-1")).rejects.toThrow(
        "Failed to retrieve property draft [draft-1]: Unknown database error",
      );
    });
  });
  describe("getPropertyDraftsByHostId", () => {
    it("queries drafts by hostId and draft status and maps documents with IDs", async () => {
      const draftA = createValidDraftRecord({ currentStep: "structure" });
      const draftB = createValidDraftRecord({ currentStep: "photos" });
      mockFirestore.getDocs.mockResolvedValueOnce({
        docs: [
          { id: "d-1", data: () => draftA },
          { id: "d-2", data: () => draftB },
        ],
      });
      const result = await getPropertyDraftsByHostId("host-1");
      expect(mockFirestore.where).toHaveBeenCalledWith("hostId", "==", "host-1");
      expect(mockFirestore.where).toHaveBeenCalledWith("status", "==", "draft");
      expect(result).toEqual([
        { ...draftA, id: "d-1" },
        { ...draftB, id: "d-2" },
      ]);
    });
    it("rejects unauthorized host queries", async () => {
      mockAuth.currentUser = null;
      await expect(getPropertyDraftsByHostId("host-1")).rejects.toThrow(
        "Authorization failure: Invalid host.",
      );
    });
    it("wraps query errors with host ID context", async () => {
      mockFirestore.getDocs.mockRejectedValueOnce(new Error("index missing"));
      await expect(getPropertyDraftsByHostId("host-1")).rejects.toThrow(
        "Failed to retrieve drafts for host [host-1]: index missing",
      );
    });
  });
  describe("createPropertyDraft", () => {
    it("creates a draft with defaults and returns generated draftId", async () => {
      mockFirestore.collection.mockReturnValueOnce({ id: "col-ref" });
      mockFirestore.doc
        .mockReturnValueOnce({ id: "draft-generated-1" })
        .mockReturnValueOnce({ id: "col-ref" });
      mockFirestore.setDoc.mockResolvedValueOnce(undefined);
      const result = await createPropertyDraft({ hostId: "host-1" });
      expect(result).toEqual({ draftId: "draft-generated-1" });
      expect(mockFirestore.setDoc).toHaveBeenCalledWith(
        { id: "draft-generated-1" },
        expect.objectContaining({
          hostId: "host-1",
          currentStep: "structure",
          status: "draft",
          currency: "ETB",
          paymentStatus: "unpaid",
          createdAt: "SERVER_TS",
          updatedAt: "SERVER_TS",
        }),
      );
    });
    it("rejects mismatched hostId", async () => {
      mockAuth.currentUser = { uid: "host-2" };
      await expect(createPropertyDraft({ hostId: "host-1" })).rejects.toThrow(
        "Authorization failure: Invalid host.",
      );
      expect(mockFirestore.setDoc).not.toHaveBeenCalled();
    });
    it("wraps setDoc failures", async () => {
      mockFirestore.setDoc.mockRejectedValueOnce(new Error("quota exceeded"));
      await expect(createPropertyDraft({ hostId: "host-1" })).rejects.toThrow(
        "Failed to create property draft: quota exceeded",
      );
    });
  });
  describe("submitPropertyDraft", () => {
    it("transitions a valid owned draft to pending inside a transaction", async () => {
      const draft = createValidDraftRecord();
      const txUpdate = vi.fn();
      mockFirestore.runTransaction.mockImplementationOnce(
        async (_db, callback) => {
          await callback({
            get: vi.fn().mockResolvedValue({
              exists: () => true,
              data: () => draft,
            }),
            update: txUpdate,
          });
        },
      );
      await expect(submitPropertyDraft("draft-1")).resolves.toBeUndefined();
      expect(txUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ id: "draft-1" }),
        {
          status: "pending",
          submittedAt: "SERVER_TS",
          updatedAt: "SERVER_TS",
        },
      );
    });
    it("fails when unauthenticated", async () => {
      mockAuth.currentUser = null;
      await expect(submitPropertyDraft("draft-1")).rejects.toThrow(
        "Authentication required.",
      );
      expect(mockFirestore.runTransaction).not.toHaveBeenCalled();
    });
    it("fails when draft does not exist", async () => {
      mockFirestore.runTransaction.mockImplementationOnce(
        async (_db, callback) => {
          await callback({
            get: vi.fn().mockResolvedValue({ exists: () => false }),
            update: vi.fn(),
          });
        },
      );
      await expect(submitPropertyDraft("draft-1")).rejects.toThrow(
        "Failed to submit property draft [draft-1]: Property draft was not found.",
      );
    });
    it("fails when draft belongs to another host", async () => {
      const foreignDraft = createValidDraftRecord({ hostId: "other-host" });
      mockSchemas.propertyDraftParse.mockReturnValueOnce(foreignDraft);
      mockFirestore.runTransaction.mockImplementationOnce(
        async (_db, callback) => {
          await callback({
            get: vi.fn().mockResolvedValue({
              exists: () => true,
              data: () => foreignDraft,
            }),
            update: vi.fn(),
          });
        },
      );
      await expect(submitPropertyDraft("draft-1")).rejects.toThrow(
        "Authorization failure: You do not own this draft.",
      );
    });
    it("fails when draft status is no longer 'draft'", async () => {
      const pendingDraft = createValidDraftRecord({ status: "pending" });
      mockSchemas.propertyDraftParse.mockReturnValueOnce(pendingDraft);
      mockFirestore.runTransaction.mockImplementationOnce(
        async (_db, callback) => {
          await callback({
            get: vi.fn().mockResolvedValue({
              exists: () => true,
              data: () => pendingDraft,
            }),
            update: vi.fn(),
          });
        },
      );
      await expect(submitPropertyDraft("draft-1")).rejects.toThrow(
        "This property is no longer an editable draft.",
      );
    });
    it("fails when submissionRequirementsSchema rejects incomplete draft data", async () => {
      const incompleteDraft = createValidDraftRecord({ photos: [] });
      mockSchemas.propertyDraftParse.mockReturnValueOnce(incompleteDraft);
      mockFirestore.runTransaction.mockImplementationOnce(
        async (_db, callback) => {
          await callback({
            get: vi.fn().mockResolvedValue({
              exists: () => true,
              data: () => incompleteDraft,
            }),
            update: vi.fn(),
          });
        },
      );
      await expect(submitPropertyDraft("draft-1")).rejects.toThrow(
        "Failed to submit property draft [draft-1]:",
      );
    });
  });
});