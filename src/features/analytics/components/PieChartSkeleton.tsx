import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
export default function PieChartSkeleton() {
  return (
    <Card
      className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]"
      aria-busy="true"
      aria-label="Loading chart"
    >
      <CardHeader className="items-center pb-0">
        <Skeleton className="w-56 h-6" />
        <Skeleton className="w-72 h-5" />
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <div
          className="mx-auto flex aspect-square
               max-h-[250px] w-full flex-col items-center justify-center gap-4"
        >
          <Skeleton className="size-44 rounded-full" />
        </div>
      </CardContent>
      <CardFooter className="bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
        <div className="w-full flex flex-wrap items-center gap-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-1">
              <Skeleton className="size-2.5 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-14 rounded-sm" />
              <Skeleton className="h-4 w-6 rounded-sm" />
            </div>
          ))}
        </div>
      </CardFooter>
    </Card>
  );
}
