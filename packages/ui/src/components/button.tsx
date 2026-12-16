import { forwardRef, type ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "accent";
type ButtonSize = "small" | "default" | "large";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: ButtonSize;
  variant?: ButtonVariant;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "border border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  secondary:
    "border border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/75",
  outline: "border border-border bg-card text-foreground hover:bg-muted",
  ghost: "border border-transparent bg-transparent text-foreground hover:bg-muted",
  accent: "border border-accent bg-accent text-accent-foreground shadow-sm hover:bg-accent/90",
};

const sizeClasses: Record<ButtonSize, string> = {
  small: "min-h-9 px-3 text-sm",
  default: "min-h-11 px-4 text-sm",
  large: "min-h-12 px-5 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className = "", size = "default", type = "button", variant = "primary", ...props },
  ref,
) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      ref={ref}
      type={type}
      {...props}
    />
  );
});
