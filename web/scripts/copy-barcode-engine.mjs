import { copyFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const vendor = new URL('public/vendor/barcode/', root);
await mkdir(vendor, { recursive: true });
for (const path of ['dist/bwip-js.mjs', 'dist/bwipp.mjs', 'LICENSE', 'LICENSE.INCONSOLATA']) {
  await copyFile(new URL('node_modules/bwip-js/' + path, root), new URL(path.split('/').pop(), vendor));
}
