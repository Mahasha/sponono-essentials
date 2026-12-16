import { useSyncExternalStore } from "react";

// Overlays that a host or third party fixes to the bottom of the viewport, such
// as the "Powered by Netlify" badge that Netlify adds to every page on its Free
// plan. We never move, hide or restyle them: we only measure them, so our own
// fixed and sticky bars can keep their controls clear.
//
// The footprint is published two ways:
//  - CSS variables on <html>: --bottom-overlay-height and --bottom-overlay-width
//    (0px when there is no overlay), for padding and offsets in class names;
//  - useBottomOverlay(), for components that change their layout.
// <BottomOverlayWatcher /> in the root layout starts the measuring.

/** Distance from the viewport's bottom edge (height) and right edge (width), plus the overlay's left x. */
export type BottomOverlay = { width: number; height: number; left: number };

// Taller than this is an expanded state (e.g. an opened promo card). It is
// temporary, so the page keeps the collapsed footprint instead of jumping.
const MAX_FOOTPRINT_HEIGHT = 160;

let current: BottomOverlay | null = null;
const listeners = new Set<() => void>();

function sameFootprint(a: BottomOverlay | null, b: BottomOverlay | null) {
  return a === b || (!!a && !!b && a.width === b.width && a.height === b.height && a.left === b.left);
}

function measure(previous: BottomOverlay | null): BottomOverlay | null {
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
  const viewportHeight = window.innerHeight;
  let found: BottomOverlay | null = null;

  for (const frame of document.querySelectorAll("iframe")) {
    const style = getComputedStyle(frame);
    if (style.position !== "fixed" || style.display === "none" || style.visibility === "hidden") continue;
    // Clipped to nothing: injected but not shown yet.
    if (/M\s*0\s+0\s*Z/i.test(style.clipPath)) continue;
    const rect = frame.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1 || rect.bottom < viewportHeight - 32) continue;
    if (viewportHeight - rect.top > MAX_FOOTPRINT_HEIGHT) return previous;

    const footprint = {
      width: Math.round(viewportWidth - rect.left),
      height: Math.round(viewportHeight - rect.top),
      left: Math.round(rect.left),
    };
    found = found
      ? {
          width: Math.max(found.width, footprint.width),
          height: Math.max(found.height, footprint.height),
          left: Math.min(found.left, footprint.left),
        }
      : footprint;
  }
  return found;
}

function publish(next: BottomOverlay | null) {
  if (sameFootprint(next, current)) return;
  current = next;
  const root = document.documentElement;
  if (next) {
    root.style.setProperty("--bottom-overlay-height", `${next.height}px`);
    root.style.setProperty("--bottom-overlay-width", `${next.width}px`);
    root.dataset.bottomOverlay = "";
  } else {
    root.style.removeProperty("--bottom-overlay-height");
    root.style.removeProperty("--bottom-overlay-width");
    delete root.dataset.bottomOverlay;
  }
  for (const listener of listeners) listener();
}

const involvesFrame = (node: Node) =>
  node instanceof HTMLIFrameElement || (node instanceof Element && node.querySelector("iframe") !== null);

/** Starts measuring; returns a function that stops it. */
export function watchBottomOverlays(): () => void {
  let scheduled = 0;
  const schedule = () => {
    if (scheduled) return;
    scheduled = requestAnimationFrame(() => {
      scheduled = 0;
      publish(measure(current));
    });
  };

  // Overlays arrive late (async scripts) and resize themselves through inline styles.
  const observer = new MutationObserver((records) => {
    const relevant = records.some((record) =>
      record.type === "attributes"
        ? record.target instanceof HTMLIFrameElement
        : [...record.addedNodes, ...record.removedNodes].some(involvesFrame),
    );
    if (relevant) schedule();
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
  window.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", schedule);
  schedule();

  return () => {
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    window.removeEventListener("orientationchange", schedule);
    if (scheduled) cancelAnimationFrame(scheduled);
    publish(null);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current bottom overlay footprint, or null (always null while rendering on the server). */
export function useBottomOverlay(): BottomOverlay | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
