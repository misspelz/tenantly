"use client";

import {
  AuthUserSchema,
  CreatePropertyAssignmentSchema,
  CreatePropertySchema,
  PropertyAssignmentSchema,
  PropertyAssignmentsResponseSchema,
  PropertySchema,
  PropertiesListResponseSchema,
  type AuthUser,
  type PaginationMetadata,
  type PropertyAssignment,
  type Property,
} from "@tenantly/contracts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@tenantly/ui/components";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";

import { apiBaseUrl } from "../lib/api";
import { PropertyUnits } from "./property-units";
import { PropertyTenants } from "./property-tenants";

const pageSize = 20;

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<PaginationMetadata | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [assignmentPropertyId, setAssignmentPropertyId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<PropertyAssignment[]>([]);
  const [assignmentEmail, setAssignmentEmail] = useState("");
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [isAssignmentsLoading, setIsAssignmentsLoading] = useState(false);
  const [isAssignmentSaving, setIsAssignmentSaving] = useState(false);
  const createPropertyButtonRef = useRef<HTMLButtonElement>(null);
  const propertyNameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);

      try {
        const sessionResponse = await fetch(`${apiBaseUrl}/auth/me`, {
          credentials: "include",
        });

        if (sessionResponse.status === 401) {
          router.replace("/login");
          return;
        }

        if (!sessionResponse.ok) {
          throw new Error("Could not load your account.");
        }

        const session = AuthUserSchema.safeParse(await sessionResponse.json());

        if (!session.success) {
          throw new Error("The API returned an invalid account response.");
        }

        const propertiesResponse = await fetch(
          `${apiBaseUrl}/properties?page=${page}&pageSize=${pageSize}`,
          { credentials: "include" },
        );

        if (!propertiesResponse.ok) {
          throw new Error("Could not load properties.");
        }

        const propertyList = PropertiesListResponseSchema.safeParse(
          await propertiesResponse.json(),
        );

        if (!propertyList.success) {
          throw new Error("The API returned an invalid properties response.");
        }

        if (active) {
          setUser(session.data);
          setProperties(propertyList.data.data);
          setPagination(propertyList.data.pagination);
          setError(null);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load the dashboard.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [page, router]);

  useEffect(() => {
    if (isCreateFormOpen) {
      propertyNameInputRef.current?.focus();
    }
  }, [isCreateFormOpen]);

  const visibleProperties = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("en-GB");

    if (!query) {
      return properties;
    }

    return properties.filter((property) =>
      `${property.name} ${property.address}`.toLocaleLowerCase("en-GB").includes(query),
    );
  }, [properties, search]);

  async function handleCreateProperty(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const input = CreatePropertySchema.safeParse({
      name: formData.get("name"),
      address: formData.get("address"),
    });

    if (!input.success) {
      setError("Enter a property name and address.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties`, {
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
        throw new Error("Could not create the property.");
      }

      const created: unknown = await response.json();
      const newProperty = PropertySchema.safeParse(created);

      if (!newProperty.success) {
        throw new Error("The API returned an invalid property response.");
      }

      if (page === 1) {
        setProperties((current) => [newProperty.data, ...current].slice(0, pageSize));
        setPagination((current) => {
          if (!current) {
            return current;
          }

          const totalItems = current.totalItems + 1;
          return {
            ...current,
            totalItems,
            totalPages: Math.ceil(totalItems / current.pageSize),
          };
        });
      } else {
        setPage(1);
      }

      setSearch("");
      setIsCreateFormOpen(false);
      setSuccessMessage(`${newProperty.data.name} has been added to your register.`);
      createPropertyButtonRef.current?.focus();
      form.reset();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not create the property.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    setError(null);

    try {
      const response = await fetch(`${apiBaseUrl}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Could not sign out. Please try again.");
      }

      router.replace("/login");
      router.refresh();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  async function togglePropertyAssignments(propertyId: string) {
    setAssignmentError(null);

    if (assignmentPropertyId === propertyId) {
      setAssignmentPropertyId(null);
      return;
    }

    setAssignmentPropertyId(propertyId);
    setAssignments([]);
    setIsAssignmentsLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties/${propertyId}/assignments`, {
        credentials: "include",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load property access.");
      }

      const result = PropertyAssignmentsResponseSchema.safeParse(await response.json());

      if (!result.success) {
        throw new Error("The API returned an invalid assignment list.");
      }

      setAssignments(result.data);
    } catch (loadError) {
      setAssignmentError(
        loadError instanceof Error ? loadError.message : "Could not load property access.",
      );
    } finally {
      setIsAssignmentsLoading(false);
    }
  }

  async function handleAssignUser(event: SyntheticEvent<HTMLFormElement>, propertyId: string) {
    event.preventDefault();
    setAssignmentError(null);

    const input = CreatePropertyAssignmentSchema.safeParse({ email: assignmentEmail });

    if (!input.success) {
      setAssignmentError("Enter a valid email address for an existing team member.");
      return;
    }

    setIsAssignmentSaving(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties/${propertyId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input.data),
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 404) {
        throw new Error("No property manager or accountant has that email.");
      }

      if (!response.ok) {
        throw new Error("Could not assign that team member.");
      }

      const result = PropertyAssignmentSchema.safeParse(await response.json());

      if (!result.success) {
        throw new Error("The API returned an invalid property assignment.");
      }

      setAssignments((current) => [
        ...current.filter((assignment) => assignment.userId !== result.data.userId),
        result.data,
      ]);
      setAssignmentEmail("");
      setSuccessMessage(`${result.data.email} can now access this property.`);
    } catch (saveError) {
      setAssignmentError(
        saveError instanceof Error ? saveError.message : "Could not assign that team member.",
      );
    } finally {
      setIsAssignmentSaving(false);
    }
  }

  async function handleRemoveAssignment(propertyId: string, userId: string) {
    setAssignmentError(null);
    setIsAssignmentSaving(true);

    try {
      const response = await fetch(`${apiBaseUrl}/properties/${propertyId}/assignments/${userId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not remove this team member's access.");
      }

      setAssignments((current) => current.filter((assignment) => assignment.userId !== userId));
      setSuccessMessage("Property access has been removed.");
    } catch (removeError) {
      setAssignmentError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove this team member's access.",
      );
    } finally {
      setIsAssignmentSaving(false);
    }
  }

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        className="grid min-h-screen place-items-center bg-background px-6 text-foreground"
      >
        <div className="max-w-sm text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Tenantly</p>
          <h1 className="mt-4 font-display text-3xl">Opening your portfolio</h1>
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            Gathering your property register.
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>We could not open your workspace</CardTitle>
            <CardDescription>
              {error ?? "Your session may have ended. Sign in again to continue."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => {
                router.replace("/login");
              }}
            >
              Go to sign in
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const canCreateProperties = user.role === "owner";

  return (
    <div className="min-h-screen bg-background text-foreground md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-primary-foreground/15 bg-primary px-5 py-5 text-primary-foreground md:sticky md:top-0 md:h-screen md:border-b-0 md:px-6 md:py-7">
        <Link aria-label="Tenantly portfolio home" className="flex items-center gap-3" href="/">
          <span
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-xl border border-primary-foreground/25 font-display text-xl"
          >
            T
          </span>
          <div>
            <p className="font-display text-xl leading-none">Tenantly</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-primary-foreground/65">
              Property journal
            </p>
          </div>
        </Link>

        <div className="mt-8 md:mt-14">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-foreground/55">
            Workspace
          </p>
          <nav aria-label="Primary navigation">
            <Link
              aria-current="page"
              className="flex min-h-11 items-center gap-3 rounded-lg bg-primary-foreground/10 px-3 text-sm font-medium"
              href="/"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              Portfolio
            </Link>
          </nav>
        </div>

        <div className="mt-auto hidden border-t border-primary-foreground/15 pt-5 text-sm leading-6 text-primary-foreground/70 md:block">
          <p className="font-display text-lg text-primary-foreground">Well-kept records.</p>
          <p className="mt-1">A calmer way to care for the places people call home.</p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card/70 px-5 sm:px-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Portfolio{" "}
            <span aria-hidden="true" className="mx-2 text-accent">
              /
            </span>{" "}
            Register
          </p>
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-sm font-medium">{user.email}</p>
              <p className="text-xs capitalize text-muted-foreground">
                {user.role.replaceAll("_", " ")}
              </p>
            </div>
            <Button onClick={() => void handleSignOut()} size="small" variant="outline">
              Sign out
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-11">
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-12">
            <div className="min-w-0">
              <section aria-labelledby="portfolio-title">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                  Your portfolio
                </p>
                <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                  <div className="max-w-2xl">
                    <h1
                      className="font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl"
                      id="portfolio-title"
                    >
                      Every property, thoughtfully in view.
                    </h1>
                    <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                      Keep the places you care for organised, starting with a clear property
                      register.
                    </p>
                  </div>
                  {canCreateProperties ? (
                    <Button
                      aria-controls="create-property-form"
                      aria-expanded={isCreateFormOpen}
                      onClick={() => {
                        setIsCreateFormOpen((isOpen) => !isOpen);
                      }}
                      disabled={isSaving}
                      ref={createPropertyButtonRef}
                      variant="accent"
                    >
                      {isCreateFormOpen ? "Close form" : "Add a property"}
                    </Button>
                  ) : null}
                </div>
              </section>

              {error ? (
                <p
                  className="mt-6 rounded-lg border border-destructive/35 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
              {successMessage ? (
                <p className="mt-4 text-sm text-primary" role="status">
                  {successMessage}
                </p>
              ) : null}

              {canCreateProperties ? (
                <div hidden={!isCreateFormOpen} id="create-property-form">
                  <Card className="mt-8">
                    <CardHeader>
                      <CardTitle>Add to your register</CardTitle>
                      <CardDescription>
                        Start with the property name and its full address.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form
                        className="grid gap-4 sm:grid-cols-2"
                        onSubmit={(event) => {
                          void handleCreateProperty(event);
                        }}
                      >
                        <div className="grid gap-2">
                          <label className="text-sm font-medium" htmlFor="property-name">
                            Property name
                          </label>
                          <Input
                            autoComplete="off"
                            id="property-name"
                            name="name"
                            ref={propertyNameInputRef}
                            required
                          />
                        </div>
                        <div className="grid gap-2">
                          <label className="text-sm font-medium" htmlFor="property-address">
                            Full address
                          </label>
                          <Input
                            autoComplete="street-address"
                            id="property-address"
                            name="address"
                            required
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                          <Button disabled={isSaving} type="submit">
                            {isSaving ? "Saving property..." : "Save property"}
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            You can add units and tenants after saving.
                          </p>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              ) : null}

              <section aria-labelledby="property-register-title" className="mt-10">
                <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2
                        className="font-display text-2xl tracking-tight"
                        id="property-register-title"
                      >
                        Property register
                      </h2>
                      <Badge variant="muted">{pagination?.totalItems ?? properties.length}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {user.role === "owner"
                        ? "Places in your portfolio"
                        : "Properties assigned to you"}
                    </p>
                  </div>
                  {properties.length > 0 ? (
                    <div className="w-full sm:max-w-xs">
                      <label className="sr-only" htmlFor="property-search">
                        Search properties on this page
                      </label>
                      <Input
                        autoComplete="off"
                        id="property-search"
                        onChange={(event) => {
                          setSearch(event.currentTarget.value);
                        }}
                        placeholder="Search this page"
                        type="search"
                        value={search}
                      />
                    </div>
                  ) : null}
                </div>

                {properties.length === 0 ? (
                  <Card className="mt-5 border-dashed shadow-none">
                    <CardContent className="px-6 py-10 text-center sm:px-10">
                      <div
                        aria-hidden="true"
                        className="mx-auto grid size-14 place-items-center rounded-full bg-secondary font-display text-2xl text-secondary-foreground"
                      >
                        T
                      </div>
                      <h3 className="mt-5 font-display text-2xl">
                        {canCreateProperties ? "A clear page to begin." : "Nothing assigned yet."}
                      </h3>
                      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        {canCreateProperties
                          ? "Add your first property to create a home for its units, tenants and records."
                          : "When a property is assigned to you, it will appear here."}
                      </p>
                      {canCreateProperties ? (
                        <Button
                          className="mt-5"
                          onClick={() => {
                            setIsCreateFormOpen(true);
                          }}
                          variant="accent"
                        >
                          Add your first property
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                ) : visibleProperties.length > 0 ? (
                  <ul className="mt-5 space-y-3">
                    {visibleProperties.map((property, index) => (
                      <li key={property.id}>
                        <Card className="overflow-hidden transition-colors hover:border-primary/35">
                          <article className="grid gap-4 p-4 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:items-center sm:p-5">
                            <div
                              aria-hidden="true"
                              className="grid size-12 place-items-center rounded-xl bg-secondary font-display text-xl text-secondary-foreground"
                            >
                              {property.name.slice(0, 1).toLocaleUpperCase("en-GB")}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                                Property{" "}
                                {String((page - 1) * pageSize + index + 1).padStart(2, "0")}
                              </p>
                              <h3 className="mt-1 truncate font-display text-xl leading-snug">
                                {property.name}
                              </h3>
                              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                                {property.address}
                              </p>
                            </div>
                            {canCreateProperties ? (
                              <Button
                                aria-controls={`property-access-${property.id}`}
                                aria-expanded={assignmentPropertyId === property.id}
                                disabled={isAssignmentSaving || isAssignmentsLoading}
                                onClick={() => void togglePropertyAssignments(property.id)}
                                size="small"
                                variant="outline"
                              >
                                {assignmentPropertyId === property.id
                                  ? "Close access"
                                  : "Manage access"}
                              </Button>
                            ) : null}
                          </article>
                          {canCreateProperties ? (
                            <section
                              aria-label={`Manage access for ${property.name}`}
                              className="border-t border-border bg-secondary/30 px-4 py-4 sm:px-5"
                              hidden={assignmentPropertyId !== property.id}
                              id={`property-access-${property.id}`}
                            >
                              <h4 className="text-sm font-semibold">Property access</h4>
                              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                                Assign an existing property manager or accountant by email.
                              </p>
                              {assignmentError ? (
                                <p className="mt-3 text-sm text-destructive" role="alert">
                                  {assignmentError}
                                </p>
                              ) : null}
                              {isAssignmentsLoading ? (
                                <p className="mt-3 text-sm text-muted-foreground" role="status">
                                  Loading assigned team members...
                                </p>
                              ) : assignments.length > 0 ? (
                                <ul className="mt-3 divide-y divide-border">
                                  {assignments.map((assignment) => (
                                    <li
                                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                                      key={assignment.userId}
                                    >
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                          {assignment.email}
                                        </p>
                                        <p className="text-xs capitalize text-muted-foreground">
                                          {assignment.role.replaceAll("_", " ")}
                                        </p>
                                      </div>
                                      <Button
                                        disabled={isAssignmentSaving}
                                        onClick={() =>
                                          void handleRemoveAssignment(
                                            property.id,
                                            assignment.userId,
                                          )
                                        }
                                        size="small"
                                        variant="outline"
                                      >
                                        Remove
                                      </Button>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-3 text-sm text-muted-foreground">
                                  No team members have access yet.
                                </p>
                              )}
                              <form
                                className="mt-4 flex flex-col gap-2 sm:flex-row"
                                onSubmit={(event) => {
                                  void handleAssignUser(event, property.id);
                                }}
                              >
                                <label
                                  className="sr-only"
                                  htmlFor={`assignment-email-${property.id}`}
                                >
                                  Team member email
                                </label>
                                <Input
                                  autoComplete="email"
                                  disabled={isAssignmentsLoading || isAssignmentSaving}
                                  id={`assignment-email-${property.id}`}
                                  onChange={(event) => {
                                    setAssignmentEmail(event.currentTarget.value);
                                  }}
                                  placeholder="name@example.com"
                                  type="email"
                                  value={assignmentEmail}
                                />
                                <Button
                                  disabled={isAssignmentsLoading || isAssignmentSaving}
                                  size="small"
                                  type="submit"
                                >
                                  {isAssignmentSaving ? "Saving..." : "Assign"}
                                </Button>
                              </form>
                            </section>
                          ) : null}
                          <PropertyUnits
                            canManageUnits={
                              user.role === "owner" || user.role === "property_manager"
                            }
                            propertyId={property.id}
                            propertyName={property.name}
                          />
                          <PropertyTenants
                            canManageTenants={
                              user.role === "owner" || user.role === "property_manager"
                            }
                            propertyId={property.id}
                            propertyName={property.name}
                          />
                        </Card>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Card className="mt-5 border-dashed shadow-none">
                    <CardContent className="px-6 py-8 text-center">
                      <h3 className="font-display text-xl">No match on this page</h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Try another name or address, or clear your search.
                      </p>
                      <Button
                        className="mt-4"
                        onClick={() => {
                          setSearch("");
                        }}
                        size="small"
                        variant="outline"
                      >
                        Clear search
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {pagination && pagination.totalPages > 1 ? (
                  <nav
                    aria-label="Property pages"
                    className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4"
                  >
                    <p className="text-sm text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        disabled={pagination.page <= 1 || isLoading}
                        onClick={() => {
                          setPage((current) => Math.max(1, current - 1));
                        }}
                        size="small"
                        variant="outline"
                      >
                        Previous
                      </Button>
                      <Button
                        disabled={pagination.page >= pagination.totalPages || isLoading}
                        onClick={() => {
                          setPage((current) => Math.min(pagination.totalPages, current + 1));
                        }}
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

            <aside aria-label="Portfolio guidance" className="xl:pt-1">
              <Card className="overflow-hidden">
                <div aria-hidden="true" className="h-1.5 bg-accent" />
                <CardHeader>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                    A useful rhythm
                  </p>
                  <CardTitle>Start with the place.</CardTitle>
                  <CardDescription>Build a reliable record one step at a time.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-4">
                    {[
                      ["01", "Add a property", "Give its record a clear name and address."],
                      [
                        "02",
                        "Record its units",
                        "Keep each apartment or space under its property.",
                      ],
                      ["03", "Connect tenants", "Link people to the place they call home."],
                    ].map(([number, title, description]) => (
                      <li className="flex gap-3" key={number}>
                        <span
                          aria-hidden="true"
                          className="grid size-7 shrink-0 place-items-center rounded-full border border-border font-mono text-[10px] text-muted-foreground"
                        >
                          {number}
                        </span>
                        <div>
                          <h3 className="text-sm font-medium">{title}</h3>
                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
