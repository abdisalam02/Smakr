/**
 * Single seasonal feature flag for Smakr's Dec 1 Winter Edit.
 * Set WINTER_THEME_ENABLED = false (or NEXT_PUBLIC_WINTER_THEME=0) to disable cleanly after winter.
 * Supports ?winter=0 / ?winter=1 query param override on the client for instant QA comparison.
 */
export const WINTER_THEME_ENABLED =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_WINTER_THEME === "0"
    ? false
    : true;

export function isWinterThemeActive(): boolean {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("winter");
    if (param === "0") return false;
    if (param === "1") return true;
  }
  return WINTER_THEME_ENABLED;
}
