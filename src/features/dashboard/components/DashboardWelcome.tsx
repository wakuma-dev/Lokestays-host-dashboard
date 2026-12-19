import { useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth";
import { useProfileQuery } from "@/features/profile";
import WelcomeSkeleton from "./WelcomeSkeleton";
function getGreeting(): string {
    const hour = new Date().getHours();
    if(hour >= 5 && hour < 12) {
        return "Good morning"
    }
    if(hour >= 12 && hour < 17){
        return "Good afternoon"
    }
    return "Good evening"
}
export default function DashboardWelcome(){
    const user = useAuthStore((state) => state.user);
    const [greeting, setGreeting] = useState(getGreeting);
    const { data, isPending, isError, error } = useProfileQuery(user?.uid ?? "")
    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setGreeting(greeting);
        }, 60_000);
        return window.clearInterval(intervalId);
    }, []);
     if(isPending){
            return(
               <WelcomeSkeleton />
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
    const fullName = [data?.fullName];
    return(
        <section className="flex flex-col items-start gap-1.5">
         <h1 className="tracking-tight font-semibold text-[24px] leading-[28px]">{greeting}, {fullName}</h1>
         <p className="font-normal tracking-normal text-[14px] leading-[18px]">Here's your business performance and daily tasks</p>
        </section>
    );
}