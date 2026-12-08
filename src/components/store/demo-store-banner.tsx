import { DEMO_STORE } from "@/lib/demo-mode";
import { Container } from "@/components/ui/container";

/** Slim strip above the header while the store is in demo mode. Scrolls away with the page. */
export function DemoStoreBanner() {
  return (
    <div className="border-b border-gold-200 bg-gold-100 text-gold-900">
      <Container className="flex min-h-8 items-center justify-center gap-2 py-1.5 text-center text-sm">
        <span className="shrink-0 rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-ink">{DEMO_STORE.label}</span>
        <p className="font-medium">
          <span className="sm:hidden">{DEMO_STORE.bannerShort}</span>
          <span className="hidden sm:inline">{DEMO_STORE.banner}</span>
        </p>
      </Container>
    </div>
  );
}
