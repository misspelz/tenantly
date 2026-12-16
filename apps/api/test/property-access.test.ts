import assert from "node:assert/strict";
import { test } from "node:test";

import { PgDialect } from "drizzle-orm/pg-core";
import {
  AssignablePropertyRoleSchema,
  CreatePropertyAssignmentSchema,
  CreateTenantSchema,
  CreateUnitSchema,
} from "@tenantly/contracts";

import { propertyAccessCondition } from "../src/auth/property-access.js";

const dialect = new PgDialect();

void test("owners are scoped to properties they own", () => {
  const ownerId = "11111111-1111-4111-8111-111111111111";
  const query = dialect.sqlToQuery(propertyAccessCondition({ id: ownerId, role: "owner" }));

  assert.match(query.sql, /"properties"\."owner_user_id" = \$1/);
  assert.deepEqual(query.params, [ownerId]);
});

for (const role of ["property_manager", "accountant"] as const) {
  void test(`${role} users are scoped to assigned properties`, () => {
    const userId = "22222222-2222-4222-8222-222222222222";
    const query = dialect.sqlToQuery(propertyAccessCondition({ id: userId, role }));

    assert.match(query.sql, /"property_assignments"/);
    assert.match(query.sql, /"property_assignments"\."property_id" = "properties"\."id"/);
    assert.match(query.sql, /"property_assignments"\."user_id" = \$1/);
    assert.deepEqual(query.params, [userId]);
  });
}

void test("assignment requests normalise email addresses", () => {
  const result = CreatePropertyAssignmentSchema.safeParse({ email: "  MANAGER@example.com " });

  assert.deepEqual(result, { success: true, data: { email: "manager@example.com" } });
});

void test("only managers and accountants can be assigned", () => {
  assert.equal(AssignablePropertyRoleSchema.safeParse("property_manager").success, true);
  assert.equal(AssignablePropertyRoleSchema.safeParse("accountant").success, true);
  assert.equal(AssignablePropertyRoleSchema.safeParse("owner").success, false);
});

void test("unit labels are trimmed and cannot be empty or too long", () => {
  assert.deepEqual(CreateUnitSchema.safeParse({ label: "  Flat 1  " }), {
    success: true,
    data: { label: "Flat 1" },
  });
  assert.equal(CreateUnitSchema.safeParse({ label: "   " }).success, false);
  assert.equal(CreateUnitSchema.safeParse({ label: "x".repeat(81) }).success, false);
});

void test("tenant contact input requires a name and trims an optional phone", () => {
  assert.deepEqual(
    CreateTenantSchema.safeParse({ fullName: "  Ada Tenant  ", phone: "  +234 800 000 0000 " }),
    {
      success: true,
      data: { fullName: "Ada Tenant", phone: "+234 800 000 0000" },
    },
  );
  assert.deepEqual(CreateTenantSchema.safeParse({ fullName: "Ada Tenant" }), {
    success: true,
    data: { fullName: "Ada Tenant" },
  });
  assert.equal(CreateTenantSchema.safeParse({ fullName: "   " }).success, false);
  assert.equal(
    CreateTenantSchema.safeParse({ fullName: "Ada Tenant", phone: "x".repeat(33) }).success,
    false,
  );
});
