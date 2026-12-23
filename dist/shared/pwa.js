// تنزيل الموقع كتطبيق على الموبايل + فتحه بدون إنترنت (الشغل نفسه بملف sw.js)
(function () {
    const base = new URL('../', document.currentScript.src).href;
    const tag = (name, attrs) => document.head.appendChild(Object.assign(document.createElement(name), attrs));
    tag('link', { rel: 'apple-touch-icon', href: base + 'icons/apple-touch-icon.png' });
    tag('meta', { name: 'apple-mobile-web-app-title', content: 'الجرد' });
    // رابط السوبر فايزر (?view=1): بلا manifest، عشان الأيقونة عنده تفتح نفس رابط العرض مش الصفحة الرئيسية
    const viewer = new URLSearchParams(location.search).get('view') === '1';
    if (!viewer) tag('link', { rel: 'manifest', href: base + 'manifest.webmanifest' });

    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register(base + 'sw.js').catch(e => console.warn('offline mode off', e));
    // نطلب من المتصفح ما يمسح الجرد المحفوظ لما تمتلي الذاكرة
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

    // كبسة «نزّل التطبيق» بالصفحة الرئيسية
    const btn = () => document.getElementById('installBtn');
    let ask = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (btn()) btn().hidden = false; });
    window.addEventListener('appinstalled', () => { if (btn()) btn().hidden = true; });
    document.addEventListener('click', async e => {
        if (!e.target.closest('#installBtn') || !ask) return;
        ask.prompt();
        await ask.userChoice;
        ask = null;
        btn().hidden = true;
    });
    const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
    document.addEventListener('DOMContentLoaded', () => { const h = document.getElementById('installHint'); if (h && iphone) h.hidden = false; });
})();
