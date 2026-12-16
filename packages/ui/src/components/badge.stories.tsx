import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";

const meta = {
  title: "Components/Badge",
  component: Badge,
  args: {
    children: "Property manager",
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "muted", "accent", "outline"],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Muted: Story = { args: { variant: "muted", children: "Draft" } };
export const Accent: Story = { args: { variant: "accent", children: "Needs attention" } };
export const Outline: Story = { args: { variant: "outline", children: "Archived" } };
