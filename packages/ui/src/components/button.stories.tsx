import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";

const meta = {
  title: "Components/Button",
  component: Button,
  args: {
    children: "Add a property",
  },
  argTypes: {
    size: {
      control: "select",
      options: ["small", "default", "large"],
    },
    variant: {
      control: "select",
      options: ["primary", "secondary", "outline", "ghost", "accent"],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Outline: Story = { args: { variant: "outline" } };
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { disabled: true, children: "Saving property..." } };
