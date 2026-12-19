import { Skeleton } from "@/components/ui/skeleton";
export default function WelcomeSkeleton(){
    return(
      <section className="flex min-w-0 flex-col items-start gap-1.5">
         <Skeleton className="h-7 w-full max-w-[300px] md:max-w-[350px]" />
         <Skeleton className="h-5 w-full max-w-[315px] md:max-w-[370px]" />
     </section>   
    )
}