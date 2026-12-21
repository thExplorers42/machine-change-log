// Bundles the Frame resource (app/frame/history) into app/static/history. The output is committed.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

const src = new URL('../frame/history/', import.meta.url).pathname;
const out = new URL('../static/history/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
await build({ entryPoints: [`${src}main.js`], outfile: `${out}main.js`, bundle: true, minify: true, format: 'iife', target: 'es2021', define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none' });
for (const f of ['index.html', 'style.css']) copyFileSync(src + f, out + f);
console.log('static/history built');
