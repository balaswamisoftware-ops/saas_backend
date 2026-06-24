import { z } from "zod";

export const createTenantSchema = z.object({
  name: z.string().trim().min(2, "Tenant name is required"),
  /** Optional explicit slug; otherwise derived from the name. */
  slug: z.string().trim().toLowerCase().optional(),
  ownerEmail: z.string().email("A valid owner email is required"),
  plan: z.enum(["free", "starter", "growth", "enterprise"]).optional(),
  country: z.string().trim().optional(),
  seats: z.number().int().positive().optional(),
  /** Optionally set the owner's initial password; otherwise one is generated. */
  ownerPassword: z.string().min(8).optional(),
  ownerName: z.string().trim().optional(),
});

export const updateTenantSchema = z.object({
  name: z.string().trim().min(2).optional(),
  plan: z.enum(["free", "starter", "growth", "enterprise"]).optional(),
  status: z.enum(["active", "inactive", "pending", "suspended", "archived"]).optional(),
  seats: z.number().int().positive().optional(),
  mrr: z.number().nonnegative().optional(),
  country: z.string().trim().optional(),
  logoUrl: z.string().url().optional(),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
