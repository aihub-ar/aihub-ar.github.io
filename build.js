// AIHub static generator — preview-v2/build.js
// Reads data/tools.json (single source of truth) and:
//  1. regenerates the embedded CATS/TOOLS arrays in preview-v2/index.html (same content)
//  2. generates preview-v2/category/<cat.id>/index.html for all 86 categories
//  3. generates preview-v2/sitemap.xml (home + 86 categories + guides if present)
// Usage: node build.js   (paths are resolved from this file's directory)
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const SITE = 'https://aihub-ar.github.io';
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

function fail(msg) { console.error('BUILD FAIL: ' + msg); process.exit(1); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }

const data = JSON.parse(fs.readFileSync(path.join(DIR, 'data/tools.json'), 'utf8'));
const CATS = data.cats, TOOLS = data.tools;
if (TOOLS.length !== 1378 || CATS.length !== 86) fail('tools.json must hold 1378/86, got ' + TOOLS.length + '/' + CATS.length);

const indexPath = path.join(DIR, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');

// ---------- shared bits extracted from index.html (design stays in sync) ----------
const styleMatch = indexHtml.match(/<style>[\s\S]*?<\/style>/);
if (!styleMatch) fail('no <style> block in index.html');
const STYLE = styleMatch[0];
const footerMatch = indexHtml.match(/<footer>[\s\S]*?<\/footer>/);
if (!footerMatch) fail('no <footer> in index.html');
const FOOTER_HTML = footerMatch[0];
function constStr(name) {
  const m = indexHtml.match(new RegExp('var ' + name + " = '([^']*)';"));
  if (!m) fail('constant ' + name + ' not found in index.html');
  return m[1];
}
const VERIFIED = constStr('VERIFIED');
const EXT = constStr('EXT');
function strAr(key) {
  const arStart = indexHtml.indexOf('var STR');
  const arEnd = indexHtml.indexOf('en:{', arStart);
  const m = indexHtml.slice(arStart, arEnd).match(new RegExp(key + ':"([^"]*)"'));
  if (!m) fail('STR ar key ' + key + ' not found');
  return m[1];
}
const T_VISIT = strAr('visit');       // زيارة الموقع
const T_FEATURED = strAr('featured'); // مميزة
const T_RANK = strAr('rank');         // المركز
const T_TOOLS_WORD = strAr('tools_word'); // أداة

// ---------- serializers matching the embedded-array style ----------
function serVal(v) { return JSON.stringify(v); }
function serObj(o) { return '{' + Object.keys(o).map(k => k + ':' + serVal(o[k])).join(',') + '}'; }
function serArr(name, arr) { return 'var ' + name + ' = [\n  ' + arr.map(serObj).join(',\n  ') + '\n];'; }

// ---------- 1. regenerate embedded arrays in index.html ----------
function replaceArray(html, name, arr) {
  const start = html.indexOf('var ' + name + ' = [');
  if (start < 0) fail('var ' + name + ' not found in index.html');
  const end = html.indexOf('\n];', start);
  if (end < 0) fail('end of ' + name + ' array not found');
  return html.slice(0, start) + serArr(name, arr) + html.slice(end + 3);
}
indexHtml = replaceArray(indexHtml, 'CATS', CATS);
indexHtml = replaceArray(indexHtml, 'TOOLS', TOOLS);
const staticFootCats = CATS.map(c => '<a href="/category/' + c.id + '/">' + esc(c.ar) + '</a>').join('');
indexHtml = indexHtml.replace(/<div id="footCats">[\s\S]*?<\/div>/, '<div id="footCats">' + staticFootCats + '</div>');
indexHtml = indexHtml.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>\n?/g, ''); // Dec 8 fix: hreflang pointed at a ?lang=en copy of the same page — generator must keep it out
fs.writeFileSync(indexPath, indexHtml);

// verify regeneration: re-parse and deep-compare
function parseArrays(text) {
  function arr(name) {
    const s = text.indexOf('var ' + name + ' = [');
    const e = text.indexOf('\n];', s);
    return new Function(text.slice(s, e + 3) + '; return ' + name + ';')();
  }
  return { CATS: arr('CATS'), TOOLS: arr('TOOLS') };
}
const check = parseArrays(fs.readFileSync(indexPath, 'utf8'));
if (JSON.stringify(check.CATS) !== JSON.stringify(CATS) || JSON.stringify(check.TOOLS) !== JSON.stringify(TOOLS)) {
  fail('regenerated arrays differ from tools.json');
}
console.log('[1/3] index.html arrays regenerated from tools.json (1378/86, identical content)');

// ---------- helpers for category pages ----------
const PRICE_AR = { free: 'مجاني', freemium: 'مجاني جزئيًا', paid: 'مدفوع' };
const PRICE_EN = { free: 'Free', freemium: 'Freemium', paid: 'Paid' };
// Category pages that link to a guide (only truly related categories)
const GUIDE_LINKS = [
  { slug: 'best-midjourney-alternatives', label: 'بدائل Midjourney لتوليد الصور', cats: ['image', 'design', 'photo'] },
  { slug: 'best-arabic-ai-voice', label: 'تحويل النص إلى صوت عربي', cats: ['audio', 'podcasts'] },
  { slug: 'best-ai-video-generators', label: 'صناعة الفيديو والمونتاج', cats: ['video'] }
];
function initial(name) {
  return name.replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || name.charAt(0);
}
function visitUrl(tool) { return tool.aff || tool.url; }
function visitRel(tool) { return tool.aff ? 'noopener sponsored nofollow' : 'noopener'; }
function cardStatic(tool, rank) {
  let tags = '';
  if (rank) tags += '<span class="rank-tag">' + esc(T_RANK) + ' ' + rank + '</span>';
  else if (tool.feat) tags += '<span class="feat-tag">★ ' + esc(T_FEATURED) + '</span>';
  return '<article class="card" data-name="' + escAttr(tool.name) + '" data-price="' + tool.price + '" tabindex="0" role="button" aria-label="' + escAttr(tool.name) + '">'
    + tags
    + '<div class="avatar" style="background:' + tool.color + '">' + initial(tool.name) + '</div>'
    + '<h3>' + esc(tool.name) + ' ' + VERIFIED + '</h3>'
    + '<div class="cat-name">' + esc(currentCatName) + '</div>'
    + '<p class="desc">' + esc(tool.ar) + '</p>'
    + '<div class="card-foot"><span class="price-badge price-' + tool.price + '">' + esc(PRICE_AR[tool.price]) + '</span>'
    + '<a class="visit-btn" href="' + escAttr(visitUrl(tool)) + '" target="_blank" rel="' + visitRel(tool) + '" data-visit="1">' + EXT + ' ' + esc(T_VISIT) + '</a></div>'
    + '</article>';
}
let currentCatName = '';
function catTools(id) { return TOOLS.filter(t => t.cat === id); }
function topNames(tools) {
  const sorted = tools.slice().sort((a, b) => {
    const fa = a.feat ? 0 : 1, fb = b.feat ? 0 : 1;
    if (fa !== fb) return fa - fb;
    const ta = a.top || 99, tb = b.top || 99;
    if (ta !== tb) return ta - tb;
    return a.name.localeCompare(b.name);
  });
  return sorted.slice(0, 3).map(t => t.name);
}
function introText(cat, tools) {
  const n = tools.length;
  const pc = { free: 0, freemium: 0, paid: 0 };
  tools.forEach(t => pc[t.price]++);
  const names = topNames(tools);
  let famous;
  if (n === 1) famous = 'الأداة الوحيدة في هذا التصنيف حاليًا هي ' + names[0] + '.';
  else if (n === 2) famous = 'أدوات هذا التصنيف: ' + names.join(' و') + '.';
  else famous = 'من أشهر أدوات هذا التصنيف: ' + names.slice(0, 2).join('، ') + ' و' + names[2] + '.';
  return 'تصنيف ' + cat.ar + ' (' + cat.en + ') يضم ' + n + ' أداة ذكاء اصطناعي، منها ' + pc.free + ' مجانية بالكامل و' + pc.freemium + ' بخطة مجانية جزئية و' + pc.paid + ' مدفوعة. ' + famous + ' تصفّح الأدوات أدناه وقارن بينها من حيث السعر والشرح، وافتح أي أداة من رابطها الرسمي مباشرة.';
}
const bySize = CATS.map(c => ({ c, n: catTools(c.id).length })).sort((a, b) => b.n - a.n);
function relatedCats(cat, idx) {
  const prev = CATS[(idx - 1 + CATS.length) % CATS.length];
  const next = CATS[(idx + 1) % CATS.length];
  const out = [prev, next];
  bySize.forEach(x => {
    if (out.length >= 6) return;
    if (x.c.id !== cat.id && out.indexOf(x.c) === -1) out.push(x.c);
  });
  return out;
}
const SEARCH_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
const GLOBE_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
const EXTRA_CSS = '<style>\n'
  + 'a.lang-btn{text-decoration:none}\n'
  + '.crumbs{font-size:.85rem;color:var(--muted);margin:20px 0 0}\n'
  + '.crumbs a{color:var(--accent);text-decoration:none}\n'
  + '.cat-hero{text-align:center;padding:26px 0 8px}\n'
  + '.cat-hero h1{font-size:clamp(1.7rem,4.5vw,2.6rem);margin:14px 0 6px;line-height:1.35}\n'
  + '.cat-hero .sub{color:var(--muted);max-width:680px;margin:8px auto 0;line-height:1.8}\n'
  + '.cat-intro{max-width:780px;margin:20px auto 0;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:18px 20px;line-height:1.9;text-align:start}\n'
  + '.related{margin-top:36px}\n'
  + '.related h2{font-size:1.1rem;margin-bottom:12px}\n'
  + '.rel-chips{display:flex;flex-wrap:wrap;gap:8px}\n'
  + '.rel-chips a{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:20px;padding:8px 14px;font-size:.88rem;text-decoration:none}\n'
  + '.rel-chips a:hover{border-color:var(--accent);color:var(--accent)}\n'
  + 'form.cat-search{max-width:520px;margin:20px auto 0}\n'
  + '.price-filter{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 4px}\n'
  + '.price-filter button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:20px;padding:8px 14px;font-size:.88rem;cursor:pointer;font-family:inherit}\n'
  + '.price-filter button:hover{border-color:var(--accent);color:var(--accent)}\n'
  + '.price-filter button.active{background:var(--accent);color:#fff;border-color:var(--accent)}\n'
  + '.price-empty{display:none;text-align:center;color:var(--muted);padding:26px 0}\n'
  + '</style>';

function headerHtml() {
  return '<header class="topbar"><div class="wrap topbar-in">'
    + '<a class="brand" href="/"><span class="brand-mark">AI</span><span class="brand-name">دليل الذكاء الاصطناعي<small>AI TOOLS DIRECTORY</small></span></a>'
    + '<nav class="nav">'
    + '<a href="/">الرئيسية</a>'
    + '<a href="/#all">القائمة الكاملة</a>'
    + '<a href="/#categories">التصنيفات</a>'
    + '<a href="/#guides">الأدلة</a>'
    + '<a href="/#featured">المميزة</a>'
    + '<a href="/#top10">الأشهر عالميًا</a>'
    + '<a href="/#latest">أحدث الأدوات</a>'
    + '<a href="/#faq">أسئلة شائعة</a>'
    + '</nav>'
    + '<div class="top-actions"><a class="lang-btn" href="/?lang=en" aria-label="Switch language">' + GLOBE_SVG + '<span>English</span></a></div>'
    + '</div></header>';
}
function footerHtml() {
  let f = FOOTER_HTML
    .replace(/href="#/g, 'href="/#')
    .replace(/<div id="footCats">[\s\S]*?<\/div>/,
      CATS.map(c => '<a href="/category/' + c.id + '/">' + esc(c.ar) + '</a>').join(''));
  return f;
}
function categoryPage(cat, idx) {
  const tools = catTools(cat.id);
  const n = tools.length;
  const url = SITE + '/category/' + cat.id + '/';
  const title = cat.ar + ' | ' + cat.en + ' — ' + n + ' أداة AI | AIHub';
  let desc = 'أفضل أدوات ' + cat.ar + ' (' + cat.en + '): ' + n + ' أداة ذكاء اصطناعي مشروحة بالعربي، منها ' + topNames(tools).join('، ') + ' — قارن الأسعار وجرّب مجانًا على AIHub.';
  if (desc.length > 160) desc = desc.slice(0, 157) + '…';
  currentCatName = cat.ar;
  const pc = { free: 0, freemium: 0, paid: 0 };
  tools.forEach(t => pc[t.price]++);
  const guidesForCat = GUIDE_LINKS.filter(g => g.cats.indexOf(cat.id) !== -1);
  const cards = tools.map(t => cardStatic(t, t.top || 0)).join('\n      ');
  const rel = relatedCats(cat, idx);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: 'التصنيفات', item: SITE + '/#categories' },
        { '@type': 'ListItem', position: 3, name: cat.ar }
      ]},
      { '@type': 'CollectionPage', '@id': url, url: url, name: cat.ar + ' | AIHub', description: desc, inLanguage: 'ar',
        isPartOf: { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'AIHub' } },
      { '@type': 'ItemList', itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'SoftwareApplication', name: t.name, url: t.url, applicationCategory: cat.en,
          offers: { '@type': 'Offer', description: PRICE_EN[t.price] } }
      }))}
    ]
  };
  return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n'
    + '<meta charset="utf-8" />\n'
    + '<meta name="google-site-verification" content="ChSeQYuu1EwWRnlX_suwjliDrPkWyNh5sdPlaASYopw" />\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />\n'
    + '<meta name="color-scheme" content="light dark" />\n'
    + '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n'
    + '<link rel="shortcut icon" type="image/svg+xml" href="/favicon.svg" />\n'
    + '<title>' + esc(title) + '</title>\n'
    + '<meta name="description" content="' + escAttr(desc) + '" />\n'
    + '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />\n'
    + '<meta name="theme-color" content="#12263f" />\n'
    + '<link rel="canonical" href="' + url + '" />\n'
    + '<meta property="og:type" content="website" />\n'
    + '<meta property="og:site_name" content="AIHub — AI Tools Directory" />\n'
    + '<meta property="og:url" content="' + url + '" />\n'
    + '<meta property="og:title" content="' + escAttr(title) + '" />\n'
    + '<meta property="og:description" content="' + escAttr(desc) + '" />\n'
    + '<meta property="og:image" content="' + SITE + '/assets/og-cover.jpg" />\n'
    + '<meta property="og:locale" content="ar_EG" />\n'
    + '<meta name="twitter:card" content="summary_large_image" />\n'
    + '<meta name="twitter:title" content="' + escAttr(title) + '" />\n'
    + '<meta name="twitter:description" content="' + escAttr(desc) + '" />\n'
    + '<meta name="twitter:image" content="' + SITE + '/assets/og-cover.jpg" />\n'
    + '<script type="application/ld+json">' + JSON.stringify(ld) + '</' + 'script>\n'
    + STYLE + '\n' + EXTRA_CSS + '\n</head>\n<body>\n'
    + headerHtml() + '\n'
    + '<main id="top"><div class="wrap">\n'
    + '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/#categories">التصنيفات</a> / ' + esc(cat.ar) + '</p>\n'
    + '<div class="cat-hero">\n'
    + '<span class="hero-pill">' + n + ' ' + esc(T_TOOLS_WORD) + ' · ' + esc(cat.en) + '</span>\n'
    + '<h1>' + esc(cat.ar) + '</h1>\n'
    + '<p class="sub">' + esc(cat.en) + ' — ' + n + ' أداة ذكاء اصطناعي مشروحة بالعربي</p>\n'
    + '</div>\n'
    + '<p class="cat-intro">' + esc(introText(cat, tools)) + '</p>\n'
    + '<form class="filter-card cat-search" action="/" method="get" role="search">'
    + '<label class="search-box">' + SEARCH_SVG + '<input name="q" type="search" placeholder="ابحث في كل الأدوات…" autocomplete="off" /></label>'
    + '<button class="chip" type="submit">بحث</button></form>\n'
    + '<section id="all" style="margin-top:26px"><div class="sec-head"><h2>كل أدوات ' + esc(cat.ar) + '</h2>'
    + '<p>' + n + ' ' + esc(T_TOOLS_WORD) + ' — اضغط على أي أداة لزيارة موقعها الرسمي</p></div>\n'
    + '<div class="price-filter" role="group" aria-label="فلترة حسب السعر">'
    + '<button type="button" data-filter="all" class="active">الكل (' + n + ')</button>'
    + '<button type="button" data-filter="free">مجاني (' + pc.free + ')</button>'
    + '<button type="button" data-filter="freemium">مجاني جزئيًا (' + pc.freemium + ')</button>'
    + '<button type="button" data-filter="paid">مدفوع (' + pc.paid + ')</button></div>\n'
    + '<p class="price-empty">لا توجد أدوات بهذا السعر في هذا التصنيف.</p>\n'
    + '<div class="grid">\n      ' + cards + '\n    </div></section>\n'
    + '<section class="related"><h2>تصنيفات ذات صلة</h2><div class="rel-chips">'
    + rel.map(c => '<a href="/category/' + c.id + '/">' + esc(c.ar) + '</a>').join('')
    + '<a href="/#categories">عرض كل التصنيفات ←</a></div></section>\n'
    + (guidesForCat.length ? '<section class="related"><h2>أدلة ذات صلة</h2><div class="rel-chips">'
    + guidesForCat.map(g => '<a href="/guides/' + g.slug + '/">' + esc(g.label) + '</a>').join('')
    + '</div></section>\n' : '')
    + '</div></main>\n'
    + footerHtml() + '\n<script>(function(){var f=document.querySelector(".price-filter");if(!f)return;var cards=document.querySelectorAll(".grid .card");var empty=document.querySelector(".price-empty");f.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;f.querySelectorAll("button").forEach(function(x){x.classList.toggle("active",x===b)});var v=b.getAttribute("data-filter");var shown=0;cards.forEach(function(c){var ok=v==="all"||c.getAttribute("data-price")===v;c.style.display=ok?"":"none";if(ok)shown++;});if(empty)empty.style.display=shown?"none":"block";});})();</script>\n</body>\n</html>\n';
}

// ---------- 2. generate category pages ----------
let pages = 0;
CATS.forEach((cat, idx) => {
  const dir = path.join(DIR, 'category', cat.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), categoryPage(cat, idx));
  pages++;
});
console.log('[2/3] category pages generated: ' + pages + ' (preview-v2/category/<id>/index.html)');

// ---------- 3. sitemap (home + categories + guides if present) ----------
const guideDirs = [];
const guidesRoot = path.join(DIR, 'guides');
if (fs.existsSync(guidesRoot)) {
  fs.readdirSync(guidesRoot).forEach(d => {
    if (fs.existsSync(path.join(guidesRoot, d, 'index.html'))) guideDirs.push(d);
  });
}
let sm = '<?xml version="1.0" encoding="UTF-8"?>\n'
  + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + '  <url>\n    <loc>' + SITE + '/</loc>\n    <lastmod>' + TODAY + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n';
CATS.forEach(c => {
  sm += '  <url>\n    <loc>' + SITE + '/category/' + c.id + '/</loc>\n    <lastmod>' + TODAY + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n';
});
const hasGuidesIndex = fs.existsSync(path.join(guidesRoot, 'index.html'));
if (hasGuidesIndex) {
  sm += '  <url>\n    <loc>' + SITE + '/guides/</loc>\n    <lastmod>' + TODAY + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n';
}
guideDirs.forEach(g => {
  sm += '  <url>\n    <loc>' + SITE + '/guides/' + g + '/</loc>\n    <lastmod>' + TODAY + '</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n';
});
sm += '</urlset>\n';
fs.writeFileSync(path.join(DIR, 'sitemap.xml'), sm);
console.log('[3/3] sitemap.xml generated: 1 home + ' + CATS.length + ' categories' + (hasGuidesIndex ? ' + 1 guides index' : '') + (guideDirs.length ? ' + ' + guideDirs.length + ' guides' : ' (no guides yet)') + ' = ' + (1 + CATS.length + (hasGuidesIndex ? 1 : 0) + guideDirs.length) + ' URLs');
console.log('BUILD OK');
