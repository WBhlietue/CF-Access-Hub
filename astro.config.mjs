// @ts-check
import { defineConfig } from "astro/config";

import svelte from "@astrojs/svelte";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
    prefetch: false,
    output:"server",
    vite: {
        optimizeDeps: {
            exclude: ["@astrojs/svelte/server.js"],
        },
    },

    adapter: cloudflare(),
});
