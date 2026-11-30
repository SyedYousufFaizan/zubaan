import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('../', import.meta.url);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2'
};

async function files(path = '') {
  const start = new URL('public/' + path, root);
  const assets = await readdir(start, { withFileTypes: true });
  const pairs = await Promise.all(assets.map(async asset => {
    const relative = path + asset.name;
    if (asset.isDirectory()) return files(relative + '/');
    const extension = extname(asset.name);
    const type = mime[extension];
    if (!type) return [];
    const binary = ['.mp3', '.wav', '.woff2'].includes(extension);
    const source = await readFile(new URL(relative, new URL('public/', root)));
    return [['/' + relative, [type, source.toString(binary ? 'base64' : 'utf8'), binary]]];
  }));
  return pairs.flat();
}

const assets = Object.fromEntries(await files());
const serverSources = await Promise.all(['public/translation.mjs', 'server/domain.mjs', 'server/api.mjs'].map(async path =>
  (await readFile(new URL(path, root), 'utf8')).replace(/^import [^\n]+\n/gm, '').replace(/^export /gm, '')));
const hosted = await readFile(new URL('server/hosted.mjs', root), 'utf8');
await mkdir(new URL('dist/server/', root), { recursive: true });
await mkdir(new URL('dist/.openai/', root), { recursive: true });
await cp(new URL('.openai/hosting.json', root), new URL('dist/.openai/hosting.json', root));
await cp(new URL('drizzle/', root), new URL('dist/.openai/drizzle/', root), { recursive: true });
await writeFile(new URL('dist/server/index.js', root), 'const publicAssets = ' + JSON.stringify(assets) + ';\n' + [...serverSources, hosted].join('\n'));
console.log('Built Zubaan Worker with ' + Object.keys(assets).length + ' public assets.');
