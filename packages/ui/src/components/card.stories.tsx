import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { Button } from "./button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./card";

function PropertyCardPreview() {
  return (
    <Card className="max-w-md">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Sample property</CardTitle>
            <CardDescription className="mt-1">Victoria Island, Lagos</CardDescription>
          </div>
          <Badge variant="muted">Property</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex items-center justify-between border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">Property details are kept together here.</p>
        <Button size="small" variant="outline">
          View
        </Button>
      </CardContent>
    </Card>
  );
}

const meta = {
  title: "Components/Card",
  component: PropertyCardPreview,
} satisfies Meta<typeof PropertyCardPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PropertyCard: Story = {};
