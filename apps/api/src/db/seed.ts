import { SignInSchema } from "@tenantly/contracts";
import { eq } from "drizzle-orm";

import { hashPassword } from "../auth/password.js";
import { db, pool } from "./index.js";
import { properties, tenants, units, users } from "./schema.js";

try {
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("The development seed cannot run in production.");
  }

  const configuredEmail = process.env["DEV_OWNER_EMAIL"];
  const password = process.env["DEV_OWNER_PASSWORD"];

  if (!configuredEmail || !password) {
    throw new Error(
      "DEV_OWNER_EMAIL and DEV_OWNER_PASSWORD are required to seed the development owner.",
    );
  }

  const email = SignInSchema.shape.email.safeParse(configuredEmail);

  if (!email.success) {
    throw new Error("DEV_OWNER_EMAIL must be a valid email address.");
  }

  if (password.length < 12) {
    throw new Error("DEV_OWNER_PASSWORD must be at least 12 characters long.");
  }

  if (password.length > 1024) {
    throw new Error("DEV_OWNER_PASSWORD must be no more than 1024 characters long.");
  }

  const [insertedOwner] = await db
    .insert(users)
    .values({
      email: email.data,
      passwordHash: await hashPassword(password),
      role: "owner",
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id, role: users.role });
  const [owner] = insertedOwner
    ? [insertedOwner]
    : await db
        .select({ id: users.id, role: users.role })
        .from(users)
        .where(eq(users.email, email.data))
        .limit(1);

  if (owner?.role !== "owner") {
    throw new Error("DEV_OWNER_EMAIL must belong to an owner account.");
  }

  await db
    .insert(properties)
    .values({
      id: "11111111-1111-4111-8111-111111111111",
      ownerUserId: owner.id,
      name: "Example property",
      address: "1 Example Street, Lagos",
    })
    .onConflictDoUpdate({
      target: properties.id,
      set: { ownerUserId: owner.id },
    });

  await db
    .insert(units)
    .values({
      id: "22222222-2222-4222-8222-222222222222",
      propertyId: "11111111-1111-4111-8111-111111111111",
      label: "Flat 1",
    })
    .onConflictDoNothing();

  await db
    .insert(tenants)
    .values({
      id: "33333333-3333-4333-8333-333333333333",
      propertyId: "11111111-1111-4111-8111-111111111111",
      fullName: "Example tenant",
      phone: null,
    })
    .onConflictDoNothing();

  console.info("Development owner, property, unit and tenant seeds are ready.");
} finally {
  await pool.end();
}
