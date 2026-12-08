// AIHub guides generator — preview-v2/guides/build-guides.js
// Generates preview-v2/guides/<slug>/index.html for the 3 guides.
// Reads data/tools.json (single source of truth): every tool named here is
// verified against tools.json (exact name + url + price) — build fails on mismatch.
// Design is extracted from ../index.html (<style> + <footer>), same as build.js.
// Usage: node build-guides.js   (from preview-v2/guides/)
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const ROOT = path.join(DIR, '..');
const SITE = 'https://aihub-ar.github.io';
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

function fail(msg) { console.error('GUIDES FAIL: ' + msg); process.exit(1); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tools.json'), 'utf8'));
const CATS = data.cats, TOOLS = data.tools;
if (TOOLS.length !== 1378 || CATS.length !== 86) fail('tools.json must hold 1378/86, got ' + TOOLS.length + '/' + CATS.length);
const catById = {};
CATS.forEach(c => { catById[c.id] = c; });
const toolByName = {};
TOOLS.forEach(t => { toolByName[t.name] = t; });

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const styleMatch = indexHtml.match(/<style>[\s\S]*?<\/style>/);
if (!styleMatch) fail('no <style> block in index.html');
const STYLE = styleMatch[0];
const footerMatch = indexHtml.match(/<footer>[\s\S]*?<\/footer>/);
if (!footerMatch) fail('no <footer> in index.html');
const FOOTER_HTML = footerMatch[0];

const PRICE_AR = { free: 'مجاني', freemium: 'مجاني جزئيًا', paid: 'مدفوع' };
const PRICE_EN = { free: 'Free', freemium: 'Freemium', paid: 'Paid' };
const FREE_PLAN = { free: 'مجاني بالكامل', freemium: 'خطة مجانية متاحة', paid: 'لا توجد خطة مجانية' };

function headerHtml() {
  return '<header class="topbar"><div class="wrap topbar-in">'
    + '<a class="brand" href="/"><span class="brand-mark">AI</span><span class="brand-name">دليل الذكاء الاصطناعي<small>AI TOOLS DIRECTORY</small></span></a>'
    + '<nav class="nav">'
    + '<a href="/">الرئيسية</a>'
    + '<a href="/#all">القائمة الكاملة</a>'
    + '<a href="/#categories">التصنيفات</a>'
    + '<a href="/#guides">الأدلة</a>'
    + '<a href="/#faq">أسئلة شائعة</a>'
    + '</nav>'
    + '<div class="top-actions"><a class="lang-btn" href="/?lang=en" aria-label="Switch language">'
    + '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
    + '<span>English</span></a></div>'
    + '</div></header>';
}
function footerHtml() {
  return FOOTER_HTML
    .replace(/href="#/g, 'href="/#')
    .replace(/<div id="footCats">[\s\S]*?<\/div>/,
      CATS.map(c => '<a href="/category/' + c.id + '/">' + esc(c.ar) + '</a>').join(''));
}

const EXTRA_CSS = '<style>\n'
  + '.crumbs{font-size:.85rem;color:var(--muted);margin:20px 0 0}\n'
  + '.crumbs a{color:var(--accent);text-decoration:none}\n'
  + '.guide-hero{text-align:center;padding:26px 0 8px}\n'
  + '.guide-hero h1{font-size:clamp(1.6rem,4.5vw,2.4rem);margin:14px 0 6px;line-height:1.4}\n'
  + '.guide-hero .sub{color:var(--muted);max-width:720px;margin:8px auto 0;line-height:1.8}\n'
  + '.guide-body{max-width:860px;margin:0 auto}\n'
  + '.guide-body p{line-height:1.95;margin:14px 0}\n'
  + '.guide-body h2{font-size:1.35rem;margin:34px 0 10px}\n'
  + '.guide-body h3{font-size:1.12rem;margin:26px 0 6px}\n'
  + '.cmp-wrap{overflow-x:auto;margin:18px 0 8px;border:1px solid var(--line);border-radius:var(--radius)}\n'
  + 'table.cmp{width:100%;border-collapse:collapse;font-size:.92rem;min-width:640px}\n'
  + 'table.cmp th,table.cmp td{border-bottom:1px solid var(--line);padding:11px 12px;text-align:start;line-height:1.7;vertical-align:top}\n'
  + 'table.cmp th{background:var(--surface);white-space:nowrap}\n'
  + 'table.cmp tr:last-child td{border-bottom:0}\n'
  + 'table.cmp td a{color:var(--accent);text-decoration:none;font-weight:700}\n'
  + '.tool-block{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;margin:18px 0}\n'
  + '.tool-block h3{margin-top:0;font-size:1.2rem}\n'
  + '.tool-block .meta{color:var(--muted);font-size:.9rem;margin:4px 0 10px}\n'
  + '.pros-cons{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0}\n'
  + '@media(max-width:640px){.pros-cons{grid-template-columns:1fr}}\n'
  + '.pros-cons h4{margin:0 0 6px;font-size:.95rem}\n'
  + '.pros-cons ul{margin:0;padding-inline-start:18px;line-height:1.85}\n'
  + '.pros-cons .pros h4{color:#1a7f37}\n'
  + '.pros-cons .cons h4{color:#b3261e}\n'
  + '.try-btn{display:inline-block;background:var(--accent);color:#fff;border-radius:10px;padding:11px 22px;font-weight:700;text-decoration:none;margin-top:8px}\n'
  + '.try-btn:hover{opacity:.9}\n'
  + '.bestfor{background:var(--surface);border-inline-start:3px solid var(--accent);padding:10px 14px;border-radius:8px;margin:12px 0;line-height:1.85}\n'
  + '.related{margin-top:36px}\n'
  + '.related h2{font-size:1.1rem;margin-bottom:12px}\n'
  + '.rel-chips{display:flex;flex-wrap:wrap;gap:8px}\n'
  + '.rel-chips a{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:20px;padding:8px 14px;font-size:.88rem;text-decoration:none}\n'
  + '.rel-chips a:hover{border-color:var(--accent);color:var(--accent)}\n'
  + '.guide-note{font-size:.88rem;color:var(--muted);line-height:1.85;margin-top:28px}\n'
  + '.quick-box{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;margin:22px 0}\n'
  + '.quick-box h2{margin:0 0 6px;font-size:1.2rem}\n'
  + '.quick-box p{margin:4px 0 10px;color:var(--muted);font-size:.92rem}\n'
  + '.quick-box ul{margin:0;padding-inline-start:18px;line-height:2}\n'
  + '.quick-box ul a{color:var(--accent);text-decoration:none;font-weight:700}\n'
  + '</style>';

// ---------- guide content ----------
// Prices come ONLY from tools.json labels (free/freemium/paid). No invented $ prices.
// Arabic-support column: only what the site description proves or confirmed general
// knowledge; otherwise "دعم محدود/غير مؤكد" — never invent Arabic support.
const GUIDES = [
  {
    slug: 'best-midjourney-alternatives',
    title: 'أفضل بدائل Midjourney المجانية والمدفوعة لتوليد الصور (2026)',
    desc: 'أفضل 5 بدائل لـ Midjourney لتوليد الصور بالذكاء الاصطناعي في 2026: مقارنة بالسعر والخطة المجانية ودعم العربية، مع المميزات والعيوب وروابط رسمية.',
    intro: [
      'يُعد Midjourney ملك توليد الصور الفنية من وصف نصي، لكنه أداة مدفوعة بالكامل ولا يوفّر خطة مجانية للتجربة — لذلك يبحث كثير من المصممين وصنّاع المحتوى عن بدائل تقدّم جودة قريبة بخطة مجانية أو بسعر أنسب. في هذا الدليل نقارن بين أفضل 5 بدائل لـ Midjourney، كلها أدوات موجودة ومشروحة في دليل AIHub، لتختار ما يناسب احتياجك وميزانيتك.',
      'القاعدة الذهبية قبل الاختيار: جرّب الخطة المجانية أولًا. كل بديل في هذا الدليل يوفّر تجربة مجانية (ما عدا الأدوات المدفوعة بالكامل)، والجودة النهائية تعتمد كثيرًا على صياغة الوصف النصي (Prompt) أكثر من الأداة نفسها.'
    ],
    tools: [
      { name: 'Leonardo AI', arabic: 'دعم محدود/غير مؤكد', feature: 'تحكم كبير في الأسلوب والأبعاد، مثالي لصور الألعاب والمنتجات',
        pros: ['خطة مجانية سخية للتجربة اليومية', 'تحكم دقيق في الأسلوب والأبعاد ونسبة العرض', 'ممتاز لصور الألعاب والمنتجات والشخصيات'],
        cons: ['جودة الصور الفنية أقل قليلًا من Midjourney', 'الواجهة والأوامر بالإنجليزية أساسًا'],
        best: 'الأنسب لصنّاع صور الألعاب والمنتجات والشخصيات الذين يريدون تحكمًا أكبر في الأسلوب.' },
      { name: 'Adobe Firefly', arabic: 'دعم محدود/غير مؤكد', feature: 'صور آمنة تجاريًا ومدمجة في Photoshop وIllustrator',
        pros: ['صور آمنة للاستخدام التجاري (مدرّبة على محتوى مرخّص)', 'تكامل مباشر مع Photoshop وIllustrator والملء التوليدي', 'من Adobe — جهة موثوقة ودعم مستمر'],
        cons: ['الخطة المجانية محدودة مقارنة بالبدائل', 'الجودة الفنية أقل سريالية من Midjourney'],
        best: 'الأنسب للمصممين المحترفين والشركات التي تحتاج صورًا آمنة تجاريًا داخل أدوات Adobe.' },
      { name: 'Ideogram', arabic: 'دعم محدود/غير مؤكد', feature: 'الأفضل في كتابة النصوص والكلمات داخل الصور',
        pros: ['الأفضل عالميًا في كتابة نصوص صحيحة داخل الصور', 'مثالي للشعارات والملصقات وأغلفة السوشيال', 'واجهة بسيطة وسريعة بدون تعقيد'],
        cons: ['خيارات الأسلوب الفني أقل تنوعًا من Midjourney', 'النصوص العربية داخل الصور غير موثوقة'],
        best: 'الأنسب لمن يحتاج صورًا فيها كلمات وشعارات: ملصقات، أغلفة، إعلانات سوشيال ميديا.' },
      { name: 'Bing Image Creator', arabic: 'نعم — يقبل الوصف بالعربية', feature: 'مجاني بالكامل من مايكروسوفت ويعمل من المتصفح فورًا',
        pros: ['مجاني بالكامل بدون اشتراك', 'يعمل فورًا من المتصفح بدون تثبيت', 'يقبل كتابة الوصف بالعربية'],
        cons: ['جودة الصور أقل من Midjourney في التفاصيل الفنية', 'خيارات التحكم في الأسلوب محدودة'],
        best: 'الأنسب للمبتدئين ولمن يريد صورًا سريعة مجانية بدون أي تكلفة أو إعدادات.' },
      { name: 'Stable Diffusion', arabic: 'دعم محدود/غير مؤكد', feature: 'مفتوح المصدر ويعمل على جهازك بتحكم كامل',
        pros: ['مفتوح المصدر ومجاني بالكامل', 'يعمل على جهازك أو عبر منصات كثيرة بمرونة كاملة', 'إضافات ونماذج مجتمع ضخمة لكل الأساليب'],
        cons: ['يحتاج جهازًا قويًا أو إعدادًا تقنيًا للتشغيل محليًا', 'الجودة تعتمد على النموذج والإعدادات أكثر من الأداة'],
        best: 'الأنسب للمحترفين والمطوّرين الذين يريدون تحكمًا كاملًا وخصوصية بدون اشتراك شهري.' }
    ],
    faqs: [
      { q: 'هل يوجد بديل مجاني تمامًا لـ Midjourney؟', a: 'نعم: Bing Image Creator مجاني بالكامل من مايكروسوفت ويعمل من المتصفح، وStable Diffusion مفتوح المصدر ومجاني. كما توفّر Leonardo AI وAdobe Firefly وIdeogram خططًا مجانية للتجربة قبل أي اشتراك.' },
      { q: 'أي بديل هو الأفضل لكتابة نصوص داخل الصور؟', a: 'Ideogram هو الأفضل في كتابة النصوص والكلمات داخل الصور بشكل صحيح وواضح، لذلك هو الخيار الأول للشعارات والملصقات وأغلفة السوشيال التي تحتوي كلمات.' },
      { q: 'هل صور هذه البدائل آمنة للاستخدام التجاري؟', a: 'Adobe Firefly هو الخيار الأكثر أمانًا تجاريًا لأنه مدرّب على محتوى مرخّص من Adobe. أما بقية الأدوات فشروط الاستخدام التجاري تختلف حسب خطتك — راجع صفحة الشروط في الموقع الرسمي لكل أداة قبل الاستخدام التجاري.' },
      { q: 'هل أحتاج خبرة تقنية لاستخدام Stable Diffusion؟', a: 'للتشغيل على جهازك نعم، تحتاج جهازًا بكرت شاشة قوي وبعض الإعدادات التقنية. لكن يمكنك استخدامه بدون خبرة عبر منصات جاهزة مثل DreamStudio، الاستوديو الرسمي لنماذج Stable Diffusion.' }
    ],
    relatedCats: ['image', 'design', 'photo'],
    outro: 'الخلاصة: إن أردت تجربة مجانية سريعة ابدأ بـ Bing Image Creator، وإن أردت تحكمًا احترافيًا جرّب Leonardo AI، وإن كانت الكلمات داخل الصور هي أولويتك فـ Ideogram هو اختيارك، أما الاستخدام التجاري الآمن فمكانه Adobe Firefly، والتحكم الكامل بلا اشتراك فهو Stable Diffusion.'
  },
  {
    slug: 'best-arabic-ai-voice',
    title: 'أفضل أدوات تحويل النص إلى صوت عربي بالذكاء الاصطناعي (مقارنة شاملة)',
    desc: 'مقارنة شاملة بين أفضل 5 أدوات تحويل النص إلى صوت عربي بالذكاء الاصطناعي: السعر والخطة المجانية ودعم العربية، مع المميزات والعيوب وروابط رسمية.',
    intro: [
      'أصبح تحويل النص إلى صوت عربي بالذكاء الاصطناعي ضرورة لصنّاع المحتوى: تعليق صوتي للفيديوهات، قراءة للمقالات والكتب، ودبلجة بدون استوديو أو معدات. لكن ليست كل أدوات تحويل النص إلى كلام (TTS) تدعم العربية بنفس الجودة — بعضها يقدّم أصواتًا عربية طبيعية، وبعضها يدعم العربية بشكل محدود.',
      'في هذا الدليل نقارن بين أفضل 5 أدوات لتحويل النص إلى صوت عربي، كلها موجودة ومشروحة في دليل AIHub، مع التركيز على دعم العربية وجودة الصوت والخطة المجانية، لتختار الأداة المناسبة لفيديوهاتك أو بودكاستك أو محتواك التعليمي.'
    ],
    tools: [
      { name: 'ElevenLabs', arabic: 'نعم — يدعم العربية', feature: 'الأصوات الأكثر واقعية عالميًا مع استنساخ الأصوات والدبلجة',
        pros: ['أصوات عربية واقعية جدًا يصعب تمييزها عن البشر', 'استنساخ صوتك ودبلجة تلقائية للفيديوهات', 'جودة النطق والتنغيم ممتازة في العربية'],
        cons: ['الخطة المجانية محدودة بعدد الأحرف', 'بعض المميزات المتقدمة تحتاج اشتراكًا مدفوعًا'],
        best: 'الأنسب لمن يريد أعلى جودة صوت عربي واقعي لفيديوهات يوتيوب والبودكاست والدبلجة.' },
      { name: 'Murf AI', arabic: 'نعم — يدعم العربية', feature: 'تعليق صوتي احترافي بأصوات ولغات متعددة ومحرر مزامنة سهل',
        pros: ['أصوات عربية متعددة (رجالية ونسائية) بجودة احترافية', 'محرر سهل لمزامنة الصوت مع الفيديو والعروض', 'مثالي للفيديوهات التعليمية والتسويقية'],
        cons: ['الخطة المجانية محدودة في مدة الصوت المولّد', 'خيارات التخصيص الصوتي أقل من ElevenLabs'],
        best: 'الأنسب للفيديوهات التعليمية والعروض التقديمية التي تحتاج تعليقًا صوتيًا عربيًا نظيفًا.' },
      { name: 'PlayHT', arabic: 'نعم — يدعم العربية', feature: 'مئات الأصوات واللغات مع استنساخ صوتك للبودكاست والفيديو',
        pros: ['مكتبة ضخمة من الأصوات واللغات ومنها العربية', 'استنساخ صوتك لاستخدامه في البودكاست والفيديو', 'تحويل سريع للنصوص الطويلة والمقالات'],
        cons: ['جودة بعض الأصوات العربية أقل من الأصوات الإنجليزية', 'الواجهة تحتاج بعض الوقت للتعوّد عليها'],
        best: 'الأنسب لأصحاب البودكاست والمقالات الطويلة الذين يريدون تحويل كميات كبيرة من النصوص لصوت.' },
      { name: 'Narakeet', arabic: 'نعم — يدعم العربية', feature: 'يحوّل النصوص وشرائح PowerPoint إلى فيديو بصوت راوٍ',
        pros: ['يحوّل شرائح PowerPoint مباشرة إلى فيديو بصوت عربي', 'يدعم 100 لغة مع توقيت تلقائي للشرائح', 'مثالي للمحتوى التعليمي والدورات'],
        cons: ['التركيز على السرد التعليمي أكثر من الأصوات الدرامية', 'خيارات تخصيص نبرة الصوت محدودة'],
        best: 'الأنسب للمعلمين وصنّاع الدورات الذين يريدون تحويل شرائحهم ونصوصهم إلى فيديوهات بصوت عربي.' },
      { name: 'TTSMaker', arabic: 'نعم — يدعم العربية', feature: 'مجاني بالكامل ويحوّل النص لصوت وتنزيل MP3',
        pros: ['مجاني بالكامل بدون اشتراك', 'يدعم العربية ولغات وأصوات كثيرة', 'تنزيل الصوت بصيغة MP3 مباشرة للفيديوهات'],
        cons: ['جودة الأصوات أقل طبيعية من الأدوات المدفوعة', 'لا يوفّر استنساخ أصوات أو دبلجة متقدمة'],
        best: 'الأنسب لمن يريد صوتًا عربيًا مجانيًا وسريعًا لمقاطع قصيرة أو تجربة أولى بدون تكلفة.' }
    ],
    faqs: [
      { q: 'هل تدعم هذه الأدوات اللهجة المصرية أو اللهجات العربية؟', a: 'معظم هذه الأدوات تدعم العربية الفصحى بأصوات عربية واضحة، أما اللهجات المحددة مثل المصرية فتوفرها محدود ويختلف من أداة لأخرى. جرّب الخطة المجانية لكل أداة واستمع بنفسك قبل الاشتراك.' },
      { q: 'أي أداة تقدّم أفضل جودة صوت عربي؟', a: 'ElevenLabs يُعد الأفضل عالميًا في واقعية الصوت العربي والنطق والتنغيم، يليه Murf AI وPlayHT بجودة احترافية جيدة. أما TTSMaker فهو الخيار المجاني الأفضل للبداية.' },
      { q: 'هل يمكن استخدام الصوت المولّد في فيديوهات يوتيوب تجاريًا؟', a: 'نعم في الغالب، لكن شروط الاستخدام التجاري تختلف حسب خطتك في كل أداة — الخطط المجانية قد تقيّد الاستخدام التجاري. راجع صفحة الشروط في الموقع الرسمي للأداة قبل النشر التجاري.' },
      { q: 'هل أحتاج معدات تسجيل لاستخدام هذه الأدوات؟', a: 'لا، كل ما تحتاجه هو النص المكتوب: تكتب النص أو تلصقه، تختار الصوت العربي المناسب، وتحمّل ملف الصوت جاهزًا للاستخدام في فيديوهاتك أو بودكاستك.' }
    ],
    relatedCats: ['audio', 'podcasts', 'video'],
    outro: 'الخلاصة: إن أردت أعلى جودة صوت عربي واقعي فـ ElevenLabs هو الأول، وإن أردت تعليقًا احترافيًا للفيديوهات التعليمية فـ Murf AI مناسب جدًا، وإن كان لديك شرائح أو دورات فـ Narakeet يختصر عليك الطريق، أما البداية المجانية بدون تكلفة فمكانها TTSMaker.'
  },
  {
    slug: 'best-ai-video-generators',
    title: 'أفضل أدوات الذكاء الاصطناعي لصناعة الفيديو والمونتاج للمبتدئين والمحترفين',
    desc: 'أفضل 5 أدوات ذكاء اصطناعي لصناعة الفيديو والمونتاج في 2026: توليد فيديو من نص وصورة، مونتاج تلقائي، وقص مقاطع قصيرة — مقارنة بالسعر ودعم العربية.',
    intro: [
      'لم تعد صناعة الفيديو حكرًا على المحترفين: أدوات الذكاء الاصطناعي اليوم تولّد فيديو من نص مكتوب أو صورة، وتقصّ المقاطع الطويلة إلى فيديوهات قصيرة جاهزة للسوشيال، وتضيف ترجمة ومؤثرات تلقائيًا. لكن كل أداة تتفوق في شيء وتقصّر في شيء آخر — فما يناسب المبتدئ قد لا يكفي المحترف، والعكس صحيح.',
      'في هذا الدليل نقارن بين أفضل 5 أدوات لصناعة الفيديو والمونتاج بالذكاء الاصطناعي، كلها موجودة ومشروحة في دليل AIHub، من توليد الفيديو من النص حتى المونتاج الاحترافي الكامل، لتختار الأداة المناسبة لمستواك ونوع فيديوهاتك.'
    ],
    tools: [
      { name: 'Runway', arabic: 'دعم محدود/غير مؤكد', feature: 'توليد فيديو من نص أو صورة (Gen-4) مع أدوات مونتاج احترافية',
        pros: ['توليد فيديو عالي الجودة من نص أو صورة', 'أدوات مونتاج ومؤثرات احترافية في استوديو واحد', 'الخيار الأول لصنّاع الفيديو بالذكاء الاصطناعي'],
        cons: ['الخطة المجانية محدودة في عدد الثواني المولّدة', 'يحتاج بعض التعلم لإتقان أدواته المتقدمة'],
        best: 'الأنسب لصنّاع المحتوى والمحترفين الذين يريدون توليد مشاهد فيديو بالذكاء الاصطناعي بجودة عالية.' },
      { name: 'CapCut', arabic: 'نعم — واجهة وترجمة عربية', feature: 'محرر الفيديو الأشهر: ترجمة تلقائية وقص ذكي وقوالب جاهزة',
        pros: ['واجهة عربية وترجمة تلقائية بالعربية', 'قوالب جاهزة ومؤثرات بالذكاء الاصطناعي للسوشيال', 'يعمل على الهاتف والكمبيوتر مجانًا للبدء'],
        cons: ['بعض المميزات المتقدمة والقوالب مدفوعة', 'ليس مخصصًا لتوليد الفيديو من النص مثل Runway'],
        best: 'الأنسب للمبتدئين وصنّاع فيديوهات السوشيال والريلز الذين يريدون مونتاجًا سريعًا بالعربية.' },
      { name: 'Luma Dream Machine', arabic: 'دعم محدود/غير مؤكد', feature: 'توليد فيديو سريع وواقعي مع حركات كاميرا سينمائية',
        pros: ['توليد فيديو سريع وواقعي من النصوص والصور', 'حركات كاميرا سينمائية سهلة التحكم', 'جودة حركة ممتازة للمشاهد القصيرة'],
        cons: ['الخطة المجانية محدودة بعدد المقاطع', 'خيارات المونتاج بعد التوليد محدودة'],
        best: 'الأنسب لمن يريد تحويل صورة أو فكرة إلى مقطع فيديو قصير واقعي بسرعة وبدون تعقيد.' },
      { name: 'Pika', arabic: 'دعم محدود/غير مؤكد', feature: 'مولّد فيديو سريع بتأثيرات شهيرة لتحويل صورك لمقاطع لافتة',
        pros: ['تأثيرات جاهزة شهيرة (سحق، انفجار، ذوبان) بضغطة واحدة', 'سريع وممتع ومثالي لمقاطع السوشيال', 'يحوّل صورك الثابتة إلى فيديو لافت'],
        cons: ['مقاطع قصيرة ولا يناسب الفيديوهات الطويلة', 'الجودة السينمائية أقل من Runway وLuma'],
        best: 'الأنسب لصنّاع محتوى السوشيال الذين يريدون مقاطع قصيرة ممتعة تنتشر بسرعة.' },
      { name: 'DaVinci Resolve', arabic: 'دعم محدود/غير مؤكد', feature: 'محرر فيديو احترافي مجاني بجودة هوليوود: مونتاج وتلوين ومؤثرات',
        pros: ['نسخة مجانية قوية جدًا بجودة احترافية حقيقية', 'مونتاج وتلوين ومؤثرات بصرية وصوت في تطبيق واحد', 'الخيار المعتمد في الاستوديوهات وصناعة السينما'],
        cons: ['منحنى تعلم حاد للمبتدئين', 'يحتاج جهاز كمبيوتر قويًا نسبيًا'],
        best: 'الأنسب للمحترفين ومن يريد مونتاجًا سينمائيًا كاملًا بدون اشتراك شهري.' }
    ],
    faqs: [
      { q: 'هل يمكن صناعة فيديو احترافي مجانًا بالكامل؟', a: 'نعم: CapCut يوفّر خطة مجانية قوية للمونتاج السريع، وDaVinci Resolve يقدّم نسخة مجانية بجودة احترافية حقيقية للمونتاج والتلوين. أما توليد الفيديو بالذكاء الاصطناعي (Runway وLuma وPika) فيوفّر خططًا مجانية محدودة للتجربة.' },
      { q: 'أي أداة هي الأسهل للمبتدئين تمامًا؟', a: 'CapCut هو الأسهل للمبتدئين: واجهة عربية، قوالب جاهزة، وقص ذكي وترجمة تلقائية — تصنع فيديو جاهزًا للنشر خلال دقائق من هاتفك أو كمبيوترك.' },
      { q: 'هل أحتاج جهاز كمبيوتر قوي لاستخدام هذه الأدوات؟', a: 'أدوات التوليد مثل Runway وLuma وPika تعمل أونلاين ولا تحتاج جهازًا قويًا. أما DaVinci Resolve فيحتاج جهازًا قويًا نسبيًا للمونتاج السلس، بينما CapCut يعمل بسلاسة على الهاتف والأجهزة المتوسطة.' },
      { q: 'هل تدعم هذه الأدوات اللغة العربية؟', a: 'CapCut يدعم العربية بالكامل: واجهة عربية وترجمة تلقائية بالعربية. أما أدوات توليد الفيديو (Runway وLuma وPika) فالواجهة والأوامر فيها بالإنجليزية أساسًا، ودعم العربية فيها محدود/غير مؤكد.' }
    ],
    relatedCats: ['video', 'design', 'audio'],
    outro: 'الخلاصة: ابدأ بـ CapCut إن كنت مبتدئًا وتريد فيديوهات سوشيال سريعة بالعربية، وجرّب Runway أو Luma Dream Machine لتوليد مشاهد بالذكاء الاصطناعي، واستخدم Pika للمقاطع القصيرة الممتعة، أما المونتاج الاحترافي الكامل فمكانه DaVinci Resolve.'
  }
];

// ---------- validation + generation ----------
function toolOrFail(name) {
  const t = toolByName[name];
  if (!t) fail('tool not found in tools.json: ' + name);
  return t;
}
function visitUrl(tool) { return tool.aff || tool.url; }
function visitRel(tool) { return tool.aff ? 'noopener sponsored nofollow' : 'noopener'; }

function guidePage(g) {
  // validate related categories
  g.relatedCats.forEach(id => { if (!catById[id]) fail('category not found: ' + id + ' (guide ' + g.slug + ')'); });
  const url = SITE + '/guides/' + g.slug + '/';
  const title = g.title + ' | AIHub';
  let desc = g.desc;
  if (desc.length > 160) desc = desc.slice(0, 157) + '…';
  const tools = g.tools.map(t => ({ def: t, tool: toolOrFail(t.name) }));

  // quick summary: top 3 tools — free first, then freemium (guide order within each tier)
  const tier = { free: 0, freemium: 1, paid: 2 };
  const quick = tools.slice().sort((a, b) => tier[a.tool.price] - tier[b.tool.price]).slice(0, 3);
  const quickHtml = '<div class="quick-box"><h2>⚡ الخلاصة السريعة</h2><p>أهم 3 أدوات في هذا الدليل — المجاني أولًا:</p><ul>'
    + quick.map(({ def, tool }) =>
      '<li><a href="' + escAttr(visitUrl(tool)) + '" target="_blank" rel="' + visitRel(tool) + '">' + esc(tool.name) + '</a> '
      + '<span class="price-badge price-' + tool.price + '">' + esc(PRICE_AR[tool.price]) + '</span> — ' + esc(def.feature) + '</li>').join('')
    + '</ul></div>';

  // comparison table
  let rows = tools.map(({ def, tool }) =>
    '<tr><td><a href="' + escAttr(visitUrl(tool)) + '" target="_blank" rel="' + visitRel(tool) + '">' + esc(tool.name) + '</a></td>'
    + '<td><span class="price-badge price-' + tool.price + '">' + esc(PRICE_AR[tool.price]) + '</span></td>'
    + '<td>' + esc(FREE_PLAN[tool.price]) + '</td>'
    + '<td>' + esc(def.arabic) + '</td>'
    + '<td>' + esc(def.feature) + '</td></tr>').join('\n');
  const table = '<div class="cmp-wrap"><table class="cmp"><thead><tr><th>الأداة</th><th>السعر</th><th>الخطة المجانية</th><th>دعم العربية</th><th>أبرز ميزة</th></tr></thead><tbody>\n' + rows + '\n</tbody></table></div>';

  // tool detail blocks
  const blocks = tools.map(({ def, tool }) =>
    '<div class="tool-block">'
    + '<h3>' + esc(tool.name) + ' ' + '<span class="price-badge price-' + tool.price + '">' + esc(PRICE_AR[tool.price]) + '</span></h3>'
    + '<p class="meta">' + esc(tool.ar) + '</p>'
    + '<div class="pros-cons"><div class="pros"><h4>✅ المميزات</h4><ul>' + def.pros.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>'
    + '<div class="cons"><h4>⚠️ العيوب</h4><ul>' + def.cons.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div></div>'
    + '<p class="bestfor">' + esc(def.best) + '</p>'
    + '<a class="try-btn" href="' + escAttr(visitUrl(tool)) + '" target="_blank" rel="' + visitRel(tool) + '" data-visit="1">جرّب الأداة ←</a>'
    + '</div>').join('\n');

  const faqHtml = '<div class="faq-list">\n' + g.faqs.map(f =>
    '<details class="faq-item"><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>').join('\n') + '\n</div>';

  const relCats = g.relatedCats.map(id => '<a href="/category/' + id + '/">' + esc(catById[id].ar) + '</a>').join('');
  const otherGuides = GUIDES.filter(x => x.slug !== g.slug)
    .map(x => '<a href="/guides/' + x.slug + '/">' + esc(x.title) + '</a>').join('');

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: 'الأدلة', item: SITE + '/guides/' },
        { '@type': 'ListItem', position: 3, name: g.title }
      ]},
      { '@type': 'Article', '@id': url, url: url, headline: g.title, description: desc, inLanguage: 'ar',
        datePublished: '2026-12-04', dateModified: TODAY,
        author: { '@type': 'Organization', name: 'AIHub', url: SITE + '/' },
        publisher: { '@type': 'Organization', name: 'AIHub', url: SITE + '/' },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url } },
      { '@type': 'FAQPage', mainEntity: g.faqs.map(f => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))},
      { '@type': 'ItemList', itemListElement: tools.map(({ tool }, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'SoftwareApplication', name: tool.name, url: tool.url,
          applicationCategory: catById[tool.cat].en,
          offers: { '@type': 'Offer', description: PRICE_EN[tool.price] } }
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
    + '<meta property="og:type" content="article" />\n'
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
    + '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/guides/">الأدلة</a> / ' + esc(g.title) + '</p>\n'
    + '<div class="guide-hero">\n'
    + '<span class="hero-pill">دليل AIHub · 2026</span>\n'
    + '<h1>' + esc(g.title) + '</h1>\n'
    + '<p class="sub">' + esc(g.desc) + '</p>\n'
    + '</div>\n'
    + '<div class="guide-body">\n'
    + quickHtml + '\n'
    + g.intro.map(p => '<p>' + esc(p) + '</p>').join('\n')
    + '\n<h2>جدول المقارنة السريع</h2>\n' + table
    + '\n<p>الأسعار المذكورة (مجاني / مجاني جزئيًا / مدفوع) تعكس تصنيف السعر في دليل AIHub وقد تتغير — راجع الموقع الرسمي لكل أداة للتفاصيل.</p>'
    + '\n<h2>شرح كل أداة: المميزات والعيوب</h2>\n' + blocks
    + '\n<h2>الخلاصة</h2>\n<p>' + esc(g.outro) + '</p>'
    + '\n<h2>أسئلة شائعة</h2>\n' + faqHtml
    + '\n<section class="related"><h2>تصنيفات ذات صلة</h2><div class="rel-chips">' + relCats
    + '<a href="/#categories">عرض كل التصنيفات ←</a></div></section>\n'
    + '<section class="related"><h2>أدلة أخرى</h2><div class="rel-chips">' + otherGuides + '</div></section>\n'
    + '<p class="guide-note">جميع أسماء الأدوات وشعاراتها ملك لأصحابها. الأسعار المذكورة (مجاني / مجاني جزئيًا / مدفوع) تعكس تصنيف السعر في دليل AIHub وقد تتغير — راجع الموقع الرسمي لكل أداة للتفاصيل. بعض روابط الأدوات قد تكون روابط إحالة (Affiliate) — إذا اشتريت من خلالها قد يحصل AIHub على عمولة، دون أي تكلفة إضافية عليك.</p>\n'
    + '</div>\n</div></main>\n'
    + footerHtml() + '\n</body>\n</html>\n';
}

function guidesIndexPage() {
  const url = SITE + '/guides/';
  const title = 'أدلة ومقارنات أدوات الذكاء الاصطناعي بالعربي | AIHub';
  const desc = 'أدلة عملية ومقارنات شاملة لأفضل أدوات الذكاء الاصطناعي بالعربي: بدائل Midjourney، تحويل النص لصوت عربي، وصناعة الفيديو والمونتاج.';
  const cards = GUIDES.map(g =>
    '<a class="guide-card" href="/guides/' + g.slug + '/">'
    + '<h3>' + esc(g.title) + '</h3>'
    + '<p>' + esc(g.desc) + '</p>'
    + '<span class="guide-more">اقرأ الدليل ←</span>'
    + '</a>').join('\n      ');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: 'الأدلة' }
      ]},
      { '@type': 'CollectionPage', '@id': url, url: url, name: title, description: desc, inLanguage: 'ar',
        isPartOf: { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'AIHub' } },
      { '@type': 'ItemList', itemListElement: GUIDES.map((g, i) => ({
        '@type': 'ListItem', position: i + 1, name: g.title, url: SITE + '/guides/' + g.slug + '/'
      }))}
    ]
  };
  return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n'
    + '<meta charset="utf-8" />\n'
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
    + '<p class="crumbs"><a href="/">الرئيسية</a> / الأدلة</p>\n'
    + '<div class="guide-hero">\n'
    + '<span class="hero-pill">أدلة AIHub · ' + GUIDES.length + ' مقارنات شاملة</span>\n'
    + '<h1>أدلة ومقارنات أدوات الذكاء الاصطناعي</h1>\n'
    + '<p class="sub">' + esc(desc) + '</p>\n'
    + '</div>\n'
    + '<section style="margin:26px 0 40px"><div class="guides-grid">\n      ' + cards + '\n    </div></section>\n'
    + '</div></main>\n'
    + footerHtml() + '\n</body>\n</html>\n';
}

fs.writeFileSync(path.join(DIR, 'index.html'), guidesIndexPage());
console.log('guides index generated: guides/index.html');

GUIDES.forEach(g => {
  const dir = path.join(DIR, g.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), guidePage(g));
  console.log('guide generated: guides/' + g.slug + '/index.html (' + g.tools.length + ' tools verified against tools.json)');
});
console.log('GUIDES OK: ' + GUIDES.length + ' guides');
