import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so dist/ also works in a subfolder
  server: { port: 5173 },
});
