import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { dependency } from './dependencies.mjs';
import { inspectContrast } from './contrast-render.mjs';
const { chromium } = (await dependency('playwright-core')).default;
import { pages, serve, mobile, executablePath, root, decodeHero } from './server.mjs';

const files = [...pages, '404.html'];
const read = file => readFile(path.join(root, file), 'utf8');
const home = await read('index.html');
const site = new URL(home.match(/<link rel="canonical" href="([^"]+)"/)?.[1]).origin;
const robots = await read('robots.txt');
const locations = [...(await read('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (!/^https?:/.test(site) || !/^User-agent: \*$/mi.test(robots) || !/^Allow: \/$/m.test(robots) ||
    /^Disallow:\s*\//mi.test(robots) || robots.match(/^Sitemap: (\S+)$/m)?.[1] !== site + '/sitemap.xml' ||
    pages.length !== 9 || locations.length !== pages.length ||
    pages.some(file => !locations.includes(site + '/' + (file === 'index.html' ? '' : file)))) {
  throw Error('Inconsistent site origin, robots or sitemap routes');
}
const terms = [
  'AED','per day','daily rate','monthly rate','same day','same-day','24/7','licensed','licence','license',
  'permit','certified','accredited','guarantee','warranty','award','No. 1','best in','leading','our work',
  've' + 'sage','24 hours','round the clock','fleet of','models','latest','brand-new','brand new',
  'deposit','insurance','unlimited','mileage','km','airport','chauffeur','delivery','doorstep','economy',
  'suv','sedan','minivan','luxury','sports car','exotic','supercars','tiktok','linktree','hyundai','kia',
  'nissan','toyota','cheapest','lowest'
];
const banned = new RegExp('(?<![a-z])(?:' + terms.map(term => term.replace('.', '\\.')).join('|') + ')(?![a-z])', 'i');
const reviewCount = /(?:\d[\d,.]*\+?[\s():-]*(?:Google\s+)?reviews?\b|\breviews?[\s():-]*\d)/i;
const hours = /\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:1[0-2]|0?[1-9])\s*[ap]\.?m\b|openingHours|hoursAvailable|\b(?:opening|business|working) hours\b|\bopen\s+\d{1,2}\s*(?:-|to|–)\s*\d/i;
const rating = /\b4\.6\b|\brating(?:Value|Count)?\b|\baggregateRating\b|\breviewCount\b|\d(?:\.\d+)?\s*(?:stars?\b|out of 5\b|on Google\b)/i;
function checkCopy(file, text, visible = false) {
  const normalized = text.replace(/\s+/g,' ').replace(/[‐‑]/g, '-');
  const checks = [banned, reviewCount, hours];
  if (visible) checks.push(/\b\d{4}\b/);
  for (const rule of checks) {
    const match = normalized.match(rule);
    if (match) throw Error(file + ' contains prohibited copy at ' + match[0]);
  }
}

const images = new Set();
for (const file of [...files, 'site.css', 'site.js']) {
  const raw = await read(file);
  const html = file.endsWith('.html');
  const source = html ? raw.replace(/\s(?:href|src|srcset|imagesrcset)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '') : raw;
  checkCopy(file, source);
  if (/\btel:(?!\+971551500555(?=["'\s)]|$))|\bwa\.me\/(?!971551500555(?:\?text=|["'\s)]|$))|\binstagram\.com\/(?!supercarrentacar\/?(?:["'\s)]|$))/i.test(raw)) {
    throw Error('Unrecognised contact URL in ' + file);
  }
  if (html && /mailto:|<form\b/i.test(raw)) throw Error('Unexpected form or email on ' + file);
  if (rating.test(source.replace('<span>4.6 on Google</span>', ''))) throw Error('Unexpected rating on ' + file);
  for (const [,asset] of raw.matchAll(/\b((?:images|fonts)\/[\w./-]+\.(?:webp|jpe?g|png|svg|avif|woff2))\b/gi)) {
    if (asset.startsWith('images/')) images.add(asset.slice(7));
    if (!(await stat(path.join(root,asset))).isFile()) throw Error('Missing asset ' + asset);
  }
}
for (const image of await readdir(path.join(root, 'images'))) {
  if (!images.has(image)) throw Error('Unused image entry ' + image);
}
if ((await stat(path.join(root, 'images/whatsapp-preview.jpg'))).size >= 300000) throw Error('Preview exceeds 300 KB');
const descriptions = new Set();
const widths = [360,390,430];
const {server, origin} = await serve();
const issues = [];
let browser;

function inspectLayout() {
  const errors = [];
  const scope = document.querySelector('dialog[open]') || document.body;
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth ||
      scope.scrollWidth > scope.clientWidth) errors.push('Horizontal overflow');
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (!node.textContent.trim() || node.parentElement.closest('script,style,svg')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (range.getBoundingClientRect().height && node.parentElement.checkVisibility() &&
        parseFloat(getComputedStyle(node.parentElement).fontSize) < 16) {
      errors.push('Small text: ' + node.textContent.trim());
    }
  }
  for (const el of scope.querySelectorAll('a,button,summary,input,select,textarea')) {
    if (!el.checkVisibility({visibilityProperty:true})) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 44) errors.push('Small target: ' + el.outerHTML.slice(0,120));
  }
  const evening = document.querySelector('.closing picture');
  const photo = evening.querySelector('img');
  if (evening.hasAttribute('data-frame') || getComputedStyle(photo).objectFit !== 'cover' ||
      photo.offsetWidth !== evening.offsetWidth || photo.offsetHeight !== evening.offsetHeight)
    errors.push('Closing photo does not fit its frame');
  const footer = document.querySelector('footer');
  for (const summary of footer.querySelectorAll('summary')) {
    if (summary.getBoundingClientRect().height < 56) errors.push('Small footer summary');
  }
  for (const link of footer.querySelectorAll('a')) {
    if (link.checkVisibility() && (link.scrollWidth>link.offsetWidth+1 || link.getBoundingClientRect().right>innerWidth || link.offsetHeight>55)) errors.push('Wrapped or clipped footer link');
    if (getComputedStyle(link).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  }
  if (getComputedStyle(document.documentElement).overflowX!=='clip' || getComputedStyle(document.body).overflowX!=='clip') errors.push('Overflow policy');
  if (footer.querySelector('.big').scrollWidth > footer.querySelector('.big').clientWidth + 1) errors.push('Wordmark overflow');
  return errors;
}

async function inspectReferences({servicePage,site,pages}) {
  const errors = [];
  const urls = new Set();
  const missing = location.pathname === '/404.html';
  const canonical = site + (location.pathname === '/index.html' ? '/' : location.pathname);
  const links = document.querySelectorAll('link[rel=canonical]');
  if (links.length !== 1 || links[0]?.getAttribute('href') !== canonical) errors.push('Invalid canonical URL');
  if (missing !== !!document.querySelector('meta[name=robots][content*=noindex]')) errors.push('Invalid indexing directive');
  if (missing && !document.querySelector('.hero a[href="/"]')) errors.push('Missing return link');
  const preview = site + '/images/whatsapp-preview.jpg';
  function meta(key, expected) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    const tags = document.querySelectorAll('meta[' + attr + '="' + key + '"]');
    const value = tags[0]?.content;
    if (tags.length !== 1 || !value?.trim() || (expected !== undefined && value !== expected)) errors.push('Invalid ' + key);
    return value;
  }
  const description = meta('description');
  meta('theme-color', getComputedStyle(document.documentElement).getPropertyValue('--porcelain').trim());
  meta('og:type', 'website');
  meta('og:site_name', 'Super Car Rent a Car');
  meta('og:url', canonical);
  meta('og:image:width', '1200');
  meta('og:image:height', '630');
  meta('og:image:alt');
  meta('twitter:card', 'summary_large_image');
  for (const name of ['og:', 'twitter:']) {
    meta(name + 'title', document.title);
    meta(name + 'description', description);
    meta(name + 'image', preview);
  }
  const sheets = document.querySelectorAll('link[rel=stylesheet]');
  if (sheets.length !== 1 || sheets[0]?.href !== location.origin + '/site.css' ||
      !document.querySelector('script[defer][src$="site.js"]') || document.querySelector('script[src]:not([defer])')) {
    errors.push('Unexpected stylesheet or script loading');
  }
  for (const name of ['display','body','arabic']) {
    if (!document.querySelector('link[rel=preload][as=font][type="font/woff2"][crossorigin][href$="fonts/' + name + '.woff2"]')) {
      errors.push('Missing font preload ' + name);
    }
  }
  if ([...document.fonts].some(face => face.display !== 'swap')) errors.push('Font display');
  const tel = 'tel:+971551500555';
  const pins = ['https://www.google.com/maps/search/?api=1&query=Super%20Car%20Rent%20a%20Car%20Al%20Jurf%202%20Ajman'];
  const account = 'https://www.instagram.com/supercarrentacar/';
  const route = location.pathname.slice(1).replace(/\.html$/, '') || 'index';
  const topic = {
    '404':'renting a car', index:'renting a car', 'our-cars':'your cars', 'al-jurf-office':'visiting your Al Jurf office',
    'how-to-rent':'how to rent a car', 'renters-guide':"your renter's guide", 'style-inspiration':'the photos in Style inspiration',
    about:'your independent rental office', faq:'your FAQ and booking process', contact:'getting in touch with your office'
  }[route];
  const message = "Hello Super Car Rent a Car, I'd like to ask about "+topic+".";
  const chat = 'https://wa.me/971551500555?text='+encodeURIComponent(message).replaceAll("'",'%27');
  const allowed=[...pins,tel,account,chat];
  function checkReference(value, base, isLink = false) {
    let url;
    try {
      url = new URL(value, base);
    } catch {
      errors.push('Invalid URL ' + value);
      return;
    }
    if (missing && !/^(?:\/|https?:\/\/|tel:)/.test(value) && base === document.baseURI) errors.push('Relative 404 URL ' + value);
    if (url.protocol === 'tel:' && value !== tel) errors.push('Unexpected phone ' + value);
    if (url.hostname === 'wa.me' && value !== chat) errors.push('Unexpected WhatsApp destination ' + value);
    if (/(^|\.)instagram\.com$/i.test(url.hostname) && value !== account) errors.push('Unexpected Instagram destination ' + value);
    if (url.origin === site) url = new URL(url.pathname + url.search + url.hash, location.origin);
    if (isLink && url.origin !== location.origin && !allowed.includes(url.href)) errors.push('Unverified link '+value);
    if (url.origin === location.origin) urls.add(url.href);
    else if (!isLink && !['data:', 'blob:'].includes(url.protocol)) errors.push('Remote asset ' + value);
  }
  for (const el of document.querySelectorAll('[src],[href],[srcset],[imagesrcset],meta[property="og:image"],meta[property="og:url"],meta[name="twitter:image"]')) {
    for (const key of ['src','href','srcset','imagesrcset','content']) {
      const value = el.getAttribute(key);
      if (!value) continue;
      const items = key.endsWith('srcset') ? value.split(',').map(item => item.trim().split(/\s+/)[0]) : [value];
      for (const item of items) checkReference(item, document.baseURI, el.tagName === 'A');
    }
  }
  const visitedSheets = new Set();
  function inspectSheet(sheet) {
    if (visitedSheets.has(sheet)) return;
    visitedSheets.add(sheet);
    const base = sheet.href || document.baseURI;
    for (const rule of sheet.cssRules) {
      for (const match of rule.cssText.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/gi)) checkReference(match[1], base);
      if (rule.styleSheet) inspectSheet(rule.styleSheet);
    }
  }
  for (const sheet of document.styleSheets) inspectSheet(sheet);
  for(const el of document.querySelectorAll('.hero-copy,.hero-copy *:not(svg,path),header,header a,header button.toggle')){
    const style=getComputedStyle(el);
    // The directory uses a solid header and a top rule between groups of links.
    if (missing && el.matches('header, .hero nav section')) continue;
    if(style.backgroundColor!=='rgba(0, 0, 0, 0)' || style.backgroundImage!=='none' || style.boxShadow!=='none' || style.borderStyle!=='none') errors.push('Box behind '+el.tagName);
  }
  const floating = document.querySelector('a.float[hidden][inert]');
  const closing = document.querySelector('.closing');
  const primary = closing.querySelector('a.primary');
  if (!floating || floating.tagName!=='A' || document.querySelectorAll('.float').length!==1 ||
      floating.getAttribute('aria-label')!=='Chat with Super Car Rent a Car on WhatsApp' ||
      !floating.querySelector('svg path') || floating.querySelector('button') ||
      floating.getAttribute('href')!==chat || floating.href!==primary?.href) errors.push('Floating WhatsApp anchor');
  const chats=[...document.querySelectorAll('a[href^="https://wa.me/"]')];
  if(chats.length<3 || chats.some(a=>a.href!==chat || new URL(a.href).searchParams.get('text')!==message)) errors.push('Wrong WhatsApp prefill');
  const calls=[...document.querySelectorAll('a[href^="tel:"]')];
  if(calls.length<3 || calls.some(a=>a.href!==tel || !a.textContent.includes('055 150 0555'))) errors.push('Unexpected telephone');
  const arabic=[...document.querySelectorAll('span[lang=ar][dir=rtl]')];
  const name='سوبر كار لتأجير السيارات';
  if(arabic.length!==1+Number(route==='contact') || !document.querySelector('footer .signature span[lang=ar]') ||
      document.body.textContent.split(name).length-1!==arabic.length ||
      /[\u0600-\u06ff]/.test(document.body.textContent.replaceAll(name,'')) ||
      (route==='contact' && !document.querySelector('main .contact span[lang=ar]'))) errors.push('Arabic name placement');
  const loaded=await document.fonts.load('500 22px "Mada"',name);
  for(const el of arabic) {
    const style=getComputedStyle(el);
    if(el.textContent!==name || style.direction!=='rtl' || !style.fontFamily.includes('Mada') ||
       !loaded.length || loaded[0].status!=='loaded' || style.letterSpacing!=='normal') errors.push('Arabic font and direction');
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.direction='rtl';ctx.font='500 40px "Mada"';
    const joined=ctx.measureText(name).width, separated=ctx.measureText([...name].join('\u200c')).width;
    if(Math.abs(joined-separated)<1 || el.scrollWidth>el.clientWidth+1)errors.push('Arabic text appears disconnected or clipped');
  }
  if(document.querySelector('form'))errors.push('Unexpected form');
  const accounts=[...document.querySelectorAll('a[href*="instagram.com"]')];
  if(accounts.length!==(route==='contact'?3:2) || accounts.some(a=>a.href!==account || (!a.closest('footer') && !a.closest('main .contact')))) errors.push('Unexpected Instagram link');
  if(primary?.href!==chat || closing.querySelector('.phone')?.href!==tel ||
     !closing.innerText.includes('Opening times are confirmed on WhatsApp.')) errors.push('Incomplete closing section');
  if (!document.querySelector('footer .footbar a[href="tel:+971551500555"]')) errors.push('Footer number');
  if (!missing && !document.querySelector('link[rel=preload][as=image][fetchpriority=high]')) errors.push('Missing hero preload');
  if (document.querySelector('.hero :is(button,.primary,a[href^="tel:"],a[href^="https:"])')) errors.push('Unexpected hero action');
  if (document.querySelectorAll('.hero h1').length!==1 || document.querySelectorAll('.hero p').length!==1) errors.push('Hero structure');
  if (!document.querySelector('button.toggle[aria-controls="menu"][aria-expanded="false"][aria-label="Open menu"]') || !document.querySelector('dialog#menu')) errors.push('Menu contract');
  if (route==='how-to-rent' && document.querySelectorAll('.step').length!==8) errors.push('Rental sequence');
  if (route==='faq' && document.querySelectorAll('main details').length!==9) errors.push('Missing questions');
  const ratings = [...document.body.textContent.matchAll(/\b4\.6\b/g)];
  const rating = [...closing.querySelectorAll('.places span')].find(el => el.textContent === '4.6 on Google');
  if (ratings.length!==1 || !rating || rating.childElementCount || rating.closest('a,button') || !rating.checkVisibility()) errors.push('Misplaced rating');
  const mapLinks = [...closing.querySelectorAll('.pin')];
  if (mapLinks.length!==2 || mapLinks.some((a,i)=>a.href!==pins[0] || a.textContent!==(i===1?'Read our reviews on Google':'Open in Google Maps'))) errors.push('Missing contact details');
  const localPins=[...document.querySelectorAll('main > section:not(.closing) .pin')].map(a=>a.href);
  const expectedPins=['contact','al-jurf-office'].includes(route)?pins:[];
  if(localPins.join()!==expectedPins.join()) errors.push('Incorrect office directions');
  if(route==='contact' && document.querySelector('.location address')?.textContent!=='Al Jurf 2, Askan Holding, Shop 2, Shaik Rashid Bin Abdul Aziz Aaemi St, Ajman') errors.push('Contact address');
  if(!closing.textContent.includes('Al Jurf, Ajman')) errors.push('Office area');
  for(const el of document.querySelectorAll('footer summary')) if(el.getBoundingClientRect().height<44) errors.push('Small footer summary');
  for(const el of document.querySelectorAll('footer a')) if(getComputedStyle(el).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  if(!document.querySelector('footer .big[aria-hidden="true"]')) errors.push('Missing decorative wordmark');
  const menuRoutes = [...document.querySelectorAll('#menu nav a')].map(a=>a.pathname);
  const order = pages.map(file => '/' + file);
  if(menuRoutes.join()!==order.join()) errors.push('Menu routes');
  if (missing) {
    const directory = [...document.querySelectorAll('.hero nav a')].map(a => a.pathname === '/' ? '/index.html' : a.pathname);
    if (directory.length !== pages.length || order.some(path => !directory.includes(path))) errors.push('Incomplete 404 directory');
  }
  for (const source of document.querySelectorAll('picture source')) {
    if (!source.sizes || /\bauto\b/.test(source.sizes) || !source.srcset.split(',').every(src => /\.webp\s+\d+w$/.test(src.trim()))) {
      errors.push('Incomplete responsive image source');
    }
  }
  for(const image of document.images){
    const hero=!!image.closest('.hero');
    if(!image.closest('picture') || !image.srcset || !image.sizes || /\bauto\b/.test(image.sizes) || !image.alt.trim() || !image.src.endsWith('.webp') ||
       !image.srcset.split(',').every(src => /\.webp\s+\d+w$/.test(src.trim())) ||
       !(+image.getAttribute('width') > 0 && +image.getAttribute('height') > 0)) errors.push('Incomplete image metadata');
    if(hero ? image.loading==='lazy'||image.fetchPriority!=='high' : image.loading!=='lazy'||image.decoding!=='async') errors.push('Image loading');
  }
  for(const el of document.querySelectorAll('.step picture')) {
    const r=el.getBoundingClientRect();
    if(el.closest('.step').querySelector('.caption').getBoundingClientRect().top < r.bottom-1) errors.push('Portrait must precede step copy');
    if(Math.abs(r.width/r.height-.8)>.015) errors.push('Step image aspect ratio');
  }
  if (servicePage) {
    for (const selector of ['.story','.included','.journey','.finishing','.audience','.faq-section','.enquiry','.closing']) {
      if (!document.querySelector(selector)) errors.push('Missing ' + selector);
    }
    if (document.querySelectorAll('.step').length !== (route==='our-cars'?4:3) || document.querySelectorAll('main details').length !== (route==='our-cars'?5:6)) errors.push('Incomplete service sections');
    if (![...document.querySelectorAll('h2')].some(h => h.textContent === 'Who it’s for')) errors.push('Missing audience');
    const action = document.querySelector('.enquiry a');
    if (action?.href!==chat) errors.push('Service booking action');
  }
  await Promise.all([...urls].map(async href => {
    const url = new URL(href);
    try {
      if (/\.(?:webp|jpg)$/.test(url.pathname)) {
        const image = new Image();
        image.src = href;
        await image.decode();
        if (url.pathname.endsWith('.jpg') && (image.naturalWidth !== 1200 || image.naturalHeight !== 630)) errors.push('Preview size');
        return;
      }
      const response = await fetch(url, {method:url.hash ? 'GET' : 'HEAD'});
      if (!response.ok) {
        errors.push('Missing ' + href);
      } else if (url.hash) {
        const html = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!html.getElementById(decodeURIComponent(url.hash.slice(1)))) errors.push('Missing fragment ' + href);
      }
    } catch (error) {
      errors.push('Cannot check ' + href + ' (' + error.message + ')');
    }
  }));
  return errors;
}

async function inspectDetails(page, report, servicePage) {
  const details = await page.locator('details').all();
  if (servicePage && !details.length) report('Missing service FAQs');
  for (const item of details) {
    const summary = item.locator(':scope > summary');
    const name = await summary.textContent();
    const wasOpen = await item.evaluate(el => el.open);
    await summary.focus();
    await page.keyboard.press('Enter');
    if (await item.evaluate(el => el.open) === wasOpen) report('Enter failed on ' + name);
    await page.keyboard.press('Space');
    if (await item.evaluate(el => el.open) !== wasOpen) report('Space failed on ' + name);
  }
}

try {
  for (const [route,file,code] of [['/', 'index.html', 200], ['/missing/nested/page/', '404.html', 404]]) {
    const response = await fetch(origin + route);
    if (response.status !== code || await response.text() !== await read(file)) issues.push('Wrong response for ' + route);
  }
  browser = await chromium.launch({executablePath,args:['--no-sandbox']});
  const nested = await browser.newPage(mobile(390));
  nested.on('pageerror', error => issues.push('Nested 404 ' + error.message));
  nested.on('response', response => {
    if (response.request().resourceType() !== 'document' && !response.ok()) issues.push('Nested 404 asset ' + response.url());
  });
  await nested.goto(origin + '/missing/nested/page/');
  await nested.evaluate(async () => {
    await Promise.all([document.fonts.ready, document.querySelector('.closing img').decode()]);
    if (!document.styleSheets.length || document.querySelector('.hero a').href !== location.origin + '/') throw Error('Broken nested 404');
  });
  await nested.locator('.toggle').click();
  await nested.locator('#menu').waitFor({state:'visible'});
  await nested.close();
  for (const file of files) {
    const route = '/' + file;
    const servicePage = ['our-cars.html','al-jurf-office.html'].includes(file);
    for (const width of widths) {
      const page = await browser.newPage(mobile(width));
      const report = message => issues.push(route + ' ' + width + ': ' + message);
      page.on('pageerror', error => report(error.message));
      page.on('console', message => {if (message.type() === 'error') report(message.text());});
      page.on('requestfailed', request => report('Failed request ' + request.url() + ' ' + request.failure()?.errorText));
      page.on('response', response => { if (response.status() >= 400) report(response.status() + ' ' + response.url()); });
      page.on('request', request => { if (new URL(request.url()).origin !== origin) report('Remote request ' + request.url()); });
      await page.goto(origin + route);
      await page.evaluate(() => document.fonts.ready);
      if (file !== '404.html') {
        await page.evaluate(decodeHero);
        const coverDownloads=await page.evaluate(()=>{
          const picture=document.querySelector('.hero picture');
          const selected=picture.querySelector('img').currentSrc;
          const names=[picture.dataset.image,picture.querySelector('img').dataset.wideImage].filter(Boolean);
          const requests=performance.getEntriesByType('resource')
            .filter(item=>names.some(slug=>item.name.includes('/images/'+slug+'-')) && item.transferSize>0);
          return {selected,files:requests.map(item=>item.name)};
        });
        if(coverDownloads.files.length!==1 || coverDownloads.files[0]!==coverDownloads.selected) {
          report('Unexpected cover transfer '+JSON.stringify(coverDownloads));
        }
      }
      const {text, annotations, description} = await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.parentElement.closest('script,style,svg')) nodes.push(node.textContent);
        }
        const annotations = [document.title];
        for (const el of document.querySelectorAll('*')) {
          for (const attr of el.attributes) {
            if (/^(?:alt|content|title|aria-.*|data-.*alt)$/.test(attr.name)) annotations.push(attr.value);
          }
        }
        for (const el of document.querySelectorAll('script[type="application/ld+json"]')) annotations.push(el.textContent);
        return {text:nodes.join(' '), annotations:annotations.join(' '), description:document.querySelector('meta[name=description]')?.content};
      });
      checkCopy(file, text.replaceAll('055 150 0555',''), true);
      checkCopy(file, annotations);
      if (rating.test(annotations)) report('Rating outside the closing section');
      if (width === widths[0]) {
        if (descriptions.has(description)) report('Duplicate meta description');
        descriptions.add(description);
      }
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectReferences, {servicePage, site, pages})).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      {
        for(const disclosure of await page.locator('details').all()) {
          await disclosure.evaluate(el=>el.open=true);
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await disclosure.evaluate(el=>el.open=false);
        }
      }
      const floating = page.locator('.float');
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Floating link active at the hero');
      if (file==='index.html') {
        await page.locator('.hero a[href="#story"]').click();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        if (!(await floating.isVisible()) || !await page.locator('header.past-hero').count()) report('Story link left hero in view');
      }
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight - 18));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Link active before hero fully out');
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight + 10));
      await floating.waitFor({state:'visible'});
      if (await floating.evaluate(el => el.inert || el.tagName!=='A' || el.offsetWidth < 44 || el.offsetHeight < 44 || !document.querySelector('header.past-hero') || !el.href.startsWith('https://wa.me/971551500555?text=') || el.href!==document.querySelector('.closing .primary').href || el.getBoundingClientRect().bottom>innerHeight-12 || el.getBoundingClientRect().right>innerWidth-12)) report('Invalid floating link or header after hero');
      if (width===390) {
        await page.emulateMedia({reducedMotion:'reduce'});
        if (file==='index.html') {
          const entries=await page.locator('main .routes a.entry').all();
          if(entries.length!==2 || !await entries[0].evaluate(el=>el.pathname==='/our-cars.html') ||
              !await entries[1].evaluate(el=>el.pathname==='/al-jurf-office.html')) report('Office and car links');
        }
        if (file==='style-inspiration.html') {
          const zoom=page.getByRole('button',{name:'Enlarge image 1'});
          await zoom.click();
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await page.keyboard.press('ArrowRight');
          if (await page.locator('#album picture').getAttribute('data-image')!=='detail-2') report('Album arrow');
          await page.getByRole('button',{name:'Previous image'}).click();
          if (await page.locator('#album picture').getAttribute('data-image')!=='car-coast') report('Album button');
          await page.keyboard.press('Escape');
          await page.waitForFunction(()=>document.querySelectorAll('.gallery > figure picture').length===5 && document.activeElement===document.querySelector('.zoom'));
        }
      }
      if (servicePage && width===390) {
        await page.getByRole('button',{name:'Next detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft>100);
        await page.getByRole('button',{name:'Previous detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft<2);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      if (!await floating.evaluate(el=>el.inert)) report('Floating link not inert on return');
      // On the shorter error page, centring the button brings the cover back into view.
      await page.locator('.closing .primary').evaluate(el => el.scrollIntoView({
        block:document.body.classList.contains('missing') ? 'start' : 'center', behavior:'instant'
      }));
      await floating.waitFor({state:'visible'});
      await inspectDetails(page, report, servicePage);
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      const toggle = page.getByRole('button',{name:'Open menu'});
      await toggle.click();
      if (!await page.getByRole('dialog').isVisible() || await toggle.getAttribute('aria-expanded') !== 'true') report('Menu failed to open');
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      const menuItems=page.locator('#menu a,#menu button');
      await menuItems.last().focus();
      await page.keyboard.press('Tab');
      if(!await menuItems.first().evaluate(el=>el===document.activeElement)) report('Tab escaped menu');
      await page.keyboard.press('Shift+Tab');
      if(!await menuItems.last().evaluate(el=>el===document.activeElement)) report('Shift+Tab escaped menu');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[open]') && document.activeElement === document.querySelector('.toggle'));
      await page.close();
    }
    for(const width of [768,1280]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      await page.goto(origin + route);
      await page.evaluate(()=>document.fonts.ready);
      if (file !== '404.html') await page.evaluate(decodeHero);
      const errors = await page.evaluate(()=>{
        const failures=[];
        if (document.documentElement.scrollWidth>innerWidth) failures.push('Overflow');
        const visible = document.querySelector('footer .columns');
        if (document.querySelector('footer .big').scrollWidth>document.querySelector('footer .big').clientWidth+1) failures.push('Desktop wordmark width');
        if (visible.querySelectorAll(':scope > div').length!==3 || !visible.offsetHeight || document.querySelector('footer .compact').offsetHeight) failures.push('Desktop footer');
        for(const a of visible.querySelectorAll('a')) if(a.offsetHeight<44 || a.offsetWidth<44 || a.getBoundingClientRect().right>innerWidth+1 || getComputedStyle(a).textDecorationLine!=='none' || a.scrollWidth>a.offsetWidth+1) failures.push('Footer links');
        for(const [i,step] of [...document.querySelectorAll('.step')].entries()) {
          const img = step.querySelector('picture').getBoundingClientRect();
          const label = step.querySelector('.caption').getBoundingClientRect();
          if (Math.abs(img.width/img.height-.8)>.015 || (img.left<label.left)!==(i%2===0)) failures.push('Step layout');
        }
        return failures;
      });
      if(width===1280 && file==='index.html') {
        const entries=await page.locator('.routes a.entry').all();
        if(entries.length!==2) errors.push('Service links');
        for(const entry of entries){
          await entry.focus();
          if(!await entry.evaluate(el=>el.matches(':focus') && el.querySelector('picture') && ['/our-cars.html','/al-jurf-office.html'].includes(el.pathname))) errors.push('Service destination');
        }
      }
      issues.push(...errors.map(e=>route+' '+width+': '+e));
      await page.close();
    }
    if (servicePage) {
      const page = await browser.newPage({...mobile(390), javaScriptEnabled:false});
      await page.goto(origin + route);
      await inspectDetails(page, message => issues.push(route + ' without JavaScript: ' + message), true);
      await page.close();
    }
    console.log(route, widths.join('/'));
  }
} finally {
  await browser?.close();
  server.close();
}
console.log(issues.length ? issues.join('\n') : 'ALL OK at 360/390/430 on all ' + files.length + ' pages including 404. Verified copy, metadata, layout, contrast, keyboard, menu, footer, Arabic joining, WhatsApp prefills, telephone, Maps, Instagram, images and links.');
process.exitCode = issues.length ? 1 : 0;
