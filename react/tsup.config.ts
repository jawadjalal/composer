import { defineConfig } from 'tsup';

export default defineConfig({
  // separate entries so `@captain/composer/core` ships without the styled parts
  entry: { index: 'src/index.ts', core: 'src/captain-composer-core.ts', 'ai-sdk': 'src/captain-composer-ai-sdk.ts', brands: 'src/captain-composer-brands.ts' },
  splitting: true,
  format: ['esm'],
  dts: true,
  minify: true,
  treeshake: true,
  clean: true,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  banner: { js: "'use client';" },
});
