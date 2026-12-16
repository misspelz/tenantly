import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./components/badge";
import { Button } from "./components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/card";
import { Input } from "./components/input";

function PropertyJournalPreview() {
  return (
    <main className="min-h-screen bg-background p-6 text-foreground sm:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 place-items-center rounded-xl bg-primary font-display text-xl text-primary-foreground"
            >
              T
            </span>
            <div>
              <p className="font-display text-xl leading-none">Tenantly</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Property journal
              </p>
            </div>
          </div>
          <Badge variant="muted">Design foundation</Badge>
        </header>

        <div className="grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-16">
          <section>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
              A considered workspace
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
              Every property, thoughtfully in view.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
              Warm materials, clear records and useful actions make everyday property work feel less
              like administration.
            </p>

            <Card className="mt-8 max-w-2xl">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>Sample property</CardTitle>
                    <CardDescription className="mt-1">Victoria Island, Lagos</CardDescription>
                  </div>
                  <Badge variant="outline">Property record</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row">
                <label className="sr-only" htmlFor="storybook-property-search">
                  Search the property register
                </label>
                <Input
                  id="storybook-property-search"
                  placeholder="Search a name or address"
                  type="search"
                />
                <Button className="shrink-0" variant="accent">
                  Add a property
                </Button>
              </CardContent>
            </Card>
          </section>

          <aside className="self-end">
            <Card className="overflow-hidden">
              <div aria-hidden="true" className="h-1.5 bg-accent" />
              <CardHeader>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Design principle
                </p>
                <CardTitle>Quietly distinctive.</CardTitle>
                <CardDescription>
                  The journal-inspired palette gives the data character without competing with it.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" variant="outline">
                  A clear action, never a guess
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}

const meta = {
  title: "Foundation/Property journal",
  component: PropertyJournalPreview,
} satisfies Meta<typeof PropertyJournalPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preview: Story = {};
