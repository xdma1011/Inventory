// ═══════════ 🚚 تاب نقل الصحون والتعبئة (الجاردنز) ═══════════
// بيقرأ الأرصدة من نفس ملف المستويات المرفوع بتاب الجرد (systemData) — ما في رفع ثاني
/* jshint esversion:8 */
(function () {
    if (window.BRANCH_ID !== 'gardens') return;
    // per = عدد الحبات بالوحدة (كرتونة/ربطة) ، minLeft = أقل رصيد مقبول بعد التحويل ، with = أغطية بتتحول بنفس العدد
    const TRANSFER_ITEMS = [
        { sku: 'sk-0042', name: 'تعبئة كشري', unit: 'كرتونة', per: 300, minLeft: 150, with: [{ sku: 'sk-0095', name: 'غطاء تعبئة كشري' }] },
        { sku: 'sk-0091', name: 'تعبئة ام علي', unit: 'ربطة', per: 125, minLeft: 1 },
        { sku: 'sk-0092', name: 'تعبئة باشميل', unit: 'ربطة', per: 125, minLeft: 1 }
    ];
    const units = {}, manual = {};
    const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
    const qtyOf = sku => { const v = (typeof systemData !== 'undefined' && systemData) ? systemData[sku.toLowerCase()] : undefined; return v === undefined ? null : v; };
    const nameOf = (sku, def) => { try { return (sysMeta[sku.toLowerCase()] || {}).name || def; } catch (e) { return def; } };
    const suggest = it => { const q = qtyOf(it.sku); return q === null ? 0 : Math.max(0, Math.ceil((it.minLeft - q) / it.per)); };

    window.trfStep = function (sku, d) { manual[sku] = true; units[sku] = Math.max(0, (units[sku] || 0) + d); window.renderTransferTab(false); };

    window.renderTransferTab = function (resuggest) {
        const box = document.getElementById('trfItems');
        if (!box) return;
        const has = typeof systemData !== 'undefined' && systemData && Object.keys(systemData).length > 0;
        document.getElementById('trfNote').innerHTML = has
            ? '✅ الأرصدة من ملف المستويات المرفوع بتاب الجرد'
            : '⚠️ ارفع ملف مستويات المخزون أول من تاب «الجرد» (📤 ارفع ملف النظام) وبعدين ارجع هون';
        document.getElementById('trfNote').className = 'trf-panel trf-note ' + (has ? 'ok' : 'warn');
        document.getElementById('trfRule').innerHTML = '<b>القاعدة:</b> بنحوّل أقل عدد وحدات كاملة بحيث الرصيد بعد التحويل يصير:<br>' +
            TRANSFER_ITEMS.map(it => `• ${it.name}: <b>${fmt(it.minLeft)}</b> حبة على الأقل (${it.unit} = ${fmt(it.per)} حبة)` +
                (it.with ? ` — ومعها ${it.with.map(w => w.name).join('، ')} بنفس العدد` : '')).join('<br>') +
            '<br>وبتقدر تزيد أو تنقص بالأزرار قبل التنزيل.';
        let any = false;
        box.innerHTML = TRANSFER_ITEMS.map(it => {
            const q = qtyOf(it.sku);
            if (q === null) return `<div class="trf-item"><div class="trf-iname">${it.name}<span class="trf-isku">${it.sku}</span></div><div class="trf-lines">ما إله رصيد بالملف</div></div>`;
            if (resuggest || units[it.sku] === undefined) { if (!manual[it.sku] || resuggest) { units[it.sku] = suggest(it); if (resuggest) manual[it.sku] = false; } }
            const n = units[it.sku] || 0, pcs = n * it.per, after = q + pcs;
            if (n > 0) any = true;
            const withLine = (it.with && n > 0) ? `<div class="trf-with">+ ${it.with.map(w => `${w.name}: <b>${fmt(pcs)}</b> حبة`).join('، ')}</div>` : '';
            return `<div class="trf-item ${n > 0 ? 'go' : ''}">
                <div class="trf-top">
                    <div class="trf-iname">${it.name}<span class="trf-isku">${it.sku}</span></div>
                    <div class="trf-stepper"><button type="button" onclick="trfStep('${it.sku}', -1)">−</button><span class="trf-n">${n} ${it.unit}</span><button type="button" onclick="trfStep('${it.sku}', 1)">+</button></div>
                </div>
                <div class="trf-lines">الرصيد الحالي: <b class="${q < 0 ? 'trf-neg' : ''}">${fmt(q)}</b> حبة<br>
                يتحول: <b>${fmt(pcs)}</b> حبة &nbsp;→&nbsp; بعد التحويل: <b class="${after < 0 ? 'trf-neg' : 'trf-pos'}">${fmt(after)}</b> حبة</div>
                ${withLine}
            </div>`;
        }).join('');
        document.getElementById('trfDl').disabled = !any;
    };

    window.downloadTransferCsv = function () {
        const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
        const lines = ['name,sku,storage_quantity,ingredients_quantity'];
        TRANSFER_ITEMS.forEach(it => {
            const pcs = (units[it.sku] || 0) * it.per;
            if (qtyOf(it.sku) === null || pcs <= 0) return;
            lines.push([nameOf(it.sku, it.name), it.sku, pcs, ''].map(csvCell).join(','));
            (it.with || []).forEach(w => lines.push([nameOf(w.sku, w.name), w.sku, pcs, ''].map(csvCell).join(',')));
        });
        const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `transfer_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        // بعد ما ينزل الملف: صفحة التحويلات بفوديكس مباشرة
        const transfersUrl = 'https://console.foodics.com/inventory/transfers';
        setTimeout(() => { if (!window.open(transfersUrl, '_blank')) location.href = transfersUrl; }, 500);
    };

    document.addEventListener('DOMContentLoaded', () => { const b = document.getElementById('bn-transfer'); if (b) b.style.display = ''; });
    if (document.readyState !== 'loading') { const b = document.getElementById('bn-transfer'); if (b) b.style.display = ''; }
})();
