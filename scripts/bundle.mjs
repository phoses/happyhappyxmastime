// Packs the whole game (code, styles, font, music) into bundle/index.html.
// The file needs no server and no other files: double-click it to play.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

const { output } = await build({
  root,
  logLevel: 'warn',
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: () => true, // music and font become data: URLs
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: Infinity,
    reportCompressedSize: false,
  },
});

const used = new Set();
const take = (path) => {
  const name = path.replace(/^\.?\//, '');
  const file = output.find((f) => f.fileName === name);
  if (!file) throw new Error(`The page refers to ${path}, which the build did not make.`);
  used.add(file);
  return file.type === 'chunk' ? file.code : String(file.source);
};

const page = output.find((f) => f.fileName === 'index.html');
if (!page) throw new Error('The build made no index.html.');
used.add(page);

// Replacements are functions, because "$&" and the like inside the code would be expanded in a string.
let html = String(page.source)
  .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g, (_, src) => {
    // "</script" or "<!--" inside a string would confuse the HTML parser.
    const code = take(src).replace(/<(?=\/script|!--)/gi, '\\x3C');
    return `<script type="module">${code}</script>`;
  })
  .replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/g, (tag) => {
    const css = take(tag.match(/\bhref="([^"]+)"/)[1]).replace(/<(?=\/style)/gi, '\\3C ');
    return `<style>${css}</style>`;
  });

// Anything left over would be a file that the single page silently lacks.
const left = output.filter((f) => !used.has(f)).map((f) => f.fileName);
if (left.length) throw new Error(`Not packed into the page: ${left.join(', ')}`);

// The font's licence has to travel with the font.
const licence = await readFile(`${root}/public/font-licence.txt`, 'utf8');
html = html.replace(/<\/html>\s*$/, () => `</html>\n<!--\n${licence.replaceAll('-->', '--')}\n-->\n`);

await mkdir(`${root}/bundle`, { recursive: true });
await writeFile(`${root}/bundle/index.html`, html);
console.log(`bundle/index.html  ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB`);
