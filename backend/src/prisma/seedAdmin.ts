import bcrypt from "bcrypt";
import { ZodError } from "zod";
import { passwordCost } from "../app/modules/auth/auth.service.js";
import { signUpSchema } from "../app/modules/auth/auth.validation.js";
import { db } from "./db.js";
import { UserRole, UserStatus } from "./enums.js";

const envNames: Record<string, string> = {
  name: "admin",
  email: "admin@gmail.com",
  mobileNumber: "+8801701010101",
  password: "ADMIN_PASSWORD",
};

async function seedAdmin(): Promise<void> {
  const { password, ...profile } = signUpSchema.parse({
    name: process.env.ADMIN_NAME || "Admin",
    email: process.env.ADMIN_EMAIL ?? "",
    mobileNumber: process.env.ADMIN_MOBILE_NUMBER ?? "",
    password: process.env.ADMIN_PASSWORD ?? "",
  });

  const existing = await db.orm.public.User
    .where({ email: profile.email })
    .select("id", "role")
    .first();
  if (existing) {
    // Never take over a registered account or reset an admin's password.
    if (existing.role !== UserRole.Admin) {
      throw new Error("ADMIN_EMAIL already belongs to a non-admin account. Use a different email.");
    }
    console.log("Admin already exists. Nothing changed.");
    return;
  }

  await db.orm.public.User.select("id").create({
    ...profile,
    passwordHash: await bcrypt.hash(password, passwordCost),
    role: UserRole.Admin,
    status: UserStatus.Active,
    emailVerifiedAt: new Date(),
  });
  console.log("Admin created.");
}

try {
  await seedAdmin();
} catch (error) {
  if (error instanceof ZodError) {
    for (const issue of error.issues) {
      console.error(`${envNames[String(issue.path[0])] ?? "Input"}: ${issue.message}`);
    }
  } else {
    console.error("Admin seed failed:", error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;
} finally {
  await db.close();
}
