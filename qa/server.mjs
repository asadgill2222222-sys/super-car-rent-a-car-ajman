import http from 'node:http';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const executablePath = '/usr/bin/google-chrome';
export const pages = [
  'index.html', 'our-cars.html', 'al-jurf-office.html', 'how-to-rent.html', 'renters-guide.html',
  'style-inspiration.html', 'about.html', 'faq.html', 'contact.html'
];
export const artifactName = route => route.replace(/\.html$/, '').replaceAll('/', '-');
export const mobile = width => ({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
export const reports = path.join(root, 'qa', 'reports');
export async function captureDir(prefix) {
  await mkdir(reports, {recursive:true});
  return mkdtemp(path.join(reports, prefix + '-'));
}

const mime = {
  html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript',
  webp:'image/webp', woff2:'font/woff2', svg:'image/svg+xml', jpg:'image/jpeg',
  txt:'text/plain', xml:'application/xml'
};

export async function serve() {
  const actual = (await readdir(root)).filter(name => name.endsWith('.html') && name !== '404.html');
  if (actual.length !== pages.length || actual.some(file => !pages.includes(file))) {
    throw Error('Update the QA page list to match the site');
  }
  const missing = await readFile(path.join(root, '404.html'));
  const {headers} = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = pathname === '/' ? 'index.html' : pathname.slice(1);
      if (!/^(?:[\w-]+\.html|site\.(?:css|js)|favicon\.svg|robots\.txt|sitemap\.xml|fonts\/[\w-]+\.woff2|images\/[\w-]+\.(?:webp|jpg))$/.test(file)) {
        throw Error('Outside published site');
      }
      let data = await readFile(path.join(root, file));
      // Exercise the same cache and security rules as the static deployment.
      for (const rule of headers) {
        if (new RegExp('^' + rule.source + '$').test(pathname)) {
          for (const {key, value} of rule.headers) res.setHeader(key, value);
        }
      }
      const type = mime[path.extname(file).slice(1)];
      if (/^(text\/|image\/svg|application\/xml)/.test(type)) {
        res.setHeader('Vary', 'Accept-Encoding');
        if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
          data = gzipSync(data);
          res.setHeader('Content-Encoding', 'gzip');
        }
      }
      res.writeHead(200, {'content-type':type, 'content-length':data.length});
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404, {'content-type':mime.html, 'content-length':missing.length});
      res.end(req.method === 'HEAD' ? undefined : missing);
    }
  });
  // Bind directly so concurrent runs cannot claim the same port.
  for (let port = 47293; port <= 48999; port++) {
    try {
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
      break;
    } catch (error) {
      if (error.code !== 'EADDRINUSE' || port === 48999) throw error;
    }
  }
  return {server, origin:'http://127.0.0.1:' + server.address().port};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {origin} = await serve();
  console.log(origin);
}

// Evaluated in the browser by the two photo checks.
export async function decodeHero() {
  const hero = document.querySelector('.hero img');
  await Promise.all([document.fonts.ready, hero.decode()]);
  const src = new URL(hero.currentSrc);
  const preloads = [...document.querySelectorAll('link[rel=preload][as=image]')];
  const active = preloads.filter(link => matchMedia(link.media || 'all').matches);
  const sources = [...hero.closest('picture').querySelectorAll('source')];
  const target = sources.find(source => matchMedia(source.media).matches) || hero;
  if (preloads.length !== sources.length + 1 || active.length !== 1 ||
      preloads.some(link => link.fetchPriority !== 'high' || link.type !== 'image/webp') ||
      active[0].imageSrcset !== target.srcset || active[0].imageSizes !== target.sizes) {
    throw Error('Preload does not match the selected cover on ' + location.pathname);
  }
  const candidates = target.srcset.split(',').map(item => new URL(item.trim().split(/\s+/)[0], document.baseURI).href);
  const slot = target === hero ? hero.parentElement.dataset.image : hero.dataset.wideImage;
  if (!hero.naturalWidth || !candidates.includes(src.href) || src.origin !== location.origin ||
      !/^\/images\/[\w-]+-\d+\.webp$/.test(src.pathname) || !src.pathname.startsWith('/images/' + slot + '-')) {
    throw Error('Invalid hero image ' + src.href);
  }
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}
