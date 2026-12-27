import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The whole application is emitted as ONE html file, so it can be opened from a
// shared drive or intranet page with no server, installer or internet access.
export default defineConfig({
  plugins: [preact(), viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, cssCodeSplit: false },
});
