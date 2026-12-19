import { Skeleton } from "@/components/ui/skeleton"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
export default function BarChartSkeleton(){
    return(
    <Card 
        className="flex flex-col bg-[#FFFFFF] text-[#000000] dark:bg-[#171717] dark:text-[#fafafa]">
    <CardHeader className="items-center pb-0">
        <Skeleton className="w-56 h-6" />
        <Skeleton className="w-72 h-5" />
    </CardHeader>
    <CardContent className="flex-1 pb-0">
        <div className="flex h-[250px] md:h-[400px] w-full items-end gap-2 md:gap-5">
            {Array.from({length: 12}, (_, index) => (
                <Skeleton 
                 key={index}
                 className="flex-1"
                 style={{height: `${35 + ((index * 17) % 55)}%`}}
                 />
            ))}
        </div>
    </CardContent>
    </Card>
    )
}