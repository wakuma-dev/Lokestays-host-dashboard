import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Label, Pie, PieChart } from "recharts";
import { usePropertyDistribution } from "../queries/analyticsQuery";
import PieChartSkeleton from "./PieChartSkeleton";
export default function PropertyPieChart() {
  const chartConfig = {
    properties: {
      label: "Properties",
    },
    drafts: {
      label: "Draft",
      color: "var(--chart-1)",
    },
    pending: {
      label: "Pending",
      color: "var(--chart-2)",
    },
    approved: {
      label: "Approved",
      color: "#47627F",
    },
    rejected: {
      label: "Rejected",
      color: "var(--chart-4)",
    },
  } satisfies ChartConfig;
  const { data, isPending, isError, error } = usePropertyDistribution();
  const chartData = [
    {
      status: "draft",
      properties: data?.draft ?? 0,
      fill: "var(--color-draft)",
    },
    {
      status: "pending",
      properties: data?.pending ?? 0,
      fill: "var(--color-pending)",
    },
    {
      status: "approved",
      properties: data?.approved ?? 0,
      fill: "var(--color-approved)",
    },
    {
      status: "rejected",
      properties: data?.rejected ?? 0,
      fill: "var(--color-rejected)",
    },
  ];
  if (isPending) {
    return <PieChartSkeleton />;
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
  const totalProperties = chartData.reduce(
    (total, item) => total + item.properties,
    0,
  );
  return (
    <Card className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
      <CardHeader className="items-center pb-0">
        <CardTitle>Property Distribution</CardTitle>
        <CardDescription>Overview of your properties by status</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        {chartData.length === 0 ? (
          <div className="flex max-h-[250px] items-center justify-center text-sm text-muted-foreground">
            No registration data available.
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="mx-auto aspect-square max-h-[250px]"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Pie
                data={chartData}
                dataKey="properties"
                nameKey="status"
                innerRadius={60}
                strokeWidth={5}
              >
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      return (
                        <text
                          x={viewBox.cx}
                          y={viewBox.cy}
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          <tspan
                            x={viewBox.cx}
                            y={viewBox.cy}
                            className="fill-foreground text-3xl font-bold"
                          >
                            {totalProperties.toLocaleString()}
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) + 24}
                            className="fill-muted-foreground text-xs"
                          >
                            Properties
                          </tspan>
                        </text>
                      );
                    }
                    return null;
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
      <CardFooter className="bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
        <div className="w-full flex flex-wrap items-center gap-2">
          {chartData.map((item) => (
            <div key={item.status} className="flex items-center gap-1">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: item.fill }}
              />
              <span className="capitalize text-muted-foreground">
                {item.status}
              </span>
              <span className="font-medium">{item.properties}</span>
            </div>
          ))}
        </div>
      </CardFooter>
    </Card>
  );
}
