import { Helmet } from "react-helmet-async";
import { DashboardBarChart, DashboardWelcome } from "@/features/dashboard";
export default function Dashboard(){
     return(
        <main className="p-4 min-w-0 bg-[#ffffff] text-[#201b15] lg:px-6
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]">
            <Helmet>
                <title>Dashboard | Lokestays</title>
                <meta name="description"
                      content="Manage your business performance and daily activities on Lokestays."/>
            </Helmet>
            <section className="flex flex-col space-y-6">
            <DashboardWelcome />
            <DashboardBarChart />
            </section>
        </main>
    );
}