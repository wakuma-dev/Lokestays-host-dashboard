import { z } from "zod";
export const homePropertyDistribution = z.object({
    draft: z.number().int().nonnegative(),
    approved: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    rejected: z.number().int().nonnegative()
});
export const homePropertyGrowthSchema = z.array(
  z.object({
    month: z.string().regex(/^\d{4}-\d{2}$/),
    properties: z.number().int().nonnegative(),
  })
);