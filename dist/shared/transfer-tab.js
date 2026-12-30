// ═══════════ 🚚 تاب نقل الصحون والتعبئة (الجاردنز) — الحساب بـ transfer-core.js ═══════════
// بيقرأ رصيد الفرع من نفس ملف المستويات المرفوع بتاب الجرد (systemData) — ما في رفع ثاني
/* jshint esversion:8 */
(function () {
    if (window.BRANCH_ID !== 'gardens') return;
    const $ = id => document.getElementById(id);
    const sys = () => (typeof systemData !== 'undefined' && systemData) || {};
    let tab = null;
    window.renderTransferTab = function (resuggest) {
        if (!$('trfItems')) return;
        if (!tab) tab = Transfer.create({
            qtyOf: sku => { const v = sys()[sku.toLowerCase()]; return v === undefined ? null : v; },
            nameOf: (sku, def) => { try { return (sysMeta[sku.toLowerCase()] || {}).name || def; } catch (e) { return def; } },
            el: { rule: $('trfRule'), central: $('trfCentral'), items: $('trfItems'), dl: $('trfDl') }
        });
        const has = Object.keys(sys()).length > 0;
        $('trfNote').innerHTML = has
            ? '✅ الأرصدة من ملف المستويات المرفوع بتاب الجرد'
            : '⚠️ ارفع ملف مستويات المخزون أول من تاب «الجرد» (📤 ارفع ملف النظام) وبعدين ارجع هون';
        $('trfNote').className = 'trf-panel trf-note ' + (has ? 'ok' : 'warn');
        tab.render(resuggest);
    };
    window.downloadTransferCsv = () => { if (tab) tab.download(); };

    const showBtn = () => { const b = $('bn-transfer'); if (b) b.style.display = ''; };
    document.addEventListener('DOMContentLoaded', showBtn);
    if (document.readyState !== 'loading') showBtn();
})();
