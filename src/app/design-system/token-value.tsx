"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

function readToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function luminance(colour: string) {
  const match = /^#([0-9a-f]{6})$/i.exec(colour);
  if (!match) return null;
  const channels = match[1].match(/../g)!.map((hex) => {
    const value = parseInt(hex, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: number, b: number) {
  const [light, dark] = a > b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Shows a token's live value from :root, which also proves the CSS variable
 * is available at runtime. With `contrast`, adds ratios against White and
 * Warm Cream.
 */
export function TokenValue({ name, contrast: showContrast = false }: { name: string; contrast?: boolean }) {
  const value = useSyncExternalStore(subscribe, () => readToken(name), () => "");
  const own = luminance(value);
  const white = luminance(readTokenSafe("--color-white"));
  const cream = luminance(readTokenSafe("--color-cream"));

  return (
    <span className="block type-code text-xs text-ink-soft">
      {value || "…"}
      {showContrast && own !== null && white !== null && cream !== null ? (
        <span className="block">
          {contrast(own, white).toFixed(2)}:1 on white · {contrast(own, cream).toFixed(2)}:1 on cream
        </span>
      ) : null}
    </span>
  );
}

function readTokenSafe(name: string) {
  return typeof document === "undefined" ? "" : readToken(name);
}
