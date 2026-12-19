import { Skeleton } from "@/components/ui/skeleton"
export default function DashboardSkeleton(){
    return(
    <section className="p-4 min-w-0 bg-[#ffffff] text-[#201b15] lg:px-6
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]">
        <div className="flex flex-col items-start gap-1.5">
         <Skeleton className="h-7 w-full max-w-[300px] md:max-w-[350px]" />
         <Skeleton className="h-5 w-full max-w-[315px] md:max-w-[370px]" />
        </div>
     </section>
    )
}