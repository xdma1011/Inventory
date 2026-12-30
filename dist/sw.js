// ═══════════ تشغيل الموقع بدون إنترنت ═══════════
// في نت: كل شي من الموقع (آخر نسخة). ما في نت أو بطيء كثير: آخر نسخة كاملة محفوظة على الجهاز.
// بيانات الجرد نفسها ما إلها علاقة هون — محفوظة بذاكرة المتصفح، والمزامنة بتمر مباشرة للسحابة.
// ملف جديد بالموقع؟ ضيفه لـ FILES عشان يشتغل بدون نت.
const CACHE = 'inventory-v1';
const FONTS = 'inventory-fonts-v1';
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const FILES = [
    'index.html', 'branch-transfer.html', 'manifest.webmanifest',
    'gardens/index.html', 'gardens/data.js', 'marj/index.html', 'marj/data.js', 'central/index.html', 'central/data.js',
    'purchasing/index.html', 'purchasing/data.js', 'purchasing/app.js', 'transfer/index.html',
    'shared/template.html', 'shared/tokens.css', 'shared/style.css', 'shared/theme.css',
    'shared/theme-toggle.js', 'shared/pwa.js', 'shared/supabase-client.js', 'shared/wa-send.js', 'shared/supplier-popup.js', 'shared/version-stamp.js',
    'shared/app.js', 'shared/app-sync.js', 'shared/app-live.js', 'shared/app-sup.js', 'shared/app-export.js', 'shared/app-diff.js', 'shared/app-pad.js',
    'shared/app-barcode.js', 'shared/app-cards.js', 'shared/app-tabs.js', 'shared/app-removed.js', 'shared/app-shop.js', 'shared/transfer-core.js', 'shared/transfer-tab.js',
    'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'icons/apple-touch-icon.png'
];
const abs = f => new URL(f, self.registration.scope).href;
// نفس الملف مهما كان رقم النسخة (?v=...)، والمجلد = index.html تبعه
const keyOf = url => { const u = new URL(url); return u.origin + u.pathname.replace(/\/$/, '/index.html'); };

// كل الملفات مع بعض أو ولا ملف — عشان ما تختلط نسخة قديمة بجديدة
async function refresh() {
    const urls = [...FILES.map(abs), CDN];
    const got = await Promise.all(urls.map(async u => {
        const r = await fetch(u, { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status + ' ' + u);
        return r;
    }));
    const c = await caches.open(CACHE);
    await Promise.all(got.map((r, i) => c.put(i < FILES.length ? keyOf(urls[i]) : CDN, r)));
}
let lastRefresh = 0;
function refreshLater() {
    if (Date.now() - lastRefresh < 60000) return Promise.resolve();
    lastRefresh = Date.now();
    return new Promise(r => setTimeout(r, 3000)).then(refresh).catch(() => { lastRefresh = 0; });
}

self.addEventListener('install', e => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('inventory-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
        .then(() => self.clients.claim())));

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const offlinePages = new Set(); // صفحات انفتحت من النسخة المحفوظة: كل ملفاتها من نفس النسخة

async function serve(e, key) {
    const nav = e.request.mode === 'navigate', page = nav ? e.resultingClientId : e.clientId;
    const saved = await (await caches.open(CACHE)).match(key);
    if (!nav && saved && offlinePages.has(page)) return saved;
    const net = fetch(e.request);
    if (!saved) return net;
    try {
        const r = await withTimeout(net, nav ? 5000 : 10000);
        if (r.status >= 500) throw new Error('server ' + r.status);
        if (nav) e.waitUntil(refreshLater());
        return r;
    } catch (err) {
        net.catch(() => {});
        if (nav && page) offlinePages.add(page);
        return saved;
    }
}
async function serveFont(req) {
    const c = await caches.open(FONTS), hit = await c.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok || r.type === 'opaque') c.put(req, r.clone());
    return r;
}
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    const url = e.request.url;
    if (url.startsWith(self.registration.scope)) e.respondWith(serve(e, keyOf(url)));
    else if (url === CDN) e.respondWith(caches.open(CACHE).then(c => c.match(CDN)).then(r => r || fetch(e.request)));
    else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) e.respondWith(serveFont(e.request));
});
