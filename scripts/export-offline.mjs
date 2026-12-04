import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const out = resolve(process.argv[2] ?? '最後一隻蚊子－離線試玩.html');
const index = await readFile(new URL('index.html', dist), 'utf8');
const scriptTag = /<script type="module" crossorigin src="([^"]+)"><\/script>/;
const styleTag = /<link rel="stylesheet" crossorigin href="([^"]+)">/;
const scriptPath = index.match(scriptTag)?.[1];
const stylePath = index.match(styleTag)?.[1];
if (!scriptPath || !stylePath) throw new Error('先執行 npm run build 產生 dist。');
const [script, style, license] = await Promise.all([
  readFile(new URL(scriptPath, dist), 'utf8'),
  readFile(new URL(stylePath, dist), 'utf8'),
  readFile(new URL('../node_modules/phaser/LICENSE.md', import.meta.url), 'utf8'),
]);
const html = index
  .replace(scriptTag, () => '<script type="module">\n' + script.replace(/<\/script/gi, '<\\/script') + '\n</script>')
  .replace(styleTag, () => '<style>\n' + style + '\n</style>')
  .replace('</head>', () => '<!-- Phaser 3.90.0\n' + license + '\n-->\n</head>');
await writeFile(out, html);
