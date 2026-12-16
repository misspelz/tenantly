import type { Metadata } from "next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@tenantly/ui/components";
import Link from "next/link";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Sign in | Tenantly Admin",
};

export default function SignInPage() {
  return (
    <main className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,1.1fr)_minmax(24rem,0.9fr)]">
      <section className="relative hidden overflow-hidden bg-primary px-12 py-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-28 -top-32 size-96 rounded-full border border-primary-foreground/10" />
        <div className="absolute -right-12 -top-16 size-64 rounded-full border border-primary-foreground/10" />
        <Link aria-label="Tenantly home" className="relative flex items-center gap-3" href="/">
          <span
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-xl border border-primary-foreground/25 font-display text-xl"
          >
            T
          </span>
          <span className="font-display text-xl">Tenantly</span>
        </Link>
        <div className="relative max-w-2xl pb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-foreground/65">
            Property journal
          </p>
          <p className="mt-5 font-display text-5xl leading-[1.05] xl:text-6xl">
            A clearer record for every place you care for.
          </p>
          <p className="mt-5 max-w-lg text-base leading-7 text-primary-foreground/75">
            Bring properties, units and the people who live in them into one considered workspace.
          </p>
        </div>
        <p className="relative text-xs uppercase tracking-[0.16em] text-primary-foreground/55">
          Built for the people behind every address.
        </p>
      </section>

      <section className="grid min-h-screen place-items-center px-5 py-10 sm:px-8">
        <Card className="w-full max-w-md">
          <CardHeader className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Welcome back
            </p>
            <CardTitle className="mt-2 text-3xl">Sign in to Tenantly</CardTitle>
            <CardDescription>
              Use your account details to continue to your property workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">
            <SignInForm />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
