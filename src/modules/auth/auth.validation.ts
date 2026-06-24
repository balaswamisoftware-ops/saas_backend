import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
  /** Optional tenant slug — present when signing in to a tenant workspace. */
  tenantSlug: z.string().trim().optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const pinLoginSchema = z.object({
  tenantSlug: z.string().trim().min(1, "Workspace is required"),
  pin: z.string().regex(/^\d{6}$/u, "PIN must be 6 digits"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type PinLoginInput = z.infer<typeof pinLoginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
