import { PropertyAreaChart, PropertyPieChart } from "@/features/analytics";
import { Helmet } from "react-helmet-async";
export default function Analytics() {
  return (
    <main
      className="p-4 min-w-0 bg-[#ffffff] text-[#201b15] lg:px-6
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]"
    >
      <Helmet>
        <title>Analytics | Lokestays</title>
        <meta
          name="description"
          content="Monitor your property growth and analytics on Lokestays."
        />
      </Helmet>
      <section className="w-full grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PropertyAreaChart />
        </div>
        <div className="xl:col-span-1">
          <PropertyPieChart />
        </div>
      </section>
    </main>
  );
}
