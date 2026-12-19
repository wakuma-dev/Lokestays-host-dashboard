import { Helmet } from "react-helmet-async";
import { useProfileQuery } from "@/features/profile";
import { useAuthStore } from "@/features/auth";
import { DashboardSkeleton, DashboardWelcome } from "@/features/dashboard";
export default function Dashboard(){
     const user = useAuthStore((state) => state.user)
     const { isPending, isError, error } = useProfileQuery(user?.uid ?? "");
     if(isPending){
        return(
           <DashboardSkeleton />
        )
     }
    if (isError) {
    return (
      <div className="w-full max-w-4xl mx-auto flex items-center justify-center"
        role="alert"
        aria-live="assertive">
        <p className="text-red-400">{error.message}</p>
      </div>
    );
  }
    return(
        <main className="p-4 min-w-0 bg-[#ffffff] text-[#201b15] lg:px-6
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]">
            <Helmet>
                <title>Dashboard | Lokestays</title>
                <meta name="description"
                      content="Manage your business performance and daily activities on Lokestays."/>
            </Helmet>
            <DashboardWelcome />
        </main>
    );
}