"use client";

import { SignInSchema } from "@tenantly/contracts";
import { Button, Input } from "@tenantly/ui/components";
import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";

import { apiBaseUrl } from "../../lib/api";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const input = SignInSchema.safeParse({ email, password });

    if (!input.success) {
      setError("Enter a valid email address and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${apiBaseUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input.data),
      });

      if (!response.ok) {
        setError(
          response.status === 401
            ? "Email or password is incorrect."
            : "Sign-in failed. Please try again.",
        );
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Could not reach the API. Check that the API is running and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="email">
          Email address
        </label>
        <Input
          autoComplete="email"
          id="email"
          name="email"
          onChange={(event) => {
            setEmail(event.target.value);
          }}
          required
          type="email"
          value={email}
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="password">
          Password
        </label>
        <Input
          autoComplete="current-password"
          id="password"
          name="password"
          onChange={(event) => {
            setPassword(event.target.value);
          }}
          required
          type="password"
          value={password}
        />
      </div>
      {error ? (
        <p
          className="rounded-lg border border-destructive/35 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <Button className="w-full" disabled={isSubmitting} type="submit" variant="accent">
        {isSubmitting ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
