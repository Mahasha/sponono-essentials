import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { BrandEmblem } from "@/components/brand/brand-emblem";
import { BrandPattern } from "@/components/brand/brand-pattern";
import { Logo } from "@/components/brand/logo";
import { Badge, StatusIndicator, type StatusTone } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { FormMessage, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { ProductImage } from "@/components/ui/product-image";
import { SectionHeading } from "@/components/ui/section-heading";
import { FailedBadge, OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { StockBadge } from "@/components/ui/stock-badge";
import { TokenValue } from "./token-value";

// Development-only reference for the Phase 1 design system. Returns 404 in
// production builds and is not linked from anywhere.

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const BRAND_COLOURS = [
  { name: "Spice Brown", token: "--color-spice-700", swatch: "bg-spice-700", use: "Primary actions, navigation, links" },
  { name: "Mango Gold", token: "--color-gold-400", swatch: "bg-gold-400", use: "Selective highlights (never text on light)" },
  { name: "Warm Cream", token: "--color-cream", swatch: "bg-cream", use: "Page background" },
  { name: "Terracotta", token: "--color-terracotta-300", swatch: "bg-terracotta-300", use: "Warm accents, patterns" },
  { name: "Olive Green", token: "--color-olive-600", swatch: "bg-olive-600", use: "Botanical accents, info states" },
  { name: "Deep Charcoal", token: "--color-ink", swatch: "bg-ink", use: "Text" },
  { name: "White", token: "--color-white", swatch: "bg-white", use: "Cards, panels, inputs" },
  { name: "Border", token: "--color-line", swatch: "bg-line", use: "Dividers, card borders" },
  { name: "Muted Text", token: "--color-ink-soft", swatch: "bg-ink-soft", use: "Secondary text, placeholders" },
  { name: "Error", token: "--color-error", swatch: "bg-error", use: "Errors, destructive actions" },
  { name: "Warning", token: "--color-warning", swatch: "bg-warning", use: "Low stock, needs review" },
  { name: "Success", token: "--color-success", swatch: "bg-success", use: "In stock, paid, completed" },
];

const DERIVED = [
  { name: "Sand (derived)", token: "--color-sand", swatch: "bg-sand", use: "Subtle fills, skeletons" },
  { name: "Strong border (derived)", token: "--color-line-strong", swatch: "bg-line-strong", use: "Inputs and controls (3:1)" },
  { name: "WhatsApp", token: "--color-whatsapp", swatch: "bg-whatsapp", use: "WhatsApp buttons only" },
  { name: "Focus ring", token: "--color-focus", swatch: "bg-focus", use: "Keyboard focus outline" },
];

const SCALE_STEPS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const;
// Written out in full so Tailwind can find every class.
const SCALES: Array<{ name: string; brandStep: string; classes: Record<(typeof SCALE_STEPS)[number], string> }> = [
  {
    name: "spice",
    brandStep: "700",
    classes: { "50": "bg-spice-50", "100": "bg-spice-100", "200": "bg-spice-200", "300": "bg-spice-300", "400": "bg-spice-400", "500": "bg-spice-500", "600": "bg-spice-600", "700": "bg-spice-700", "800": "bg-spice-800", "900": "bg-spice-900", "950": "bg-spice-950" },
  },
  {
    name: "gold",
    brandStep: "400",
    classes: { "50": "bg-gold-50", "100": "bg-gold-100", "200": "bg-gold-200", "300": "bg-gold-300", "400": "bg-gold-400", "500": "bg-gold-500", "600": "bg-gold-600", "700": "bg-gold-700", "800": "bg-gold-800", "900": "bg-gold-900", "950": "bg-gold-950" },
  },
  {
    name: "terracotta",
    brandStep: "300",
    classes: { "50": "bg-terracotta-50", "100": "bg-terracotta-100", "200": "bg-terracotta-200", "300": "bg-terracotta-300", "400": "bg-terracotta-400", "500": "bg-terracotta-500", "600": "bg-terracotta-600", "700": "bg-terracotta-700", "800": "bg-terracotta-800", "900": "bg-terracotta-900", "950": "bg-terracotta-950" },
  },
  {
    name: "olive",
    brandStep: "600",
    classes: { "50": "bg-olive-50", "100": "bg-olive-100", "200": "bg-olive-200", "300": "bg-olive-300", "400": "bg-olive-400", "500": "bg-olive-500", "600": "bg-olive-600", "700": "bg-olive-700", "800": "bg-olive-800", "900": "bg-olive-900", "950": "bg-olive-950" },
  },
];

const TYPE_ROLES = [
  { role: "type-hero", font: "Lora 600", spec: "40 → 56px", use: "Storefront hero only", sample: "Everyday essentials. Close to home." },
  { role: "type-page", font: "Lora 600", spec: "28 → 34px", use: "Storefront page headings", sample: "Track your order" },
  { role: "type-section", font: "Lora 600", spec: "22 → 26px", use: "Section headings, admin page titles", sample: "Fresh from the shop" },
  { role: "type-card", font: "Lora 600", spec: "18px", use: "Card headings", sample: "Mango Atchar" },
  { role: "type-ui-heading", font: "DM Sans 600", spec: "16px", use: "Panel and table headings (admin)", sample: "Low stock alerts" },
  { role: "type-body", font: "DM Sans 400", spec: "16px / 1.65", use: "Body text", sample: "Home-style mango atchar made in small batches, delivered free around Ermelo." },
  { role: "type-secondary", font: "DM Sans 400", spec: "14px / 1.5", use: "Secondary text (with text-ink-soft)", sample: "Placed 6 Dec 2026, 14:05" },
  { role: "type-label", font: "DM Sans 600", spec: "14px", use: "Form and UI labels", sample: "Phone number" },
  { role: "type-eyebrow", font: "DM Sans 600", spec: "12px caps", use: "Category labels", sample: "Food & Groceries" },
  { role: "type-price", font: "DM Sans 700", spec: "16px tabular", use: "Prices in lists", sample: "R 1,200.00" },
  { role: "type-price-lg", font: "DM Sans 700", spec: "30px tabular", use: "Product page price", sample: "R 50.00" },
  { role: "type-code", font: "DM Sans", spec: "inherited size, tabular, +0.02em", use: "SKUs, slugs and codes (no monospace font)", sample: "MA-50KG-XHOT-GARLIC" },
];

const TONES: StatusTone[] = ["neutral", "success", "warning", "error", "info", "accent"];

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="pb-24">
      <div className="surface-inverse relative overflow-hidden bg-spice-700">
        <BrandPattern pattern="weave" tone="gold" />
        <Container className="relative flex flex-col gap-6 py-section sm:flex-row sm:items-center sm:justify-between">
          <Logo name="Sponono Essentials" size="lg" tone="inverse" />
          <div className="max-w-md text-cream">
            <p className="type-card">Everyday essentials. Close to home.</p>
            <p className="mt-2 type-secondary text-spice-100">
              Phase 1 design system reference. Development only: this page returns 404 in production builds.
            </p>
          </div>
        </Container>
      </div>

      <Container className="mt-section space-y-section">
        <Section title="Brand colours" description="Exact brand values. Live values are read from the CSS variables on :root.">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...BRAND_COLOURS, ...DERIVED].map((colour) => (
              <li key={colour.token}>
                <Card padding="sm" className="flex h-full items-start gap-3">
                  <span className={`size-12 shrink-0 rounded-control border border-line ${colour.swatch}`} />
                  <span className="min-w-0">
                    <span className="block type-label text-ink">{colour.name}</span>
                    <span className="block type-code text-xs text-ink">{colour.token}</span>
                    <TokenValue name={colour.token} contrast />
                    <span className="mt-1 block type-secondary text-ink-soft">{colour.use}</span>
                  </span>
                </Card>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Tonal scales" description="Generated from the brand colours. The outlined step is the exact brand value.">
          <div className="space-y-4">
            {SCALES.map((scale) => (
              <div key={scale.name}>
                <p className="mb-2 type-label text-ink">{scale.name}</p>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
                  {SCALE_STEPS.map((step) => (
                    <div key={step} className="text-center">
                      <div
                        className={`h-12 rounded-control ${scale.classes[step]} ${step === scale.brandStep ? "ring-2 ring-ink ring-offset-2 ring-offset-cream" : "ring-1 ring-line ring-inset"}`}
                      />
                      <p className="mt-1 type-code text-xs text-ink-soft">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Typography" description="Lora for headings and editorial text, DM Sans for everything else.">
          <Card padding="none">
            <ul className="divide-y divide-line">
              {TYPE_ROLES.map((item) => (
                <li key={item.role} className="grid gap-2 px-5 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
                  <div>
                    <p className="type-code text-xs text-ink">{item.role}</p>
                    <p className="type-secondary text-ink-soft">
                      {item.font} · {item.spec}
                    </p>
                    <p className="type-secondary text-ink-soft">{item.use}</p>
                  </div>
                  <p className={`${item.role} text-ink`}>{item.sample}</p>
                </li>
              ))}
            </ul>
          </Card>
        </Section>

        <Section title="Logo" description="Provisional artwork, pending final brand approval. The app lockup uses the live store name.">
          <div className="grid gap-4 lg:grid-cols-2">
            <Swatch className="bg-cream">
              <Logo name="Sponono Essentials" size="sm" />
              <Logo name="Sponono Essentials" size="md" />
              <Logo name="Sponono Essentials" size="lg" />
            </Swatch>
            <Swatch className="bg-ink" inverse>
              <Logo name="Sponono Essentials" size="md" tone="inverse" />
              <Logo name="Sponono Essentials" layout="stacked" size="md" tone="inverse" />
            </Swatch>
            <Swatch className="bg-white">
              <Logo name="Sponono Essentials" layout="stacked" size="lg" />
              <BrandEmblem className="size-16" />
              <BrandEmblem className="size-10" />
              <BrandEmblem className="size-6" />
            </Swatch>
            <Swatch className="bg-spice-800" inverse>
              <BrandEmblem tone="inverse" className="size-16" />
              <BrandEmblem tone="inverse" className="size-10" />
              <BrandEmblem tone="inverse" className="size-6" />
            </Swatch>
          </div>
          <Card padding="md" className="mt-4">
            <p className="type-label text-ink">Static SVG files (print, social, documents) in public/brand</p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                ["sponono-logo-horizontal-dark.svg", "bg-cream"],
                ["sponono-logo-horizontal-light.svg", "bg-spice-700"],
                ["sponono-logo-stacked-dark.svg", "bg-white"],
                ["sponono-logo-stacked-light.svg", "bg-ink"],
                ["sponono-emblem-dark.svg", "bg-cream"],
                ["sponono-emblem-light.svg", "bg-spice-800"],
              ].map(([file, bg]) => (
                <figure key={file} className="min-w-0">
                  <div className={`flex h-28 items-center justify-center rounded-control border border-line p-4 ${bg}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- static brand files shown as-is */}
                    <img src={`/brand/${file}`} alt="" className="max-h-full max-w-full" />
                  </div>
                  <figcaption className="mt-1 truncate type-code text-xs text-ink-soft">{file}</figcaption>
                </figure>
              ))}
            </div>
          </Card>
        </Section>

        <Section title="Patterns" description="Subtle geometric layers for banners, hero backgrounds, the footer and brand sections. Not for the admin.">
          <div className="grid gap-4 sm:grid-cols-3">
            <PatternSample label="Sunrise · terracotta on cream" className="bg-cream">
              <BrandPattern pattern="sunrise" tone="terracotta" />
            </PatternSample>
            <PatternSample label="Weave · gold on Spice Brown" className="bg-spice-700">
              <BrandPattern pattern="weave" tone="gold" />
            </PatternSample>
            <PatternSample label="Band · olive edge on cream" className="bg-cream">
              <BrandPattern pattern="band" tone="olive" className="bottom-0" />
            </PatternSample>
          </div>
        </Section>

        <Section title="Buttons" description="Variants and sizes. Focus shows a 2px Spice Brown ring (gold on dark sections).">
          <Card padding="md" className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="gold">Gold</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">
                <Trash2 className="size-4" aria-hidden="true" />
                Danger
              </Button>
              <Button variant="whatsapp">WhatsApp</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
              <Button className="outline-2 outline-offset-2 outline-focus">Focus ring</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <IconButton label="Add item">
                <Plus className="size-5" aria-hidden="true" />
              </IconButton>
              <IconButton label="Close" variant="secondary">
                <X className="size-5" aria-hidden="true" />
              </IconButton>
              <IconButton label="Remove" variant="danger" size="sm">
                <Trash2 className="size-4" aria-hidden="true" />
              </IconButton>
              <span className="type-secondary text-ink-soft">Icon buttons: 44px (md) and 36px (sm)</span>
            </div>
          </Card>
        </Section>

        <Section title="Inputs" description="Strong border (3:1), Spice Brown on focus, error state linked with aria-describedby.">
          <Card padding="md" className="grid gap-4 sm:grid-cols-2">
            <TextField id="ds-name" label="Full name" required placeholder="e.g. Thandi Nkosi" />
            <TextField id="ds-phone" label="Phone number" hint="We use this to confirm your order." placeholder="082 123 4567" />
            <TextField id="ds-error" label="Email" defaultValue="not-an-email" error="Enter a valid email address." />
            <TextField id="ds-disabled" label="Order number" defaultValue="SE-2026-0001" disabled />
            <SelectField id="ds-select" label="Category" defaultValue="food">
              <option value="food">Food &amp; Groceries</option>
              <option value="regalia">Religious Regalia</option>
            </SelectField>
            <TextAreaField id="ds-notes" label="Order notes" placeholder="e.g. Please call when you arrive" />
            <div className="space-y-3 sm:col-span-2">
              <FormMessage tone="error">We couldn&apos;t find an order with that number.</FormMessage>
              <FormMessage tone="success">Settings saved.</FormMessage>
              <FormMessage tone="info">We updated your cart.</FormMessage>
            </div>
          </Card>
        </Section>

        <Section title="Badges and status indicators" description="Colour always comes with a text label.">
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {TONES.map((tone) => (
                <Badge key={tone} tone={tone}>
                  {tone}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {TONES.map((tone) => (
                <StatusIndicator key={tone} tone={tone}>
                  {tone}
                </StatusIndicator>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <StockBadge quantity={24} threshold={5} />
              <StockBadge quantity={3} threshold={5} />
              <StockBadge quantity={0} threshold={5} />
            </div>
          </Card>
          <Card padding="none" className="mt-4">
            <CardHeader
              title="Order and payment statuses"
              description="Each status has its own icon, label and tone. Paid (outline) and Completed (solid) are both green but differ in weight and icon."
            />
            <dl className="grid gap-x-8 gap-y-3 p-5 sm:grid-cols-2">
              <StatusRow term="Pending">
                <OrderStatusBadge status="pending" />
              </StatusRow>
              <StatusRow term="Confirmed">
                <OrderStatusBadge status="confirmed" />
              </StatusRow>
              <StatusRow term="Ready (delivery / collection)">
                <OrderStatusBadge status="ready_or_out_for_delivery" deliveryMethod="free_local_delivery" />
                <OrderStatusBadge status="ready_or_out_for_delivery" deliveryMethod="collection" />
              </StatusRow>
              <StatusRow term="Completed">
                <OrderStatusBadge status="completed" />
              </StatusRow>
              <StatusRow term="Cancelled">
                <OrderStatusBadge status="cancelled" />
              </StatusRow>
              <StatusRow term="Unpaid">
                <PaymentStatusBadge status="unpaid" />
              </StatusRow>
              <StatusRow term="Proof of payment received">
                <PaymentStatusBadge status="pop_uploaded" />
              </StatusRow>
              <StatusRow term="Paid">
                <PaymentStatusBadge status="paid" />
              </StatusRow>
              <StatusRow term="Failed (actions only, e.g. an upload)">
                <FailedBadge>Upload failed</FailedBadge>
              </StatusRow>
            </dl>
          </Card>
        </Section>

        <Section title="Cards and headings">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <SectionHeading level="card" as="h3" eyebrow="Food & Groceries" title="Default card" description="White surface, Border line, card shadow." />
            </Card>
            <Card tone="muted">
              <SectionHeading level="card" as="h3" title="Muted card" description="Sand surface for secondary groups." />
            </Card>
            <Card tone="highlight">
              <SectionHeading level="card" as="h3" title="Highlight card" description="Mango Gold tint for notices." />
            </Card>
          </div>
          <Card padding="none" className="mt-4">
            <CardHeader title="Panel with header" description="Admin panels use this (DM Sans heading)." actions={<Button size="sm" variant="secondary">Action</Button>} />
            <p className="px-5 py-4 type-body text-ink-soft">Rows or content go here.</p>
          </Card>
          <div className="mt-6 space-y-6">
            <SectionHeading as="h3" level="page" eyebrow="Page heading" title="Your order" description="SectionHeading with level page." actions={<Button size="sm">Action</Button>} />
            <SectionHeading as="h3" level="section" title="Section heading" description="Used for admin page titles too." />
          </div>
        </Section>

        <Section title="Product placeholders" description="Shown until a real photo is uploaded. A photo always replaces them, with no data change.">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["mango-atchar", "Mango Atchar"],
              ["boyne-mabele-maize-meal", "Boyne Mabele Maize Meal"],
              ["religious-dust-coats", "Religious Dust Coats"],
              ["religious-vests", "Religious Vests"],
              ["church-boots", "Boots"],
              ["unknown-product", "Generic fallback"],
            ].map(([slug, label]) => (
              <figure key={slug}>
                <div className="relative aspect-square overflow-hidden rounded-media border border-line">
                  <ProductImage src={null} productSlug={slug} alt={label} sizes="200px" />
                </div>
                <figcaption className="mt-1.5 type-secondary text-ink-soft">{label}</figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-4 flex items-end gap-4">
            {["56px", "64px", "80px"].map((size) => (
              <div key={size} className="text-center">
                <div
                  className="relative overflow-hidden rounded-control border border-line"
                  style={{ width: size, height: size }}
                >
                  <ProductImage src={null} productSlug="mango-atchar" alt="Mango Atchar thumbnail" sizes={size} />
                </div>
                <p className="mt-1 type-code text-xs text-ink-soft">{size}</p>
              </div>
            ))}
            <p className="type-secondary text-ink-soft">Readable at cart and admin thumbnail sizes.</p>
          </div>
        </Section>

        <Section title="Shape, depth and layout">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card padding="md">
              <p className="type-label text-ink">Radius</p>
              <div className="mt-3 flex items-end gap-3">
                <Sample label="control" className="rounded-control" />
                <Sample label="card" className="rounded-card" />
                <Sample label="media" className="rounded-media" />
                <Sample label="full" className="rounded-full" />
              </div>
            </Card>
            <Card padding="md">
              <p className="type-label text-ink">Shadow</p>
              <div className="mt-3 flex items-end gap-3">
                <Sample label="control" className="rounded-control shadow-control" />
                <Sample label="card" className="rounded-control shadow-card" />
                <Sample label="raised" className="rounded-control shadow-raised" />
                <Sample label="overlay" className="rounded-control shadow-overlay" />
              </div>
            </Card>
            <Card padding="md" className="type-secondary text-ink-soft">
              <p className="type-label text-ink">Layout tokens</p>
              <ul className="mt-2 space-y-1 type-code text-xs">
                {["--spacing-header", "--spacing-gutter", "--spacing-section", "--container-narrow", "--container-page", "--container-admin", "--breakpoint-sm", "--breakpoint-md", "--breakpoint-lg", "--breakpoint-xl"].map((token) => (
                  <li key={token} className="flex justify-between gap-3">
                    <span className="text-ink">{token}</span>
                    <TokenValue name={token} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </Section>
      </Container>
    </main>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section>
      <SectionHeading title={title} description={description} className="mb-5" />
      {children}
    </section>
  );
}

function StatusRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
      <dt className="type-secondary text-ink-soft">{term}</dt>
      <dd className="flex flex-wrap gap-2">{children}</dd>
    </div>
  );
}

function Swatch({ className, inverse, children }: { className: string; inverse?: boolean; children: ReactNode }) {
  return (
    <div className={`${inverse ? "surface-inverse " : ""}flex flex-wrap items-center gap-6 rounded-card border border-line p-6 ${className}`}>
      {children}
    </div>
  );
}

function PatternSample({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <figure>
      <div className={`relative h-36 overflow-hidden rounded-card border border-line ${className}`}>{children}</div>
      <figcaption className="mt-1 type-secondary text-ink-soft">{label}</figcaption>
    </figure>
  );
}

function Sample({ label, className }: { label: string; className: string }) {
  return (
    <div className="text-center">
      <div className={`size-12 border border-line bg-sand ${className}`} />
      <p className="mt-1 type-code text-xs text-ink-soft">{label}</p>
    </div>
  );
}
