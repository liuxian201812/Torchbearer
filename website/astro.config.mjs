import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://liuxian201812.github.io',
  base: '/Torchbearer',
  trailingSlash: 'always',
  output: 'static',
  devToolbar: { enabled: false },
});
