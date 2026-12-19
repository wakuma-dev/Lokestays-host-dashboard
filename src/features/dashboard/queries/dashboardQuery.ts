import { useQuery,type UseQueryResult } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth";
import { getPropertyGrowth, type HomePropertyGrowth } from "@/features/dashboard";

export function usePropertyGrowth(): UseQueryResult<HomePropertyGrowth>{
    const user = useAuthStore((state) => state.user);
    return useQuery({
        queryKey: ["dashboard", "property-growth", user?.uid],
        queryFn: getPropertyGrowth,
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
        enabled: Boolean(user?.uid)
    });
}