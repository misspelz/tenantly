"use client";

import {
  CreateUnitSchema,
  UnitsListResponseSchema,
  UnitSchema,
  type Unit,
  type UnitsListResponse,
} from "@tenantly/contracts";
import { Button, Input } from "@tenantly/ui/components";
import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";

import { apiBaseUrl } from "../lib/api";

const pageSize = 20;

interface PropertyUnitsProps {
  propertyId: string;
  propertyName: string;
  canManageUnits: boolean;
}

export function PropertyUnits({ propertyId, propertyName, canManageUnits }: PropertyUnitsProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [units, setUnits] = useState<Unit[]>([]);
  const [pagination, setPagination] = useState<UnitsListResponse["pagination"] | null>(null);
  const [page, setPage] = useState(1);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function loadUnits(nextPage: number) {
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch(
        `${apiBaseUrl}/properties/${propertyId}/units?page=${nextPage}&pageSize=${pageSize}`,
        { credentials: "include" },
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load units for this property.");
      }

      const result = UnitsListResponseSchema.safeParse(await response.json());

      if (!result.success) {
        throw new Error("The API returned an invalid units response.");
      }

      setUnits(result.data.data);
      setPagination(result.data.pagination);
      setPage(nextPage);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load property units.");
    } finally {
      setIsLoading(false);
    }
  }

  async function toggleUnits() {
    setSuccess(null);

    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
    await loadUnits(1);
  }

  async function handleCreateUnit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const input = CreateUnitSchema.safeParse({ label });

    if (!input.success) {
      setError("Enter a unit label of 1 to 80 characters.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties/${propertyId}/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input.data),
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 409) {
        throw new Error("That unit label is already used in this property.");
      }

      if (!response.ok) {
        throw new Error("Could not add this unit.");
      }

      const created: unknown = await response.json();
      const result = UnitSchema.safeParse(created);

      if (!result.success) {
        throw new Error("The API returned an invalid unit.");
      }

      setLabel("");
      setSuccess(`${result.data.label} has been added to ${propertyName}.`);
      await loadUnits(1);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not add this unit.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="border-t border-border px-4 py-3 sm:px-5">
      <Button
        aria-controls={`units-${propertyId}`}
        aria-expanded={isOpen}
        disabled={isLoading || isSaving}
        onClick={() => void toggleUnits()}
        size="small"
        variant="outline"
      >
        {isOpen ? "Close units" : "View units"}
      </Button>
      <section
        aria-label={`Units at ${propertyName}`}
        className="pt-4"
        hidden={!isOpen}
        id={`units-${propertyId}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-lg">Unit register</h4>
          <p className="text-xs text-muted-foreground">
            {pagination?.totalItems ?? 0} {pagination?.totalItems === 1 ? "unit" : "units"}
          </p>
        </div>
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
            Loading units...
          </p>
        ) : units.length > 0 ? (
          <ul className="mt-3 divide-y divide-border">
            {units.map((unit) => (
              <li className="py-2 text-sm font-medium" key={unit.id}>
                {unit.label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No units recorded for this property yet.
          </p>
        )}
        {canManageUnits ? (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              void handleCreateUnit(event);
            }}
          >
            <label className="sr-only" htmlFor={`unit-label-${propertyId}`}>
              Unit label
            </label>
            <Input
              autoComplete="off"
              disabled={isLoading || isSaving}
              id={`unit-label-${propertyId}`}
              maxLength={80}
              onChange={(event) => {
                setLabel(event.currentTarget.value);
              }}
              placeholder="e.g. Flat 1"
              required
              value={label}
            />
            <Button disabled={isLoading || isSaving} size="small" type="submit">
              {isSaving ? "Saving..." : "Add unit"}
            </Button>
          </form>
        ) : null}
        {pagination && pagination.totalPages > 1 ? (
          <nav
            aria-label={`Unit pages for ${propertyName}`}
            className="mt-3 flex items-center justify-between gap-3"
          >
            <p className="text-xs text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={page <= 1 || isLoading}
                onClick={() => void loadUnits(page - 1)}
                size="small"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={page >= pagination.totalPages || isLoading}
                onClick={() => void loadUnits(page + 1)}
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
