import { z } from "zod";
export const dashboardSchema = z.array(
  z.object({
    month: z.string().regex(/^\d{4}-\d{2}$/),
    properties: z.number().int().nonnegative(),
  })
)