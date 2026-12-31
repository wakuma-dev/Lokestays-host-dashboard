import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getDoc,
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type Transaction,
} from "firebase/firestore";
import {
  businessDraftSchema,
  type BusinessDraftValues,
} from "@/features/Business";
import { validateBusinessCompletionWithOwner } from "../../utils/businessCompletion";
import {
  createBusiness,
  getBusiness,
  updateBusiness,
  saveBusinessDraft,
  completeBusiness,
  deleteBusiness,
} from "../../api/business.api";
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
    doc: vi.fn((_db: unknown, collectionName: string, id: string) => ({
      __type: "doc",
      path: `${collectionName}/${id}`,
    })),
    serverTimestamp: vi.fn(() => ({ __type: "serverTimestamp" })),
    getDoc: vi.fn(),
    runTransaction: vi.fn(),
  };
});
vi.mock("../../utils/businessCompletion", () => ({
  validateBusinessCompletionWithOwner: vi.fn(),
}));
type MockTx = {
  get: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};
function setupTransactionMock(tx: MockTx): void {
  vi.mocked(runTransaction).mockImplementation(
    async (_db, callback) => callback(tx as unknown as Transaction),
  );
}
function createDraftInput(): BusinessDraftValues {
  const sample: Record<string, unknown> = {
    businessName: "Lokestays Addis",
    legalName: "Lokestays Addis PLC",
    registrationNumber: "REG-001",
    taxId: "TIN-999",
    address: "Nefas Silk Lafto",
    city: "Addis Ababa",
    country: "Ethiopia",
    phone: "+251911000000",
    email: "ops@lokestays.et",
  };
  const shape =
    "shape" in businessDraftSchema &&
    businessDraftSchema.shape &&
    typeof businessDraftSchema.shape === "object"
      ? (businessDraftSchema.shape as Record<string, unknown>)
      : null;
  if (shape) {
    for (const key of Object.keys(shape)) {
      if (!(key in sample)) {
        sample[key] = "";
      }
    }
  }
  const parsed = businessDraftSchema.safeParse(sample);
  return (parsed.success ? parsed.data : sample) as BusinessDraftValues;
}
function createStoredDoc(
  ownerId: string,
  status: string,
  draft: BusinessDraftValues,
) {
  const ts = Timestamp.fromDate(new Date("2026-06-01T00:00:00.000Z"));
  return {
    ...draft,
    ownerId,
    status,
    createdAt: ts,
    updatedAt: ts,
  };
}
describe("business.api", () => {
  const ownerId = "host-owner-1";
  let tx: MockTx;
  let safeParseSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.currentUser = { uid: ownerId };
    safeParseSpy = vi
      .spyOn(businessDraftSchema, "safeParse")
      .mockImplementation((value: unknown) => ({
        success: true,
        data: value as BusinessDraftValues,
      }));
    tx = {
      get: vi.fn(),
      set: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    setupTransactionMock(tx);
  });
  afterEach(() => {
    safeParseSpy.mockRestore();
  });
  describe("authentication and validation guards", () => {
    it("throws UNAUTHENTICATED when user is missing or blank", async () => {
      mockAuth.currentUser = null;
      await expect(getBusiness()).rejects.toMatchObject({
        name: "BusinessApiError",
        code: "UNAUTHENTICATED",
      });
      mockAuth.currentUser = { uid: "   " };
      await expect(deleteBusiness()).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
    });
    it("throws INVALID_DATA when draft schema validation fails", async () => {
      const draft = createDraftInput();
      safeParseSpy.mockImplementation(() => ({
        success: false,
        error: {} as never,
      }));
      await expect(createBusiness(draft)).rejects.toMatchObject({
        code: "INVALID_DATA",
      });
      expect(runTransaction).not.toHaveBeenCalled();
    });
  });
  describe("createBusiness", () => {
    it("creates a draft document inside a transaction when absent", async () => {
      const draft = createDraftInput();
      tx.get.mockResolvedValueOnce({ exists: () => false });
      await createBusiness(draft);
      expect(doc).toHaveBeenCalledWith({ __name: "mock-db" }, "businesses", ownerId);
      expect(tx.set).toHaveBeenCalledWith(
        { __type: "doc", path: `businesses/${ownerId}` },
        {
          ...draft,
          ownerId,
          status: "draft",
          createdAt: { __type: "serverTimestamp" },
          updatedAt: { __type: "serverTimestamp" },
        },
      );
      expect(serverTimestamp).toHaveBeenCalledTimes(2);
    });
    it("throws ALREADY_EXISTS when business document already exists", async () => {
      tx.get.mockResolvedValueOnce({ exists: () => true });
      await expect(createBusiness(createDraftInput())).rejects.toMatchObject({
        code: "ALREADY_EXISTS",
      });
      expect(tx.set).not.toHaveBeenCalled();
    });
  });
  describe("getBusiness", () => {
    it("returns null when document does not exist", async () => {
      vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => false } as never);
      await expect(getBusiness()).resolves.toBeNull();
    });
    it("returns parsed BusinessDocument when valid", async () => {
      const draft = createDraftInput();
      const stored = createStoredDoc(ownerId, "draft", draft);
      vi.mocked(getDoc).mockResolvedValueOnce({
        exists: () => true,
        data: () => stored,
      } as never);
      const result = await getBusiness();
      expect(result).toEqual({
        ...draft,
        ownerId,
        status: "draft",
        createdAt: stored.createdAt,
        updatedAt: stored.updatedAt,
      });
    });
    it("throws INVALID_DOCUMENT on owner mismatch or bad timestamps", async () => {
      const draft = createDraftInput();
      vi.mocked(getDoc).mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          ...draft,
          ownerId: "other-user",
          status: "draft",
          createdAt: "not-a-timestamp",
          updatedAt: Timestamp.now(),
        }),
      } as never);
      await expect(getBusiness()).rejects.toMatchObject({
        code: "INVALID_DOCUMENT",
      });
    });
  });
  describe("updateBusiness", () => {
    it("throws NOT_FOUND when document is missing", async () => {
      tx.get.mockResolvedValueOnce({ exists: () => false });
      await expect(updateBusiness(createDraftInput())).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
    it("throws INVALID_STATE when status is pending_verification", async () => {
      const draft = createDraftInput();
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "pending_verification", draft),
      });
      await expect(updateBusiness(draft)).rejects.toMatchObject({
        code: "INVALID_STATE",
      });
      expect(tx.update).not.toHaveBeenCalled();
    });
    it("updates draft fields and updatedAt for editable business", async () => {
      const existingDraft = createDraftInput();
      const nextDraft = { ...existingDraft, businessName: "Updated Name" };
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "draft", existingDraft),
      });
      await updateBusiness(nextDraft);
      expect(tx.update).toHaveBeenCalledWith(
        { __type: "doc", path: `businesses/${ownerId}` },
        {
          ...nextDraft,
          updatedAt: { __type: "serverTimestamp" },
        },
      );
    });
  });
  describe("saveBusinessDraft", () => {
    it("creates draft when absent and updates when existing", async () => {
      const draft = createDraftInput();
      tx.get.mockResolvedValueOnce({ exists: () => false });
      await saveBusinessDraft(draft);
      expect(tx.set).toHaveBeenCalledTimes(1);
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "draft", draft),
      });
      await saveBusinessDraft(draft);
      expect(tx.update).toHaveBeenCalledTimes(1);
    });
  });
  describe("completeBusiness", () => {
    it("throws INVALID_DATA when completion validation fails", async () => {
      vi.mocked(validateBusinessCompletionWithOwner).mockReturnValueOnce({
        isComplete: false,
      } as never);
      await expect(completeBusiness(createDraftInput())).rejects.toMatchObject({
        code: "INVALID_DATA",
      });
      expect(runTransaction).not.toHaveBeenCalled();
    });
    it("marks existing editable business as complete", async () => {
      const draft = createDraftInput();
      vi.mocked(validateBusinessCompletionWithOwner).mockReturnValueOnce({
        isComplete: true,
        data: draft,
      } as never);
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "draft", draft),
      });
      await completeBusiness(draft);
      expect(tx.update).toHaveBeenCalledWith(
        { __type: "doc", path: `businesses/${ownerId}` },
        {
          ...draft,
          ownerId,
          status: "complete",
          updatedAt: { __type: "serverTimestamp" },
        },
      );
    });
  });
  describe("deleteBusiness", () => {
    it("deletes business inside transaction when editable", async () => {
      const draft = createDraftInput();
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "draft", draft),
      });
      await deleteBusiness();
      expect(tx.delete).toHaveBeenCalledWith({
        __type: "doc",
        path: `businesses/${ownerId}`,
      });
    });
    it("rejects deletion when pending_verification", async () => {
      const draft = createDraftInput();
      tx.get.mockResolvedValueOnce({
        exists: () => true,
        data: () => createStoredDoc(ownerId, "pending_verification", draft),
      });
      await expect(deleteBusiness()).rejects.toMatchObject({
        code: "INVALID_STATE",
      });
      expect(tx.delete).not.toHaveBeenCalled();
    });
  });
});