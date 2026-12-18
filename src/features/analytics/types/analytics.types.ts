import { z } from "zod";
import {
  homePropertyDistribution,
  homePropertyGrowthSchema,
} from "../schema/analyticsSchema";
export type HomePropertyDistribution = z.infer<typeof homePropertyDistribution>;
export type HomePropertyGrowth = z.infer<typeof homePropertyGrowthSchema>;
export type HomePropertyGrowthItem = HomePropertyGrowth[number];

