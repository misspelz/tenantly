import type { Meta, StoryObj } from "@storybook/react-vite";

import { Input } from "./input";

const meta = {
  title: "Components/Input",
  component: Input,
  args: {
    placeholder: "e.g. Palm Court",
    "aria-label": "Property name",
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = { args: { "aria-invalid": true, defaultValue: " " } };
export const Disabled: Story = { args: { disabled: true, defaultValue: "Read-only value" } };
