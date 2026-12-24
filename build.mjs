// Bundles everything (JS, CSS, fonts) into one offline HTML file.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || 'dist/index.html';
const js = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2022', 'safari15'], write: false, legalComments: 'none',
  plugins: [{ name: 'no-links', setup(b) { b.onLoad({ filter: /food\.js$/ }, (f) => ({ contents: readFileSync(f.path, 'utf8').replace(/'https?:\/\/[^']*'/g, "''") })); } }] }) // research links stay in the source, not in the game.catch(() => process.exit(1));
const font = (pkg, file, fam, w) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${file}.woff2`).toString('base64')}) format("woff2")}`;
const css = [font('nunito', 'nunito-latin-800-normal', 'Nunito', 800), font('nunito', 'nunito-latin-900-normal', 'Nunito', 900), font('bungee', 'bungee-latin-400-normal', 'Bungee', 400), font('barlow-semi-condensed', 'barlow-semi-condensed-latin-600-normal', 'Barlow Semi Condensed', 600), readFileSync('src/style.css', 'utf8'), readFileSync('src/map.css', 'utf8')].join('\n');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'));
if (out.includes('/')) mkdirSync(out.slice(0, out.lastIndexOf('/')), { recursive: true });
writeFileSync(out, html); console.log(`${out} ${(html.length / 1024).toFixed(0)} KB`);
