import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { AreaChart, Area, CartesianGrid, XAxis } from "recharts";
import {
  ChartContainer,
  type ChartConfig,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { usePropertyGrowth } from "../queries/analyticsQuery";
import AreaChartSkeleton from "./AreaChartSkeleton";
export default function PropertyAreaChart() {
  const chartConfig = {
    properties: {
      label: "Properties",
      color: "#6366f1",
    },
  } satisfies ChartConfig;
  const { data, isPending, isError, error } = usePropertyGrowth();
  const chartData = data ?? [];
  const totalProperties = chartData.reduce(
    (sum, item) => sum + (item.properties ?? 0),
    0,
  );
  const latestProperties = chartData[chartData.length - 1]?.properties ?? 0;
  const previousProperties = chartData[chartData.length - 2]?.properties ?? 0;
  const changePercent =
    previousProperties > 0
      ? ((latestProperties - previousProperties) / previousProperties) * 100
      : 0;
  if (isPending) {
    return <AreaChartSkeleton />;
  }
  if (isError) {
    return (
      <div
        className="w-full max-w-4xl mx-auto flex items-center justify-center"
        role="alert"
        aria-live="assertive"
      >
        <p className="text-red-400">{error.message}</p>
      </div>
    );
  }
  return (
    <Card className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
      <CardHeader className="items-center pb-0">
        <CardTitle>Property Growth</CardTitle>
        <CardDescription>Monthly property registrations</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        {chartData.length === 0 ? (
          <div className="flex max-h-[250px] items-center justify-center text-sm text-muted-foreground">
            No registration data available.
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="mx-auto w-full max-h-[250px]"
          >
            <AreaChart
              accessibilityLayer
              data={chartData}
              margin={{
                left: 12,
                right: 12,
                top: 12,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value: string) => {
                  const match = value.match(/^\s*\d{4}\s*-\s*(\d{1,2})\s*$/);
                  const month = match ? Number(match[1]) : 0;
                  return month >= 1 && month <= 12
                    ? new Date(2000, month - 1, 1).toLocaleString("en-US", {
                        month: "short",
                      })
                    : value;
                }}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <Area
                dataKey="properties"
                type="natural"
                fill="var(--color-properties)"
                fillOpacity={0.4}
                stroke="var(--color-properties)"
              />
              <ChartLegend content={<ChartLegendContent nameKey="type" />} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
      <CardFooter className="bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
        {chartData.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No growth information available.
          </p>
        ) : (
          <p className="text-sm">
            Total properties:{" "}
            <span className="font-semibold">{totalProperties}</span>
            <span
              className={`ml-2 ${
                changePercent >= 0 ? "text-[#14b8a6]" : "text-red-400"
              }`}
            >
              {changePercent >= 0 ? "+" : ""}
              {changePercent.toFixed(1)}% vs last month
            </span>
          </p>
        )}
      </CardFooter>
    </Card>
  );
}
