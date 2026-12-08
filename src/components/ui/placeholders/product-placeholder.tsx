import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

// Branded product placeholders shown until a real photo is uploaded to Supabase
// Storage. Flat brand-colour motifs on a soft ground shadow, so they read from
// a 56px thumbnail to a full product image. A photo always wins (see
// ProductImage): these never change product or variant data.
//
// Product images all share one frame: a white ground (the same as photos,
// which are shown on white), the same motif size and the same ground shadow,
// so a shelf that mixes photos and placeholders still lines up. The tints are
// kept for the category cards, which are navigation rather than products.
//
// Keyed by product slug. Unknown products fall back to a neutral basket.

type Placeholder = { bg: string; ground: string; Motif: () => ReactNode };

/** The frame every product image sits in (photo or placeholder). */
export const PRODUCT_FRAME_BG = "bg-white";

// Mango Atchar: a jar of mango-gold atchar with a chilli accent.
function Jar() {
  return (
    <>
      <rect x="47" y="19" width="26" height="7" rx="2.5" className="fill-spice-800" />
      <rect x="43" y="25" width="34" height="12" rx="3" className="fill-spice-700" />
      <path
        d="M44 39h32a4 4 0 0 1 4 4v42a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12V43a4 4 0 0 1 4-4z"
        className="fill-gold-400"
      />
      <path d="M44 39h32a4 4 0 0 1 4 4v6H40v-6a4 4 0 0 1 4-4z" className="fill-gold-300" />
      <rect x="47" y="46" width="5" height="40" rx="2.5" className="fill-gold-200" />
      <path d="M62 56c9 1 13 8 12 19-9-1-13-8-12-19z" className="fill-spice-700" />
      <circle cx="56" cy="76" r="3.5" className="fill-terracotta-500" />
    </>
  );
}

// Boyne Mabele Maize Meal: a woven sack with an arch window and a gold band.
function Sack() {
  return (
    <>
      <rect x="52" y="34" width="16" height="8" rx="3" className="fill-gold-400" />
      <path d="M45 44c0-9 30-9 30 0z" className="fill-olive-700" />
      <path d="M41 46h38l4 44a6 6 0 0 1-6 7H43a6 6 0 0 1-6-7z" className="fill-olive-600" />
      <path d="M50 66a10 10 0 0 1 20 0v13H50z" className="fill-cream" />
      <rect x="45" y="82" width="30" height="5" rx="2.5" className="fill-gold-400" />
    </>
  );
}

// Religious Dust Coats: a long buttoned coat.
function Coat() {
  return (
    <>
      {/* Sand, not white: the coat sits on the white product frame. */}
      <path
        d="M50 33h20l11 8-7 9v48a3 3 0 0 1-3 3H49a3 3 0 0 1-3-3V50l-7-9z"
        className="fill-sand stroke-spice-400"
        strokeWidth="2.4"
      />
      <path d="M60 34l-10 15 10 6 10-6z" className="fill-spice-100" />
      <path d="M60 34v67" className="stroke-spice-300" strokeWidth="2" fill="none" />
      <circle cx="60" cy="58" r="2.4" className="fill-spice-700" />
      <circle cx="60" cy="71" r="2.4" className="fill-spice-700" />
      <circle cx="60" cy="84" r="2.4" className="fill-spice-700" />
    </>
  );
}

// Religious Vests: a sleeveless V-neck vest with a shirt collar.
function Vest() {
  return (
    <>
      <path
        d="M44 46c0-7 7-12 16-12s16 5 16 12v42a4 4 0 0 1-4 4H48a4 4 0 0 1-4-4z"
        className="fill-olive-600"
      />
      {/* The shirt underneath, in sand so it still shows on the white product frame. */}
      <path d="M50 35l10 17 10-17-10-4z" className="fill-sand" />
      <circle cx="42" cy="50" r="7" className="fill-spice-100" />
      <circle cx="78" cy="50" r="7" className="fill-spice-100" />
      <circle cx="60" cy="64" r="2.4" className="fill-cream" />
      <circle cx="60" cy="76" r="2.4" className="fill-cream" />
    </>
  );
}

// Boots: a leather boot with a gold sole.
function Boot() {
  return (
    <>
      <rect x="45" y="26" width="17" height="9" rx="2.5" className="fill-spice-700" />
      <path d="M46 32h15v36l18 12a8 8 0 0 1 4 7v3H46z" className="fill-spice-800" />
      <path d="M43 86h41a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H43a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z" className="fill-gold-400" />
      <path d="M49 44h9M49 52h9M49 60h9" className="stroke-gold-300" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  );
}

// Generic: a woven basket of goods.
function Basket() {
  return (
    <>
      <circle cx="52" cy="48" r="7" className="fill-gold-400" />
      <circle cx="66" cy="46" r="8" className="fill-gold-300" />
      <rect x="35" y="52" width="50" height="8" rx="4" className="fill-spice-800" />
      <path d="M39 60h42l-5 28a6 6 0 0 1-6 5H50a6 6 0 0 1-6-5z" className="fill-spice-700" />
      <path d="M46 70l5-5 5 5 5-5 5 5 5-5 5 5" className="stroke-cream" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

const GENERIC: Placeholder = { bg: "bg-sand", ground: "fill-line", Motif: Basket };

const REGISTRY: Record<string, Placeholder> = {
  "mango-atchar": { bg: "bg-gold-50", ground: "fill-gold-200", Motif: Jar },
  "boyne-mabele-maize-meal": { bg: "bg-olive-50", ground: "fill-olive-200", Motif: Sack },
  "religious-dust-coats": { bg: "bg-sand", ground: "fill-line", Motif: Coat },
  "religious-vests": { bg: "bg-spice-50", ground: "fill-spice-200", Motif: Vest },
  "church-boots": { bg: "bg-terracotta-50", ground: "fill-terracotta-200", Motif: Boot },
};

function MotifFrame({
  placeholder,
  label,
  background,
  className,
}: {
  placeholder: Placeholder;
  label: string;
  background: string;
  className?: string;
}) {
  const { Motif } = placeholder;
  return (
    <div
      // An empty label means the art is decorative (the name is shown beside it).
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn("absolute inset-0 flex items-center justify-center overflow-hidden", background, className)}
    >
      <svg viewBox="0 0 120 120" className="h-3/4 w-3/4" aria-hidden="true">
        <ellipse cx="60" cy="103" rx="33" ry="5.5" className={placeholder.ground} />
        <Motif />
      </svg>
    </div>
  );
}

export function ProductPlaceholder({ slug, alt, className }: { slug?: string; alt: string; className?: string }) {
  return (
    <MotifFrame
      placeholder={(slug && REGISTRY[slug]) || GENERIC}
      label={alt}
      background={PRODUCT_FRAME_BG}
      className={className}
    />
  );
}

// Category cards reuse a representative motif per category. Keyed by category
// slug, with the same neutral basket fallback for anything unmapped.
const CATEGORY_ART: Record<string, Placeholder> = {
  "food-groceries": REGISTRY["mango-atchar"],
  // A pink ground, so the sand-coloured coat stands out.
  "religious-regalia": { ...REGISTRY["religious-dust-coats"], bg: "bg-spice-50" },
  "school-everyday-essentials": GENERIC,
};

export function CategoryArt({ slug, label, className }: { slug?: string; label: string; className?: string }) {
  const placeholder = (slug && CATEGORY_ART[slug]) || GENERIC;
  return <MotifFrame placeholder={placeholder} label={label} background={placeholder.bg} className={className} />;
}
