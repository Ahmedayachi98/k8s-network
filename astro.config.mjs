// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ayachi-ahmed.github.io',
  base: '/k8s-network',
  output: 'static',
  trailingSlash: 'always',
  // Keep the space between words when a link starts on a new source line.
  compressHTML: true,
});
