import { isDemoStore } from "./demo-mode";
import type { PublicStoreSettings } from "./types";

export const indexable = (settings: PublicStoreSettings) =>
  process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true" && !isDemoStore(settings);
