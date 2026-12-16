"use client";

import {
  CreateTenantSchema,
  TenantSchema,
  TenantsListResponseSchema,
  type Tenant,
  type TenantsListResponse,
} from "@tenantly/contracts";
import { Button, Input } from "@tenantly/ui/components";
import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";

import { apiBaseUrl } from "../lib/api";

const pageSize = 20;

interface PropertyTenantsProps {
  propertyId: string;
  propertyName: string;
  canManageTenants: boolean;
}

export function PropertyTenants({
  propertyId,
  propertyName,
  canManageTenants,
}: PropertyTenantsProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [pagination, setPagination] = useState<TenantsListResponse["pagination"] | null>(null);
  const [page, setPage] = useState(1);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function loadTenants(nextPage: number) {
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch(
        `${apiBaseUrl}/properties/${propertyId}/tenants?page=${nextPage}&pageSize=${pageSize}`,
        { credentials: "include" },
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load tenant contacts for this property.");
      }

      const result = TenantsListResponseSchema.safeParse(await response.json());

      if (!result.success) {
        throw new Error("The API returned an invalid tenants response.");
      }

      setTenants(result.data.data);
      setPagination(result.data.pagination);
      setPage(nextPage);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Could not load property tenant contacts.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function toggleTenants() {
    setSuccess(null);

    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
    await loadTenants(1);
  }

  async function handleCreateTenant(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const input = CreateTenantSchema.safeParse({
      fullName,
      ...(phone.trim() ? { phone } : {}),
    });

    if (!input.success) {
      setError("Enter a tenant name and, if provided, a valid phone number.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties/${propertyId}/tenants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input.data),
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not add this tenant contact.");
      }

      const created: unknown = await response.json();
      const result = TenantSchema.safeParse(created);

      if (!result.success) {
        throw new Error("The API returned an invalid tenant.");
      }

      setFullName("");
      setPhone("");
      setSuccess(`${result.data.fullName} has been added to ${propertyName}.`);
      await loadTenants(1);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not add this tenant contact.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="border-t border-border px-4 py-3 sm:px-5">
      <Button
        aria-controls={`tenants-${propertyId}`}
        aria-expanded={isOpen}
        disabled={isLoading || isSaving}
        onClick={() => void toggleTenants()}
        size="small"
        variant="outline"
      >
        {isOpen ? "Close tenants" : "Tenant contacts"}
      </Button>
      <section
        aria-label={`Tenant contacts at ${propertyName}`}
        className="pt-4"
        hidden={!isOpen}
        id={`tenants-${propertyId}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-lg">Tenant contacts</h4>
          <p className="text-xs text-muted-foreground">
            {pagination?.totalItems ?? 0} {pagination?.totalItems === 1 ? "contact" : "contacts"}
          </p>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Contact records only; unit occupancy is recorded with leases.
        </p>
        {error ? (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-3 text-sm text-primary" role="status">
            {success}
          </p>
        ) : null}
        {isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground" role="status">
            Loading tenant contacts...
          </p>
        ) : tenants.length > 0 ? (
          <ul className="mt-3 divide-y divide-border">
            {tenants.map((tenant) => (
              <li className="py-2" key={tenant.id}>
                <p className="text-sm font-medium">{tenant.fullName}</p>
                {tenant.phone ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">{tenant.phone}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No tenant contacts recorded for this property yet.
          </p>
        )}
        {canManageTenants ? (
          <form
            className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            onSubmit={(event) => {
              void handleCreateTenant(event);
            }}
          >
            <label className="sr-only" htmlFor={`tenant-name-${propertyId}`}>
              Tenant full name
            </label>
            <Input
              autoComplete="name"
              disabled={isLoading || isSaving}
              id={`tenant-name-${propertyId}`}
              maxLength={120}
              onChange={(event) => {
                setFullName(event.currentTarget.value);
              }}
              placeholder="Full name"
              required
              value={fullName}
            />
            <label className="sr-only" htmlFor={`tenant-phone-${propertyId}`}>
              Tenant phone number (optional)
            </label>
            <Input
              autoComplete="tel"
              disabled={isLoading || isSaving}
              id={`tenant-phone-${propertyId}`}
              maxLength={32}
              onChange={(event) => {
                setPhone(event.currentTarget.value);
              }}
              placeholder="Phone (optional)"
              type="tel"
              value={phone}
            />
            <Button disabled={isLoading || isSaving} size="small" type="submit">
              {isSaving ? "Saving..." : "Add contact"}
            </Button>
          </form>
        ) : null}
        {pagination && pagination.totalPages > 1 ? (
          <nav
            aria-label={`Tenant contact pages for ${propertyName}`}
            className="mt-3 flex items-center justify-between gap-3"
          >
            <p className="text-xs text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={page <= 1 || isLoading}
                onClick={() => void loadTenants(page - 1)}
                size="small"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={page >= pagination.totalPages || isLoading}
                onClick={() => void loadTenants(page + 1)}
                size="small"
                variant="outline"
              >
                Next
              </Button>
            </div>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
