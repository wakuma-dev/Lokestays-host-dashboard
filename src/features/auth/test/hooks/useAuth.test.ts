import { describe, vi, it, expect, beforeEach } from "vitest";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase/auth";
import useAuth from "../../hooks/useAuth";
import { useAuthStore } from "../../store/authStore";
import { router } from "@/app/router/router";
vi.mock("@/lib/firebase/auth", () => ({
    auth: { name: "mock-auth"}
}));
vi.mock("firebase/auth", () => ({
    onAuthStateChanged: vi.fn()
}));
vi.mock("../../store/authStore", () => ({
    useAuthStore: {
        getState: vi.fn(),
    }
}));
vi.mock("@/app/router/router", () => ({
    router: {
        invalidate: vi.fn(),
    }
}));
type AuthCallback = (user: User | null) => void;
function createMockAuthStore(){
    const setLoading = vi.fn();
    const setUser = vi.fn();
    vi.mocked(useAuthStore.getState).mockReturnValue({
        setLoading,
        setUser
    } as unknown as ReturnType<typeof useAuthStore.getState>);
    return { setLoading, setUser }
}
describe("useAuth", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it("subscribes to Firebase auth state and returns the unsubscribe handle", () => {
    const unsubscribe = vi.fn();
    createMockAuthStore();
    vi.mocked(onAuthStateChanged).mockReturnValue(unsubscribe);
    const result = useAuth();
    expect(onAuthStateChanged).toHaveBeenCalledTimes(1);
    expect(onAuthStateChanged).toHaveBeenCalledWith(
        auth,
        expect.any(Function)
    );
    expect(result).toBe(unsubscribe);
    });
    it("syncs authenticated user, clears loading, and invalidates router on callback", () => {
    const { setLoading, setUser } = createMockAuthStore();
    let capturedCallback: AuthCallback | undefined;
    vi.mocked(onAuthStateChanged).mockImplementation((_auth, cb) => {
      capturedCallback = cb as AuthCallback;
      return vi.fn();
    });
      vi.mocked(router.invalidate).mockResolvedValue(undefined as never);
      useAuth();
      const mockUser = { uid: "usr_123", email: "dev@example.com" } as User;
      capturedCallback?.(mockUser);
      expect(setUser).toHaveBeenCalledTimes(1);
      expect(setUser).toHaveBeenCalledWith(mockUser);
      expect(setLoading).toHaveBeenCalledTimes(1);
      expect(setLoading).toHaveBeenCalledWith(false);
      expect(router.invalidate).toHaveBeenCalledTimes(1);
    });
    it("clears user and loading state when auth emits null", () => {
      const { setLoading, setUser } = createMockAuthStore();
      let capturedCallback: AuthCallback | undefined;
      vi.mocked(onAuthStateChanged).mockImplementation((_auth, cb) => {
        capturedCallback = cb as AuthCallback;
        return vi.fn();
      });
      useAuth();
      capturedCallback?.(null);
      expect(setUser).toHaveBeenCalledWith(null);
      expect(setLoading).toHaveBeenCalledWith(false);
      expect(router.invalidate).toHaveBeenCalledTimes(1);
    });
    it("reads store actions via getState at hook invocation time", () => {
        const firstStore = createMockAuthStore();
        let capturedCallback: AuthCallback | undefined;
        vi.mocked(onAuthStateChanged).mockImplementation((_auth, cb) => {
            capturedCallback = cb as AuthCallback;
            return vi.fn();
        });
        useAuth();
        const secondSetUser = vi.fn();
        const secondSetLoading = vi.fn();
        vi.mocked(useAuthStore.getState).mockReturnValue({
            setUser: secondSetLoading,
            setLoading: secondSetLoading
        } as unknown as ReturnType<typeof useAuthStore.getState>);
        capturedCallback?.({uid: "usr_456"} as User);
        expect(firstStore.setUser).toHaveBeenCalledWith({ uid: "usr_456" });
        expect(firstStore.setLoading).toHaveBeenCalledWith(false);
        expect(secondSetUser).not.toHaveBeenCalled();
        expect(secondSetLoading).not.toHaveBeenCalled();
    });
})