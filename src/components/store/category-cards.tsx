import Image from "next/image";
import food from "@/assets/photos/categories/food-demo.webp";
import { stylePhoto } from "@/lib/storefront";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { NavCategory } from "@/lib/types";

/** Visual category cards built from the database categories. */
export function CategoryCards({ categories, demo }: { demo: boolean; categories: NavCategory[] }) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-heading" className="bg-sand/50 py-4 md:py-5">
      <Container>
        <SectionHeading
          id="categories-heading"
          title="Shop by category"
          className="mb-3"
        />
        <ul className="grid sm:grid-cols-2 gap-3 lg:has-[li:nth-child(3)]:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <CategoryCard demo={demo} category={category} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function CategoryCard({ category, demo }: { demo: boolean; category: NavCategory }) {
  const photo = demo && category.slug === "food-groceries" ? food
    : category.slug === "religious-regalia" ? stylePhoto(demo, "religious-dust-coats") : null;
  return (
    <Link
      href={`/?category=${category.slug}#catalogue`}
      className="flex h-full min-h-14 items-center justify-between gap-3 rounded-control border border-line bg-white p-2 hover:border-accent"
    >
      {photo && <Image src={photo} width={96} height={96} sizes="(min-width: 768px) 96px, 80px"
        alt={photo === food ? "Fine mabele and plain mango atchar, demo illustration" : "Dust coats in five colours"}
        className="size-20 shrink-0 rounded-control object-contain md:size-24" />}
      <span className="min-w-0 flex-1">
        <span className="block type-label text-brand sm:type-card">{category.name}</span>
        {category.description && <span className="block type-secondary text-ink-soft">{category.description}</span>}
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}
