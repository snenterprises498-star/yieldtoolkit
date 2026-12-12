import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://yieldtoolkit.com',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  server: {
    allowedHosts: ['.e2b.app'],
  },
  vite: {
    build: {
      cssMinify: true,
    },
  },
});
