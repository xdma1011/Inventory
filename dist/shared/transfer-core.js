// ═══════════ 🚚 تحويل الصحون والتعبئة من المركزي — الكود المشترك ═══════════
// بتستعمله صفحة التحويل (transfer/index.html) وتبويب «نقل الصحون» بالجاردنز (transfer-tab.js)
/* jshint esversion:8 */
const Transfer = (function () {
    // ─── الإعدادات — عدّل هون بس ───
    // per = عدد الحبات بالوحدة (كرتونة/ربطة) ، minLeft = أقل رصيد مقبول بالفرع بعد التحويل ، with = أغطية بتتحول بنفس العدد
    const ITEMS = [
        { sku: 'sk-0042', name: 'تعبئة كشري', unit: 'كرتونة', per: 300, minLeft: 150, with: [{ sku: 'sk-0095', name: 'غطاء تعبئة كشري' }] },
        { sku: 'sk-0091', name: 'تعبئة ام علي', unit: 'ربطة', per: 125, minLeft: 1 },
        { sku: 'sk-0092', name: 'تعبئة باشميل', unit: 'ربطة', per: 125, minLeft: 1 }
    ];
    const ALL_SKUS = ITEMS.flatMap(it => [it.sku, ...(it.with || []).map(w => w.sku)]);
    const CENTRAL_LEVELS = 'https://console.foodics.com/reports/inventory-levels?filter%5Bbranches%5D%5B0%5D=9c0a203d-ae38-47af-b92d-e82b529db298';
    // نفس مفتاح ملف النظام اللي بيرفعه جرد المركزي (applySystemData) — ملف واحد للكل
    const KEY = 'purchasing_qty_central_v1', MOVED_KEY = 'central_transfer_at_v1';
    const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
    const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

    // ─── قراءة ملف فوديكس (CSV، أو XLS اللي هو فعلياً جدول HTML) ───
    function decodeBuffer(buf) {
        const b = new Uint8Array(buf);
        if (b[0] === 0x50 && b[1] === 0x4B) throw new Error('ملف Excel حقيقي (xlsx) — صدّره من فوديكس CSV أو XLS');
        if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
        if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf);
        const u = new TextDecoder('utf-8').decode(buf);
        if (!u.includes('\uFFFD')) return u;
        try { return new TextDecoder('windows-1256').decode(buf); } catch (e) { return u; }
    }
    const toNum = s => { const q = parseFloat(String(s || '0').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, '')); return isNaN(q) ? 0 : q; };
    function splitLine(line, sep) {
        const res = []; let cur = '', inQ = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; continue; }
            if (ch === sep && !inQ) { res.push(cur); cur = ''; continue; }
            cur += ch;
        }
        res.push(cur);
        return res.map(c => c.trim());
    }
    function rowsToStock(rows) {
        const out = {}; let si = -1, qi = -1, ni = -1, branch = '';
        rows.forEach(cells => {
            if (!cells.length) return;
            if (cells[0] === 'الفروع' && cells[1]) { branch = cells[1]; return; }
            const low = cells.map(c => c.toLowerCase());
            const hs = low.findIndex(h => h === 'sku' || h.includes('رمز'));
            const hq = low.findIndex(h => h.includes('quantity') || h.includes('كمية'));
            if (hs >= 0 && hq >= 0) { si = hs; qi = hq; ni = low.findIndex(h => h === 'name' || h.includes('الاسم')); return; }
            if (si < 0) return;
            const sku = (cells[si] || '').toLowerCase();
            if (sku) out[sku] = { qty: toNum(cells[qi]), name: ni >= 0 ? cells[ni] : '' };
        });
        return { out, branch };
    }
    function parseText(text) {
        text = text.replace(/^\uFEFF/, '').trim();
        if (!text) throw new Error('الملف فارغ');
        let rows;
        if (text[0] === '<') {
            const doc = new DOMParser().parseFromString(text, 'text/html');
            rows = [...doc.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('th,td')].map(c => c.textContent.trim()));
        } else {
            const lines = text.split(/\r?\n/).filter(l => l.trim());
            const sep = [',', ';', '\t'].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
            rows = lines.map(l => splitLine(l, sep));
        }
        const r = rowsToStock(rows);
        if (!Object.keys(r.out).length) throw new Error('ما لقيت أعمدة SKU والكمية — تأكد إنه ملف مستويات المخزون من فوديكس');
        return r;
    }
    const readFile = file => file.arrayBuffer().then(b => parseText(decodeBuffer(b)));

    // host: { qtyOf(sku) → رصيد الفرع أو null ، nameOf(sku, def) ، el: { rule, central, items, dl } }
    function create(host) {
        const { el } = host;
        let units = {}, manual = {}, all = {}, central = null, centralErr = '';
        const loadCentral = () => {
            const at = read(KEY + '_time');
            try { const q = JSON.parse(read(KEY)); central = q && at ? { q, at } : null; } catch (e) { central = null; }
        };
        const has = sku => !!central && central.q[sku] !== undefined;
        const centralQty = sku => has(sku) ? Math.max(0, Number(central.q[sku]) || 0) : 0; // السالب ما في إشي ينتقل منه
        const suggest = it => { const q = host.qtyOf(it.sku); return q === null ? 0 : Math.max(0, Math.ceil((it.minLeft - q) / it.per)); };
        const pcsOf = it => all[it.sku] ? centralQty(it.sku) : (units[it.sku] || 0) * it.per;
        // الغطا بينتقل بعدد الصحون، إلا بـ«كل المركزي»: بينتقل رصيده هو
        const withPcs = (it, w) => all[it.sku] ? centralQty(w.sku) : pcsOf(it);
        const linesOf = it => [{ sku: it.sku, name: it.name, pcs: pcsOf(it) }, ...(it.with || []).map(w => ({ sku: w.sku, name: w.name, pcs: withPcs(it, w) }))]
            .filter(l => l.pcs > 0 && (all[it.sku] || host.qtyOf(it.sku) !== null));
        const inUnits = (it, n) => { const u = Math.floor(n / it.per), r = +(n - u * it.per).toFixed(2); return [u && `${fmt(u)} ${it.unit}`, r && `${fmt(r)} حبة`].filter(Boolean).join(' و') || '0'; };
        const isAll = () => ITEMS.every(it => all[it.sku]);

        function renderCentral() {
            const when = central && new Date(central.at), old = central && when.toDateString() !== new Date().toDateString();
            const moved = central && read(MOVED_KEY) > central.at;
            const missing = central ? ALL_SKUS.filter(s => !has(s)) : [];
            const on = isAll();
            el.central.innerHTML = `<button type="button" class="trf-all ${on ? 'on' : ''}" data-t="all">${on ? '↩️ ارجع للكمية المقترحة' : '🏬 حوّل كل المركزي'}</button>`
                + (central ? `<div class="trf-cnote">رصيد المركزي من ملف <b>${when.toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}</b></div>` : '<div class="trf-cnote">بينقل كل الموجود بالمركزي، وبده ملف مستويات المخزون تبع المركزي.</div>')
                + (moved ? '<div class="trf-cwarn">⚠️ نزّلت ملف تحويل بعد هالملف، فرصيد المركزي تغيّر. ارفع ملف جديد قبل ما تحوّل كمان.</div>' : old ? '<div class="trf-cwarn">⚠️ الملف مش من اليوم. الأحسن ترفع ملف جديد.</div>' : '')
                + (missing.length ? `<div class="trf-cwarn">⚠️ مش موجود بملف المركزي: ${missing.join('، ')}</div>` : '')
                + (centralErr ? `<div class="trf-cwarn">❌ ${centralErr}</div>` : '')
                + `<div class="trf-clinks"><label>📤 ارفع ملف المركزي<input type="file" data-t="file" hidden accept=".csv,.txt,.xls,text/csv,text/comma-separated-values,text/plain,text/html,application/vnd.ms-excel,application/octet-stream"></label><a href="${CENTRAL_LEVELS}" target="_blank" rel="noopener">🔗 نزّله من فوديكس</a></div>`;
        }
        function render(resuggest) {
            if (resuggest) { loadCentral(); all = {}; manual = {}; units = {}; }
            ITEMS.forEach(it => { if (!manual[it.sku]) units[it.sku] = suggest(it); });
            el.rule.innerHTML = '<b>القاعدة:</b> بنحوّل أقل عدد وحدات كاملة بحيث الرصيد بعد التحويل يصير:<br>' +
                ITEMS.map(it => `• ${it.name}: <b>${fmt(it.minLeft)}</b> حبة على الأقل (${it.unit} = ${fmt(it.per)} حبة)` +
                    (it.with ? ` — ومعها ${it.with.map(w => w.name).join('، ')} بنفس العدد` : '')).join('<br>') +
                '<br>وبتقدر تزيد أو تنقص بالأزرار قبل التنزيل.';
            renderCentral();
            el.items.innerHTML = ITEMS.map(it => {
                const q = host.qtyOf(it.sku), full = all[it.sku];
                const head = `<div class="trf-iname">${it.name}<span class="trf-isku">${it.sku}</span></div>`;
                const allBtn = !full && centralQty(it.sku) > 0 ? `<button type="button" class="trf-one" data-t="one" data-s="${it.sku}">حوّل كل الموجود بالمركزي (${fmt(centralQty(it.sku))})</button>` : '';
                if (q === null && !full) return `<div class="trf-item">${head}<div class="trf-lines">ما إله رصيد بملف الفرع</div>${allBtn}</div>`;
                const n = units[it.sku] || 0, pcs = pcsOf(it), extra = linesOf(it).filter(l => l.sku !== it.sku);
                const after = q === null ? null : q + pcs;
                return `<div class="trf-item ${linesOf(it).length ? 'go' : ''}">
                    <div class="trf-top">${head}
                        <div class="trf-stepper"><button type="button" data-t="step" data-s="${it.sku}" data-d="-1" aria-label="أقل">−</button><span class="trf-n">${full ? 'الكل' : `${n} ${it.unit}`}</span><button type="button" data-t="step" data-s="${it.sku}" data-d="1" aria-label="أكثر">+</button></div>
                    </div>
                    <div class="trf-lines">${q === null ? '' : `الرصيد الحالي: <b class="${q < 0 ? 'trf-neg' : ''}">${fmt(q)}</b> حبة<br>`}
                    يتحول: <b>${fmt(pcs)}</b> حبة${full && pcs ? ` (${inUnits(it, pcs)})` : ''}${full && !pcs ? ' — ما في منه بالمركزي' : ''}${after === null ? '' : ` &nbsp;→&nbsp; بعد التحويل: <b class="${after < 0 ? 'trf-neg' : 'trf-pos'}">${fmt(after)}</b> حبة`}</div>
                    ${extra.length ? `<div class="trf-with">+ ${extra.map(w => `${w.name}: <b>${fmt(w.pcs)}</b> حبة`).join('، ')}</div>` : ''}${allBtn}
                </div>`;
            }).join('');
            el.dl.disabled = !ITEMS.some(it => linesOf(it).length);
        }
        async function takeCentral(file, then) {
            centralErr = '';
            try {
                const r = await readFile(file);
                if (!ALL_SKUS.some(s => r.out[s])) throw new Error('ما لقيت ولا صحن بالملف — تأكد إنه ملف المركزي');
                if (r.branch && !/مركز|مستودع|central|warehouse/i.test(r.branch) && !confirm(`الملف مكتوب عليه فرع «${r.branch}»، مش المركزي. متأكد؟`)) throw new Error('ما أخذت الملف. ارفع ملف المركزي');
                const known = ALL_SKUS.filter(s => r.out[s] && host.qtyOf(s) !== null);
                if (known.length > 1 && known.some(s => r.out[s].qty) && known.every(s => r.out[s].qty === host.qtyOf(s))) throw new Error('هاد نفس ملف الفرع. ارفع ملف المركزي');
                write(KEY + '_time', new Date().toISOString());
                write(KEY, JSON.stringify(Object.fromEntries(Object.entries(r.out).map(([s, v]) => [s, v.qty]))));
                loadCentral();
                if (then) ITEMS.forEach(it => { all[it.sku] = true; });
            } catch (e) { centralErr = e.message; }
            render();
        }
        let wantAll = false;
        const click = e => {
            const b = e.target.closest('[data-t]');
            if (!b || b.disabled) return;
            const s = b.dataset.s, it = ITEMS.find(x => x.sku === s);
            if (b.dataset.t === 'all') {
                if (isAll()) all = {};
                else if (central) ITEMS.forEach(x => { all[x.sku] = true; });
                else { wantAll = true; el.central.querySelector('[data-t=file]').click(); return; } // ما في ملف: بنطلبه، وبعده بيتحوّل الكل لحاله
            } else if (b.dataset.t === 'one') all[s] = true;
            else if (b.dataset.t === 'step') {
                const d = +b.dataset.d;
                if (all[s]) { units[s] = Math.max(0, Math.floor(centralQty(s) / it.per) + (d > 0 ? 1 : centralQty(s) % it.per ? 0 : -1)); delete all[s]; }
                else units[s] = Math.max(0, (units[s] || 0) + d);
                manual[s] = true;
            } else return;
            render();
        };
        el.central.addEventListener('click', click);
        el.items.addEventListener('click', click);
        el.central.addEventListener('change', e => { const f = e.target.files && e.target.files[0], w = wantAll; wantAll = false; if (f) takeCentral(f, w); });

        function download() {
            const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
            const lines = ['name,sku,storage_quantity,ingredients_quantity'];
            ITEMS.forEach(it => linesOf(it).forEach(l => lines.push([host.nameOf(l.sku, l.name), l.sku, l.pcs, ''].map(csvCell).join(','))));
            const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url; a.download = `transfer_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            write(MOVED_KEY, new Date().toISOString());
            renderCentral();
            // بعد ما ينزل الملف: صفحة التحويلات بفوديكس مباشرة
            const transfersUrl = 'https://console.foodics.com/inventory/transfers';
            setTimeout(() => { if (!window.open(transfersUrl, '_blank')) location.href = transfersUrl; }, 500);
        }
        return { render, download };
    }
    return { create, readFile };
})();
