import type { ReactNode } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

// Admin wrappers over the shared design-system components.

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  // The admin uses the quieter section size for its page titles.
  return (
    <SectionHeading as="h1" level="section" title={title} description={description} actions={actions} className="mb-6" />
  );
}

export function Panel({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card as="section" padding="none">
      {title ? <CardHeader title={title} actions={actions} /> : null}
      {children}
    </Card>
  );
}

export function PanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-card border border-line bg-white p-5" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-10 rounded-lg bg-sand" />
      ))}
    </div>
  );
}
