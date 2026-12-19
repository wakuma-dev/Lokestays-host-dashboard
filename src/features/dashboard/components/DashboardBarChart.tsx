import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import BarChartSkeleton from "./BarChartSkeleton";
import { usePropertyGrowth } from "@/features/dashboard";
function formatMonth(month: string):string {
   const [year, monthNumber] = month.split("-").map(Number);
   return new Date(year, monthNumber - 1).toLocaleDateString(
        "en-US",
        { month: "short" },
    );
}
export default function DashboardBarChart(){
    const chartConfig = {
        properties: {
            label: "Properties",
            color: "#8EC5FF"
        }
    } satisfies ChartConfig;
    const { data, isPending, isError, error } = usePropertyGrowth();
    const chartData = data ?? [];
   if(isPending){
    return(<BarChartSkeleton />)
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
    <Card className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
        <CardHeader className="items-center pb-0">
            <CardTitle>Property Growth</CardTitle>
            <CardDescription>Monthly property listings over the last 12 months</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 pb-0">
          {chartData.length === 0 ? (
          <div className="flex max-h-[400px] items-center justify-center text-sm text-muted-foreground">
            No registration data available.
          </div>
        ) : (
            <ChartContainer config={chartConfig} 
                            className="w-full max-h-[400px]">
             <BarChart 
                accessibilityLayer
                data={data}
                margin={{ top: 10, right: 10, left: -15 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                       dataKey="month"
                       tickLine={false}
                       tickMargin={10}
                       axisLine={false}
                        tickFormatter={formatMonth}
                        />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                        />
                    <Bar dataKey="properties"
                         fill="var(--color-properties)"
                         radius={[6, 6, 0, 0]} />
                </BarChart>
            </ChartContainer>
        )}
        </CardContent>
    </Card>
    );
}