import { useQuery, 
         type UseQueryResult } from "@tanstack/react-query";
import { getPropertyDistribution, 
         getPropertyGrowth} from "@/features/analytics"
import type { HomePropertyDistribution, 
              HomePropertyGrowth } from "@/features/analytics";
export function usePropertyDistribution(): UseQueryResult<HomePropertyDistribution>{
    return useQuery({
        queryKey: ["property-analytics", "distribution"],
        queryFn: getPropertyDistribution,
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
        retry: 2,
        refetchOnWindowFocus: false 
    });
}
export function usePropertyGrowth(): UseQueryResult<HomePropertyGrowth>{
    return useQuery({
         queryKey: ["property-analytics", "growth"],
         queryFn: getPropertyGrowth,
         staleTime: 5 * 60 * 1000,
         gcTime: 1000 * 60 * 10,
         retry: 2,
         refetchOnWindowFocus: false
      });
}