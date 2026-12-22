import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// GitHub Pages project site lives under /<repo>/. The deploy workflow passes the
// real base path (from actions/configure-pages), so a custom domain later just works.
const base = process.env.BASE_PATH ?? '/qaymoq-travel/';

export default defineConfig({
  base: base.endsWith('/') ? base : base + '/',
  build: {
    target: 'es2020',
    assetsInlineLimit: 2048,
    rollupOptions: {
      input: {
        main: r('./index.html'),
        admin: r('./admin/index.html'),
        notFound: r('./404.html'),
      },
    },
  },
  optimizeDeps: {
    exclude: ['@jsquash/webp'],
  },
});
