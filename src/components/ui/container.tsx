import type { ReactNode } from "react";
import { cn } from "./cn";

type Size = "page" | "narrow" | "admin";

// Width and side padding come from the container utilities in globals.css.
const SIZES: Record<Size, string> = {
  page: "page-container",
  narrow: "narrow-container",
  admin: "admin-container",
};

/** Centred page-width wrapper with the standard side padding. */
export function Container({
  as: Tag = "div",
  size = "page",
  className,
  children,
}: {
  as?: "div" | "section" | "main" | "header" | "footer" | "nav";
  size?: Size;
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={cn(SIZES[size], className)}>{children}</Tag>;
}
