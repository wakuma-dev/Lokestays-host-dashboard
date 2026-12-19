import { z } from "zod";
import { dashboardSchema } from "@/features/dashboard";
export type HomePropertyGrowth = z.infer<typeof dashboardSchema>;
export type HomePropertyGrowthItem = HomePropertyGrowth[number];

