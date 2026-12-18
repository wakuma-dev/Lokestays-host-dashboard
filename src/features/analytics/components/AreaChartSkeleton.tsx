import { Skeleton } from "@/components/ui/skeleton"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
export default function AreaChartSkeleton() {
  return (
    <Card className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
      <CardHeader className="items-center pb-0">
        <CardTitle>Property Growth</CardTitle>
        <CardDescription>Monthly property registrations</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <div className="mx-auto flex h-[250px] w-full flex-col justify-end gap-4">
          <div className="flex h-full items-end justify-between gap-3 px-4">
            {Array.from({ length: 12 }).map((_, index) => (
              <Skeleton
                key={index}
                className="w-full rounded-t-sm"
                style={{ height: `${20 + ((index * 17) % 70)}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between px-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-3 w-8" />
            ))}
          </div>
        </div>
      </CardContent>

      <CardFooter className="bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-32" />
        </div>
      </CardFooter>
    </Card>
  )
}