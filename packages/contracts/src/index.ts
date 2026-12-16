import { z } from "zod";

export const UserRoleSchema = z.enum(["owner", "property_manager", "accountant"]);
export const UuidSchema = z.uuid();

export const SignInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(1024),
});

export const AuthUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  role: UserRoleSchema,
});

export const CreatePropertySchema = z.object({
  name: z.string().trim().min(1),
  address: z.string().trim().min(1),
});

export const PropertySchema = CreatePropertySchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const CreateUnitSchema = z.object({
  label: z.string().trim().min(1).max(80),
});

export const UnitSchema = CreateUnitSchema.extend({
  id: z.uuid(),
  propertyId: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const CreateTenantSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(1).max(32).optional(),
});

export const TenantSchema = z.object({
  id: z.uuid(),
  propertyId: z.uuid(),
  fullName: z.string().min(1).max(120),
  phone: z.string().max(32).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const CreatePropertyAssignmentSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});

export const AssignablePropertyRoleSchema = z.enum(["property_manager", "accountant"]);

export const PropertyAssignmentSchema = z.object({
  userId: z.uuid(),
  email: z.email(),
  role: AssignablePropertyRoleSchema,
  createdAt: z.iso.datetime(),
});

export const PropertyAssignmentsResponseSchema = z.array(PropertyAssignmentSchema);

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const PaginationMetadataSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export const UnitsListResponseSchema = z.object({
  data: z.array(UnitSchema),
  pagination: PaginationMetadataSchema,
});

export const TenantsListResponseSchema = z.object({
  data: z.array(TenantSchema),
  pagination: PaginationMetadataSchema,
});

export const PropertiesListResponseSchema = z.object({
  data: z.array(PropertySchema),
  pagination: PaginationMetadataSchema,
});

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.array(z.unknown()).optional(),
  }),
});

export type CreateProperty = z.infer<typeof CreatePropertySchema>;
export type UserRole = z.infer<typeof UserRoleSchema>;
export type Uuid = z.infer<typeof UuidSchema>;
export type SignIn = z.infer<typeof SignInSchema>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export type Property = z.infer<typeof PropertySchema>;
export type CreateUnit = z.infer<typeof CreateUnitSchema>;
export type Unit = z.infer<typeof UnitSchema>;
export type CreateTenant = z.infer<typeof CreateTenantSchema>;
export type Tenant = z.infer<typeof TenantSchema>;
export type CreatePropertyAssignment = z.infer<typeof CreatePropertyAssignmentSchema>;
export type AssignablePropertyRole = z.infer<typeof AssignablePropertyRoleSchema>;
export type PropertyAssignment = z.infer<typeof PropertyAssignmentSchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type PaginationMetadata = z.infer<typeof PaginationMetadataSchema>;
export type PropertiesListResponse = z.infer<typeof PropertiesListResponseSchema>;
export type UnitsListResponse = z.infer<typeof UnitsListResponseSchema>;
export type TenantsListResponse = z.infer<typeof TenantsListResponseSchema>;
export type PropertyAssignmentsResponse = z.infer<typeof PropertyAssignmentsResponseSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
