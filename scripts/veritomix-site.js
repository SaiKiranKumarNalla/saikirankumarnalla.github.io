// VeriTomiX lives in this repository but has its own address (content/veritomix-site.json).
//   npm run build            the portfolio. While "live" is false it also serves VeriTomiX under /veritomix/.
//                            With "live": true its links go to the domain and /veritomix/ pages redirect there.
//   npm run build:veritomix  VeriTomiX alone, at the root of its domain, in dist-veritomix/.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const { url, live } = JSON.parse(readFileSync(resolve(root, 'content/veritomix-site.json'), 'utf8'));
const PORTFOLIO = 'https://saikirankumarnalla.github.io';
export const OUT = 'dist-veritomix';

const own = (s, to) => s.replace(/(["'`=])\/veritomix\//g, `$1${to}/`);
const alone = (s) => own(s, '').replace(/(["'`])\/(sections|docs|Assets)\//g, `$1${PORTFOLIO}/$2/`);
const moved = (page) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VeriTomiX has moved</title><link rel="canonical" href="${url}/${page}">
<script>location.replace('${url}/${page}' + location.search + location.hash);</script>
<meta http-equiv="refresh" content="1;url=${url}/${page}"></head>
<body><p>VeriTomiX has its own address now: <a href="${url}/${page}">open VeriTomiX</a>.</p></body></html>`;

export function veritomixSite(standalone) {
  const fix = standalone ? alone : live ? (s) => own(s, url) : null;
  return {
    name: 'veritomix-site',
    enforce: 'pre',
    apply: 'build',
    transform(code, id) {
      const file = id.split('?')[0];
      if (!fix || file.includes('node_modules') || !/\.(js|json)$/.test(file)) return null;
      const out = fix(code);
      return out === code ? null : { code: out, map: null };
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, { path }) {
        const page = path.startsWith('/veritomix/') ? path.slice('/veritomix/'.length).replace(/^index\.html$/, '') : null;
        if (standalone) return alone(html).replaceAll(`${PORTFOLIO}/media/`, `${url}/media/`).replace('</title>', `</title>\n<link rel="canonical" href="${url}/${page}">\n<meta property="og:url" content="${url}/${page}">`);
        if (!live) return html;
        return page === null ? own(html, url).replaceAll(`${PORTFOLIO}/veritomix/`, `${url}/`) : moved(page);
      },
    },
    closeBundle() {
      if (!standalone) return;
      const out = resolve(root, OUT);
      if (!existsSync(resolve(out, 'veritomix'))) return;
      // Pages move to the root of the domain.
      readdirSync(resolve(out, 'veritomix')).forEach((f) => renameSync(resolve(out, 'veritomix', f), resolve(out, f)));
      rmSync(resolve(out, 'veritomix'), { recursive: true });
      // Only the media these pages use. The software screens also have a small "-s" version.
      cpSync(resolve(root, 'public/media/veritomix'), resolve(out, 'media/veritomix'), { recursive: true });
      const text = [...readdirSync(out).filter((f) => f.endsWith('.html')).map((f) => resolve(out, f)), ...readdirSync(resolve(out, '_app')).filter((f) => /\.(js|css)$/.test(f)).map((f) => resolve(out, '_app', f))].map((f) => readFileSync(f, 'utf8')).join('\n');
      new Set(text.match(/\/(media|models)\/[\w./-]+\.\w+/g)).forEach((m) => {
        const from = resolve(root, `public${m}`), to = resolve(out, `.${m}`);
        if (existsSync(from) && !existsSync(to)) { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to); }
      });
    },
  };
}
