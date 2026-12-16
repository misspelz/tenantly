import {
  AssignablePropertyRoleSchema,
  ApiErrorSchema,
  AuthUserSchema,
  CreatePropertyAssignmentSchema,
  CreatePropertySchema,
  CreateTenantSchema,
  CreateUnitSchema,
  PaginationQuerySchema,
  PropertyAssignmentSchema,
  PropertyAssignmentsResponseSchema,
  PropertySchema,
  PropertiesListResponseSchema,
  SignInSchema,
  TenantSchema,
  TenantsListResponseSchema,
  UnitSchema,
  UnitsListResponseSchema,
  UuidSchema,
  type AuthUser,
  type UserRole,
} from "@tenantly/contracts";
import { serve } from "@hono/node-server";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { getCookie } from "hono/cookie";

import { hashPassword, verifyPassword } from "./auth/password.js";
import { propertyAccessCondition } from "./auth/property-access.js";
import {
  authCookieName,
  type AuthEnvironment,
  createSession,
  clearSessionCookie,
  requireSession,
  revokeSession,
  setSessionCookie,
} from "./auth/session.js";
import { env } from "./config/env.js";
import { db } from "./db/index.js";
import { properties, propertyAssignments, tenants, units, users } from "./db/schema.js";

const app = new Hono<AuthEnvironment>();
const dummyPasswordHash = hashPassword("invalid-user-password");

app.use(
  "*",
  cors({
    allowHeaders: ["Content-Type"],
    allowMethods: ["DELETE", "GET", "POST", "OPTIONS"],
    credentials: true,
    maxAge: 600,
    origin: env.adminOrigin,
  }),
);

function toPropertyResponse(property: typeof properties.$inferSelect) {
  return {
    ...property,
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
  };
}

function toUnitResponse(unit: typeof units.$inferSelect) {
  return {
    ...unit,
    createdAt: unit.createdAt.toISOString(),
    updatedAt: unit.updatedAt.toISOString(),
  };
}

function toTenantResponse(tenant: typeof tenants.$inferSelect) {
  return {
    ...tenant,
    createdAt: tenant.createdAt.toISOString(),
    updatedAt: tenant.updatedAt.toISOString(),
  };
}

function apiError(code: string, message: string, details?: unknown[]) {
  return ApiErrorSchema.parse({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

const requireTrustedOrigin: MiddlewareHandler<AuthEnvironment> = async (c, next) => {
  const origin = c.req.header("origin");

  if (origin && origin !== env.adminOrigin) {
    return c.json(apiError("FORBIDDEN", "Requests from this origin are not allowed."), 403);
  }

  await next();
};

app.onError((error, c) => {
  if (error instanceof SyntaxError) {
    return c.json(apiError("INVALID_JSON", "Request body must be valid JSON."), 400);
  }

  console.error("Unhandled API error:", error);
  return c.json(apiError("INTERNAL_SERVER_ERROR", "An unexpected error occurred."), 500);
});

app.notFound((c) => c.json(apiError("NOT_FOUND", "The requested resource was not found."), 404));

app.get("/health", async (c) => {
  await db.execute(sql`select 1`);
  return c.json({ status: "ok", database: "ok" });
});

app.post("/auth/login", requireTrustedOrigin, async (c) => {
  const body: unknown = await c.req.json();
  const input = SignInSchema.safeParse(body);

  if (!input.success) {
    return c.json(
      apiError("VALIDATION_ERROR", "Request validation failed.", input.error.issues),
      400,
    );
  }

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      role: users.role,
    })
    .from(users)
    .where(sql`lower(${users.email}) = ${input.data.email}`)
    .limit(1);
  const passwordMatches = user
    ? await verifyPassword(input.data.password, user.passwordHash)
    : await verifyPassword(input.data.password, await dummyPasswordHash);

  if (!user || !passwordMatches) {
    return c.json(apiError("INVALID_CREDENTIALS", "Email or password is incorrect."), 401);
  }

  const session = await createSession(user.id);
  setSessionCookie(c, session.token, session.expiresAt);

  return c.json(
    AuthUserSchema.parse({
      id: user.id,
      email: user.email,
      role: user.role,
    }),
  );
});

app.post("/auth/logout", requireTrustedOrigin, async (c) => {
  const token = getCookie(c, authCookieName);

  if (token) {
    await revokeSession(token);
  }

  clearSessionCookie(c);
  return c.json({ status: "ok" });
});

app.get("/auth/me", requireSession, (c) =>
  c.json(AuthUserSchema.parse(c.get("authenticatedUser"))),
);

function requireRoles(...allowedRoles: UserRole[]): MiddlewareHandler<AuthEnvironment> {
  return async (c, next) => {
    if (!allowedRoles.includes(c.get("authenticatedUser").role)) {
      return c.json(
        apiError("FORBIDDEN", "You do not have permission to perform this action."),
        403,
      );
    }

    await next();
  };
}

app.get(
  "/properties",
  requireSession,
  requireRoles("owner", "property_manager", "accountant"),
  async (c) => {
    const query = PaginationQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", query.error.issues),
        400,
      );
    }

    const { page, pageSize } = query.data;
    const offset = (page - 1) * pageSize;
    const propertyAccess = propertyAccessCondition(c.get("authenticatedUser"));
    const [data, countRows] = await Promise.all([
      db
        .select()
        .from(properties)
        .where(propertyAccess)
        .orderBy(desc(properties.createdAt), desc(properties.id))
        .limit(pageSize)
        .offset(offset),
      db.select({ totalItems: count() }).from(properties).where(propertyAccess),
    ]);
    const countRow = countRows[0];

    if (!countRow) {
      throw new Error("Properties count query returned no result.");
    }

    const { totalItems } = countRow;
    const response = PropertiesListResponseSchema.parse({
      data: data.map(toPropertyResponse),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pageSize),
      },
    });

    return c.json(response);
  },
);

app.post("/properties", requireTrustedOrigin, requireSession, requireRoles("owner"), async (c) => {
  const body: unknown = await c.req.json();
  const input = CreatePropertySchema.safeParse(body);

  if (!input.success) {
    return c.json(
      apiError("VALIDATION_ERROR", "Request validation failed.", input.error.issues),
      400,
    );
  }

  const [insertedProperty] = await db
    .insert(properties)
    .values({
      ...input.data,
      ownerUserId: c.get("authenticatedUser").id,
    })
    .returning();

  if (!insertedProperty) {
    throw new Error("Property insert returned no result.");
  }

  const property = PropertySchema.parse(toPropertyResponse(insertedProperty));
  return c.json(property, 201);
});

async function findOwnedProperty(propertyId: string, ownerUserId: string) {
  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerUserId, ownerUserId)))
    .limit(1);

  return property;
}

async function findAccessibleProperty(propertyId: string, user: AuthUser) {
  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), propertyAccessCondition(user)))
    .limit(1);

  return property;
}

app.get("/properties/:propertyId/assignments", requireSession, requireRoles("owner"), async (c) => {
  const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

  if (!propertyId.success) {
    return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
  }

  const owner = c.get("authenticatedUser");
  const property = await findOwnedProperty(propertyId.data, owner.id);

  if (!property) {
    return c.json(apiError("NOT_FOUND", "Property not found."), 404);
  }

  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
      role: users.role,
      createdAt: propertyAssignments.createdAt,
    })
    .from(propertyAssignments)
    .innerJoin(users, eq(propertyAssignments.userId, users.id))
    .where(
      and(
        eq(propertyAssignments.propertyId, property.id),
        inArray(users.role, ["property_manager", "accountant"]),
      ),
    )
    .orderBy(users.email);

  return c.json(
    PropertyAssignmentsResponseSchema.parse(
      rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
    ),
  );
});

app.post(
  "/properties/:propertyId/assignments",
  requireTrustedOrigin,
  requireSession,
  requireRoles("owner"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

    if (!propertyId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
    }

    const owner = c.get("authenticatedUser");
    const property = await findOwnedProperty(propertyId.data, owner.id);

    if (!property) {
      return c.json(apiError("NOT_FOUND", "Property not found."), 404);
    }

    const body: unknown = await c.req.json();
    const input = CreatePropertyAssignmentSchema.safeParse(body);

    if (!input.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", input.error.issues),
        400,
      );
    }

    const [user] = await db
      .select({ id: users.id, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.email, input.data.email))
      .limit(1);

    const assignableRole = user ? AssignablePropertyRoleSchema.safeParse(user.role) : null;

    if (!user || !assignableRole?.success) {
      return c.json(
        apiError("ASSIGNABLE_USER_NOT_FOUND", "No property manager or accountant has that email."),
        404,
      );
    }

    const [insertedAssignment] = await db
      .insert(propertyAssignments)
      .values({ propertyId: property.id, userId: user.id })
      .onConflictDoNothing()
      .returning({ createdAt: propertyAssignments.createdAt });

    const createdAt =
      insertedAssignment?.createdAt ??
      (
        await db
          .select({ createdAt: propertyAssignments.createdAt })
          .from(propertyAssignments)
          .where(
            and(
              eq(propertyAssignments.propertyId, property.id),
              eq(propertyAssignments.userId, user.id),
            ),
          )
          .limit(1)
      )[0]?.createdAt;

    if (!createdAt) {
      throw new Error("Property assignment insert returned no result.");
    }

    const assignment = PropertyAssignmentSchema.parse({
      userId: user.id,
      email: user.email,
      role: assignableRole.data,
      createdAt: createdAt.toISOString(),
    });

    return c.json(assignment, insertedAssignment ? 201 : 200);
  },
);

app.delete(
  "/properties/:propertyId/assignments/:userId",
  requireTrustedOrigin,
  requireSession,
  requireRoles("owner"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));
    const userId = UuidSchema.safeParse(c.req.param("userId"));

    if (!propertyId.success || !userId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property and user IDs must be UUIDs."), 400);
    }

    const owner = c.get("authenticatedUser");
    const property = await findOwnedProperty(propertyId.data, owner.id);

    if (!property) {
      return c.json(apiError("NOT_FOUND", "Property not found."), 404);
    }

    const [deletedAssignment] = await db
      .delete(propertyAssignments)
      .where(
        and(
          eq(propertyAssignments.propertyId, property.id),
          eq(propertyAssignments.userId, userId.data),
        ),
      )
      .returning({ userId: propertyAssignments.userId });

    if (!deletedAssignment) {
      return c.json(apiError("NOT_FOUND", "Property assignment not found."), 404);
    }

    return c.body(null, 204);
  },
);

app.get(
  "/properties/:propertyId/units",
  requireSession,
  requireRoles("owner", "property_manager", "accountant"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

    if (!propertyId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
    }

    const user = c.get("authenticatedUser");
    const property = await findAccessibleProperty(propertyId.data, user);

    if (!property) {
      return c.json(apiError("NOT_FOUND", "Property not found."), 404);
    }

    const query = PaginationQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", query.error.issues),
        400,
      );
    }

    const { page, pageSize } = query.data;
    const offset = (page - 1) * pageSize;
    const accessibleUnits = and(eq(units.propertyId, property.id), propertyAccessCondition(user));
    const [data, countRows] = await Promise.all([
      db
        .select({ unit: units })
        .from(units)
        .innerJoin(properties, eq(units.propertyId, properties.id))
        .where(accessibleUnits)
        .orderBy(asc(units.label), asc(units.id))
        .limit(pageSize)
        .offset(offset),
      db
        .select({ totalItems: count() })
        .from(units)
        .innerJoin(properties, eq(units.propertyId, properties.id))
        .where(accessibleUnits),
    ]);
    const countRow = countRows[0];

    if (!countRow) {
      throw new Error("Units count query returned no result.");
    }

    return c.json(
      UnitsListResponseSchema.parse({
        data: data.map(({ unit }) => toUnitResponse(unit)),
        pagination: {
          page,
          pageSize,
          totalItems: countRow.totalItems,
          totalPages: Math.ceil(countRow.totalItems / pageSize),
        },
      }),
    );
  },
);

app.post(
  "/properties/:propertyId/units",
  requireTrustedOrigin,
  requireSession,
  requireRoles("owner", "property_manager"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

    if (!propertyId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
    }

    const body: unknown = await c.req.json();
    const input = CreateUnitSchema.safeParse(body);

    if (!input.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", input.error.issues),
        400,
      );
    }

    const user = c.get("authenticatedUser");
    const accessibleProperty = db
      .select({
        propertyId: properties.id,
        label: sql`${input.data.label}`.as("label"),
      })
      .from(properties)
      .where(and(eq(properties.id, propertyId.data), propertyAccessCondition(user)))
      .limit(1);
    const [insertedUnit] = await db
      .insert(units)
      .select(accessibleProperty)
      .onConflictDoNothing({ target: [units.propertyId, units.label] })
      .returning();

    if (!insertedUnit) {
      const property = await findAccessibleProperty(propertyId.data, user);

      if (!property) {
        return c.json(apiError("NOT_FOUND", "Property not found."), 404);
      }

      return c.json(
        apiError("UNIT_LABEL_CONFLICT", "A unit with that label already exists in this property."),
        409,
      );
    }

    return c.json(UnitSchema.parse(toUnitResponse(insertedUnit)), 201);
  },
);

app.get(
  "/properties/:propertyId/tenants",
  requireSession,
  requireRoles("owner", "property_manager", "accountant"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

    if (!propertyId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
    }

    const user = c.get("authenticatedUser");
    const property = await findAccessibleProperty(propertyId.data, user);

    if (!property) {
      return c.json(apiError("NOT_FOUND", "Property not found."), 404);
    }

    const query = PaginationQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", query.error.issues),
        400,
      );
    }

    const { page, pageSize } = query.data;
    const offset = (page - 1) * pageSize;
    const accessibleTenants = and(
      eq(tenants.propertyId, property.id),
      propertyAccessCondition(user),
    );
    const [data, countRows] = await Promise.all([
      db
        .select({ tenant: tenants })
        .from(tenants)
        .innerJoin(properties, eq(tenants.propertyId, properties.id))
        .where(accessibleTenants)
        .orderBy(asc(tenants.fullName), asc(tenants.id))
        .limit(pageSize)
        .offset(offset),
      db
        .select({ totalItems: count() })
        .from(tenants)
        .innerJoin(properties, eq(tenants.propertyId, properties.id))
        .where(accessibleTenants),
    ]);
    const countRow = countRows[0];

    if (!countRow) {
      throw new Error("Tenants count query returned no result.");
    }

    return c.json(
      TenantsListResponseSchema.parse({
        data: data.map(({ tenant }) => toTenantResponse(tenant)),
        pagination: {
          page,
          pageSize,
          totalItems: countRow.totalItems,
          totalPages: Math.ceil(countRow.totalItems / pageSize),
        },
      }),
    );
  },
);

app.post(
  "/properties/:propertyId/tenants",
  requireTrustedOrigin,
  requireSession,
  requireRoles("owner", "property_manager"),
  async (c) => {
    const propertyId = UuidSchema.safeParse(c.req.param("propertyId"));

    if (!propertyId.success) {
      return c.json(apiError("VALIDATION_ERROR", "Property ID must be a UUID."), 400);
    }

    const body: unknown = await c.req.json();
    const input = CreateTenantSchema.safeParse(body);

    if (!input.success) {
      return c.json(
        apiError("VALIDATION_ERROR", "Request validation failed.", input.error.issues),
        400,
      );
    }

    const user = c.get("authenticatedUser");
    const accessibleProperty = db
      .select({
        propertyId: properties.id,
        fullName: sql`${input.data.fullName}`.as("full_name"),
        phone: input.data.phone ? sql`${input.data.phone}`.as("phone") : sql`null`.as("phone"),
      })
      .from(properties)
      .where(and(eq(properties.id, propertyId.data), propertyAccessCondition(user)))
      .limit(1);
    const [insertedTenant] = await db.insert(tenants).select(accessibleProperty).returning();

    if (!insertedTenant) {
      const property = await findAccessibleProperty(propertyId.data, user);

      if (!property) {
        return c.json(apiError("NOT_FOUND", "Property not found."), 404);
      }

      throw new Error("Tenant insert returned no result.");
    }

    return c.json(TenantSchema.parse(toTenantResponse(insertedTenant)), 201);
  },
);

serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});
