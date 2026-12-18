import { Helmet } from "react-helmet-async";
import { PropertiesTable } from "@/features/properties";
import { PropertyAreaChart, PropertyPieChart } from "@/features/analytics";
export default function Home() {
  return (
    <main
      className="p-4 min-w-0 bg-[#ffffff] text-[#201b15] lg:px-6
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]"
    >
      <Helmet>
        <title>Dashboard | Lokestays Host</title>
        <meta
          name="description"
          content="Manage your rental properties, track reservations, monitor your earnings, and grow your hosting business with the Lokestays Host Dashboard."
        />
      </Helmet>
      <section className="flex flex-col space-y-4 md:space-y-6">
        <section className="w-full grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <PropertyAreaChart />
          </div>
          <div className="xl:col-span-1">
            <PropertyPieChart />
          </div>
        </section>
        <PropertiesTable
          hideCheckbox
          hidePagination
          hideSearch
          hideActions
          hideSorting
          pageSize={5}
        />
      </section>
    </main>
  );
}
