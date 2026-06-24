import { connectDatabase, disconnectDatabase } from "../config/db";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { User } from "../models/User.model";
import { roleService } from "../modules/roles/role.service";
import { hashPassword } from "../utils/password";

/**
 * Minimal bootstrap seed: provisions the platform roles and a single super
 * admin (from env). Nothing else — tenants, plans, sevas, devotees, etc. are
 * all created manually through the app after the first login.
 */
async function seed() {
  await connectDatabase();
  logger.info("Seeding database…");

  // Platform roles must exist so the super admin can be assigned the
  // "superadmin" role. This is structural, not demo data.
  const platformRoles = await roleService.provisionPlatformRoles();
  const superRole = platformRoles["superadmin"];

  const email = env.superadmin.email.toLowerCase();
  const existingAdmin = await User.findOne({ email, tenantId: null });
  if (!existingAdmin) {
    await User.create({
      name: env.superadmin.name,
      email,
      password: await hashPassword(env.superadmin.password),
      scope: "platform",
      tenantId: null,
      roleId: superRole._id,
      status: "active",
    });
    logger.info(`Created super admin: ${email}`);
  } else {
    logger.info("Super admin already exists — skipping");
  }

  await disconnectDatabase();
  logger.info("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  logger.error(`Seed failed: ${(err as Error).message}`);
  process.exit(1);
});
