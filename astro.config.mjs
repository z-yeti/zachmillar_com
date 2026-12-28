import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  // Keeps the prefix older iPhones need for the frosted nav
  vite: { build: { cssTarget: "safari16.4" } },
  site: "https://zachmillar.dev",
  // Builds cv.html, so the address stays /cv with no slash
  build: { format: "file" },
  trailingSlash: "never",
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Zen Dots",
      cssVariable: "--font-display",
      weights: [400],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Arial Black", "sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Hanken Grotesk",
      cssVariable: "--font-body",
      weights: ["400 700"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Helvetica", "sans-serif"],
    },
  ],
});
