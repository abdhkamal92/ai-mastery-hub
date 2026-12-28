import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Built on its own so the public sign-in page shares no files with the private app.
export default defineConfig({
  root: dir('.'),
  envDir: dir('..'),
  base: '/login/',
  publicDir: false,
  build: { outDir: dir('../dist/login'), emptyOutDir: true },
});
