import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { CategoryArt } from "@/components/ui/placeholders/product-placeholder";
import type { NavCategory } from "@/lib/types";
import { CATEGORY_PHOTOS } from "./category-photos";

/** Visual category cards built from the database categories. */
export function CategoryCards({ categories }: { categories: NavCategory[] }) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-heading" className="bg-sand/50 py-section">
      <Container>
        <SectionHeading
          id="categories-heading"
          title="Shop by category"
          description="Everything you need, close to home."
          className="mb-6"
        />
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
  const available = category.productCount > 0;
  const photo = CATEGORY_PHOTOS[category.slug];
  // Phones and small tablets: a compact row (photo on the left). From md: photo on top.
  const media = (
    <div className="relative w-28 shrink-0 overflow-hidden bg-sand md:aspect-[5/3] md:w-auto">
      {photo ? (
        // Decorative: the card's heading names the category.
        <Image src={photo} alt="" fill placeholder="blur" sizes="(min-width: 48rem) 23rem, 7rem" className="object-cover" />
      ) : (
        <CategoryArt slug={category.slug} label={category.name} />
      )}
    </div>
  );
  const body = (
    <div className="flex flex-1 flex-col p-4 md:p-5">
      <h3 className="type-card text-ink">{category.name}</h3>
      {category.description ? <p className="mt-1 type-secondary text-ink-soft">{category.description}</p> : null}
      <p className="mt-4 inline-flex items-center gap-1.5 type-label text-spice-700">
        {available ? (
          <>
            Shop {category.name}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </>
        ) : (
          <span className="text-ink-soft">Coming soon</span>
        )}
      </p>
    </div>
  );

  const shell = "group flex h-full flex-row overflow-hidden rounded-card border border-line bg-white shadow-card md:flex-col";

  if (!available) {
    return (
      <div className={shell} aria-label={`${category.name}, coming soon`}>
        {media}
        {body}
      </div>
    );
  }

  return (
    <Link
      href={`/?category=${category.slug}#catalogue`}
      className={`${shell} transition-shadow hover:shadow-raised`}
    >
      {media}
      {body}
    </Link>
  );
}
