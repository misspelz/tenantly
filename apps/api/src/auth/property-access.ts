import { eq, exists, sql, type SQL } from "drizzle-orm";

import type { AuthUser } from "@tenantly/contracts";

import { properties, propertyAssignments } from "../db/schema.js";

export function propertyAccessCondition(user: Pick<AuthUser, "id" | "role">): SQL {
  if (user.role === "owner") {
    return eq(properties.ownerUserId, user.id);
  }

  return exists(
    sql`select 1
      from ${propertyAssignments}
      where ${propertyAssignments.propertyId} = ${properties.id}
        and ${propertyAssignments.userId} = ${user.id}`,
  );
}
