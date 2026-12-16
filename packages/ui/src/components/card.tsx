import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLDivElement>;
type CardTitleProps = HTMLAttributes<HTMLHeadingElement>;
type CardDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

export function Card({ className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-border bg-card text-foreground shadow-sm ${className}`}
      {...props}
    />
  );
}

export function CardHeader({ className = "", ...props }: CardProps) {
  return <div className={`flex flex-col gap-1.5 p-5 ${className}`} {...props} />;
}

export function CardTitle({ className = "", ...props }: CardTitleProps) {
  return (
    <h2 className={`font-display text-xl font-medium tracking-tight ${className}`} {...props} />
  );
}

export function CardDescription({ className = "", ...props }: CardDescriptionProps) {
  return <p className={`text-sm leading-6 text-muted-foreground ${className}`} {...props} />;
}

export function CardContent({ className = "", ...props }: CardProps) {
  return <div className={`p-5 pt-0 ${className}`} {...props} />;
}
