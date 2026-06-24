import dotenv from "dotenv";

dotenv.config();

/**
 * Centralised, validated environment configuration.
 * Every other module reads from here instead of touching `process.env` directly,
 * so configuration concerns stay in one place.
 */
function required(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT ?? 5000),
  apiPrefix: process.env.API_PREFIX ?? "/api/v1",

  mongoUri: required("MONGODB_URI"),

  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET", "dev-access-secret"),
    refreshSecret: required("JWT_REFRESH_SECRET", "dev-refresh-secret"),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  },

  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),

  superadmin: {
    name: process.env.SUPERADMIN_NAME ?? "Platform Owner",
    email: process.env.SUPERADMIN_EMAIL ?? "admin@sevacrm.app",
    password: process.env.SUPERADMIN_PASSWORD ?? "Admin@12345",
  },
} as const;
