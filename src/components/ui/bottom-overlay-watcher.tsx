"use client";

import { useEffect } from "react";
import { watchBottomOverlays } from "@/lib/bottom-overlay";

/**
 * Measures overlays fixed to the bottom of the screen by the host (see
 * src/lib/bottom-overlay.ts). Mounted once in the root layout. Renders nothing.
 */
export function BottomOverlayWatcher() {
  useEffect(() => watchBottomOverlays(), []);
  return null;
}
