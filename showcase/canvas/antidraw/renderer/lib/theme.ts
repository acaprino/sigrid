import { useSyncExternalStore } from "react";

// Sigrid: the scheme on show, read from the page. Upstream's file writes
// data-theme="light|dark" on <html>, which in Sigrid is the theme's id, so
// only its useTheme is kept, over data-scheme.

export type Theme = "light" | "dark";

const subscribe = (listener: () => void) => {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scheme"] });
  return () => observer.disconnect();
};

export const useTheme = (): Theme =>
  useSyncExternalStore(subscribe, () => (document.documentElement.dataset.scheme === "dark" ? "dark" : "light"));
