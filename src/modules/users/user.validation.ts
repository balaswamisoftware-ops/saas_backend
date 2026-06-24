import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  roleId: z.string().min(1, "Role is required"),
  password: z.string().min(8).optional(),
  status: z.enum(["active", "inactive", "pending", "suspended", "archived"]).optional(),
  phone: z.string().trim().optional(),
  altPhone: z.string().trim().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  dob: z.string().trim().optional(),
  pin: z.string().regex(/^\d{6}$/u, "PIN must be 6 digits").optional(),
  avatarUrl: z.string().url().optional(),
});

export const updateUserSchema = createUserSchema.partial().extend({
  email: z.string().email().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
