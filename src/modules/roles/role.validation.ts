import { z } from "zod";

const permission = z.string().regex(/^[a-zA-Z]+:[a-zA-Z*]+$|^\*$/, "Invalid permission format");

export const createRoleSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  permissions: z.array(permission).min(1, "Select at least one permission"),
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().optional(),
  permissions: z.array(permission).optional(),
});

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
