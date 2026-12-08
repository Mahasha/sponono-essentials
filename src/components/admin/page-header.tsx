import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

// Admin wrappers over the shared design-system components.

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Link back to the parent list, shown above the title. */
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
      {/* The admin uses the quieter section size for its page titles. */}
      <SectionHeading as="h1" level="section" title={title} description={description} actions={actions} />
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-2 inline-flex min-h-10 items-center gap-1 type-secondary font-semibold text-spice-700 hover:text-spice-800 hover:underline"
    >
      <ChevronLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <Card as="section" padding="none" aria-labelledby={id}>
      {title ? <CardHeader title={title} description={description} actions={actions} titleId={id} /> : null}
      {children}
    </Card>
  );
}

export function PanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-card border border-line bg-white p-5" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-10 rounded-control bg-sand" />
      ))}
    </div>
  );
}
