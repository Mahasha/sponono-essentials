import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { NavCategory } from "@/lib/types";

/** Visual category cards built from the database categories. */
export function CategoryCards({ categories }: { categories: NavCategory[] }) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-heading" className="bg-sand/50 py-4 md:py-5">
      <Container>
        <SectionHeading
          id="categories-heading"
          title="Shop by category"
          className="mb-3"
        />
        <ul className="grid grid-cols-2 gap-3 lg:has-[li:nth-child(3)]:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <CategoryCard category={category} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function CategoryCard({ category }: { category: NavCategory }) {
  return (
    <Link
      href={`/?category=${category.slug}#catalogue`}
      className="flex h-full min-h-14 items-center justify-between gap-1 rounded-control border border-line bg-white p-3 hover:border-accent sm:p-4"
    >
      <span className="min-w-0">
        <span className="block type-label text-brand sm:type-card">{category.name}</span>
        {category.description && <span className="hidden type-secondary text-ink-soft md:block">{category.description}</span>}
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}
