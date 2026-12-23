// ═══════════ صفحة المشتريات الموحدة — منطق الاستيراد والفلترة والعرض ═══════════
/* jshint esversion:6 */

let activeBranch = 'gardens';
let qtyByBranch = {}; // { gardens: { sku: qty }, marj: {...}, central: {...} }

function loadQty(branchId) {
    try {
        const raw = localStorage.getItem(PURCHASING_BRANCHES[branchId].lsKey);
        return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
}
function saveQty(branchId) {
    try {
        localStorage.setItem(PURCHASING_BRANCHES[branchId].lsKey, JSON.stringify(qtyByBranch[branchId] || {}));
        localStorage.setItem(PURCHASING_BRANCHES[branchId].lsKey + '_time', new Date().toISOString());
    } catch (e) {}
}
const MAX_FILE_AGE_DAYS = 3; // زر الطلبية المجمّعة للفرعين بيرفض ملف أقدم من هيك
const DAY_MS = 24 * 60 * 60 * 1000;
function ageText(t) {
    if (!t) return 'تاريخ الرفع مش محفوظ';
    const d = Math.floor((Date.now() - t.getTime()) / DAY_MS);
    const when = t.toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
    return `${when} (${d <= 0 ? 'اليوم' : d === 1 ? 'مبارح' : d === 2 ? 'قبل يومين' : `قبل ${d} أيام`})`;
}
const isStale = t => !t || (Date.now() - t.getTime()) > MAX_FILE_AGE_DAYS * DAY_MS;
function deleteBranchFile() {
    const b = PURCHASING_BRANCHES[activeBranch];
    if (!confirm(`حذف ملف ${b.label}؟\nبتنحذف الكميات المرفوعة وتاريخ آخر رفع لهالفرع بس.`)) return;
    qtyByBranch[activeBranch] = {};
    try { localStorage.removeItem(b.lsKey); localStorage.removeItem(b.lsKey + '_time'); } catch (e) {}
    render();
    showMsg(`🗑️ انحذف ملف ${b.label}`, 'success');
}
function uploadedAt(branchId) {
    try { const t = localStorage.getItem(PURCHASING_BRANCHES[branchId].lsKey + '_time'); return t ? new Date(t) : null; } catch (e) { return null; }
}
Object.keys(PURCHASING_BRANCHES).forEach(b => { qtyByBranch[b] = loadQty(b); });
// ملف النظام المرفوع بصفحة الجرد بينكتب بنفس المكان (applySystemData بـ shared/app.js): منحدّث إذا الصفحة مفتوحة
function reloadQty() {
    Object.keys(PURCHASING_BRANCHES).forEach(b => { qtyByBranch[b] = loadQty(b); });
    render();
}
window.addEventListener('storage', e => { if (!e.key || /^purchasing_qty_\w+_v1$/.test(e.key)) reloadQty(); });
window.addEventListener('pageshow', e => { if (e.persisted) reloadQty(); });

// ─── تحليل ملف CSV/JSON من فوديكس (نفس منطق استيراد "بيانات النظام" بصفحة الجرد) ───
function detectSep(line) {
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let inQ = false;
    for (const ch of line) {
        if (ch === '"') inQ = !inQ;
        else if (!inQ && counts[ch] !== undefined) counts[ch]++;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}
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
function decodeBuffer(buf) {
    const bytes = new Uint8Array(buf);
    if (bytes[0] === 0x50 && bytes[1] === 0x4B) throw new Error('ملف Excel حقيقي (xlsx) — صدّره من فوديكس CSV أو XLS');
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf);
    const utf8 = new TextDecoder('utf-8').decode(buf);
    if (!utf8.includes('�')) return utf8;
    try { return new TextDecoder('windows-1256').decode(buf); } catch (e) { return utf8; }
}

const toNum = s => {
    const q = parseFloat(String(s || '0').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, ''));
    return isNaN(q) ? 0 : q;
};

// ملف XLS من فوديكس هو فعلياً جدول HTML — فيه كمان اسم الفرع بسطر "الفروع"
function parseStockHtml(content) {
    const doc = new DOMParser().parseFromString(content, 'text/html');
    const result = {};
    let branchName = '', si = -1, qi = -1;
    doc.querySelectorAll('tr').forEach(tr => {
        const cells = Array.from(tr.querySelectorAll('th,td')).map(c => c.textContent.trim());
        if (!cells.length) return;
        if (cells[0] === 'الفروع' && cells[1]) { branchName = cells[1]; return; }
        const lower = cells.map(c => c.toLowerCase());
        const hs = lower.findIndex(h => h === 'sku' || h.includes('رمز'));
        const hq = lower.findIndex(h => h.includes('quantity') || h.includes('الكمية') || h.includes('كمية'));
        if (hs >= 0 && hq >= 0) { si = hs; qi = hq; return; }
        if (si < 0) return;
        const sku = (cells[si] || '').toLowerCase();
        if (sku) result[sku] = toNum(cells[qi]);
    });
    if (!Object.keys(result).length) throw new Error('ما قدرت أقرأ أي صنف من ملف XLS');
    return { data: result, branchName };
}

function parseStockCsv(content) {
    content = String(content || '').replace(/^﻿/, '').trim();
    if (!content) throw new Error('الملف فارغ');
    if (content[0] === '<') return parseStockHtml(content).data;
    const result = {};
    if (content[0] === '[' || content[0] === '{') {
        const arr = JSON.parse(content);
        (Array.isArray(arr) ? arr : [arr]).forEach(item => {
            const sku = (item.SKU || item.sku || '').toString().trim().toLowerCase();
            if (sku) result[sku] = parseFloat(item.Quantity || item.quantity || item.Qty || item.qty || 0);
        });
        return result;
    }
    const lines = content.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('الملف ناقص — سطر واحد فقط');
    const sep = detectSep(lines[0]);
    const headers = splitLine(lines[0], sep).map(h => h.toLowerCase());
    let si = headers.findIndex(h => h.includes('sku') || h.includes('كود') || h.includes('رمز'));
    let qi = headers.findIndex(h => h.includes('quantity') || h.includes('qty') || h.includes('كمية') || h.includes('الكمية') || h.includes('رصيد'));
    let start = 1;
    if (si < 0 || qi < 0) {
        const probe = splitLine(lines[1] || lines[0], sep);
        si = probe.findIndex(c => /^(sk|p)-?\d+/i.test(c));
        for (let k = probe.length - 1; k >= 0; k--) { if (/^-?[\d.,]+$/.test(probe[k])) { qi = k; break; } }
        if (si < 0 || qi < 0) throw new Error('ما لقيت أعمدة SKU والكمية — تأكد أنه ملف تقرير مستويات المواد من فوديكس');
        start = /sku|كود|quantity|كمية/i.test(lines[0]) ? 1 : 0;
    }
    for (let i = start; i < lines.length; i++) {
        const cols = splitLine(lines[i], sep);
        const sku = (cols[si] || '').toLowerCase();
        if (!sku) continue;
        const q = parseFloat(String(cols[qi] || '0').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, ''));
        result[sku] = isNaN(q) ? 0 : q;
    }
    if (!Object.keys(result).length) throw new Error('ما قدرت أقرأ أي صنف من الملف');
    return result;
}

function uploadStockFile() {
    const input = document.getElementById('stockFile');
    const files = Array.from(input.files || []);
    if (!files.length) { showMsg('اختر ملف أولاً', 'error'); return; }
    const file = files[0];
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const content = decodeBuffer(e.target.result).replace(/^﻿/, '').trim();
            let parsed, note = '';
            if (content[0] === '<') {
                const html = parseStockHtml(content);
                parsed = html.data;
                const matchId = Object.keys(PURCHASING_BRANCHES).find(id => {
                    const label = PURCHASING_BRANCHES[id].label;
                    return html.branchName && (html.branchName.includes(label) || label.includes(html.branchName));
                });
                if (matchId && matchId !== activeBranch) {
                    switchBranch(matchId);
                    note = ` — الملف لفرع ${PURCHASING_BRANCHES[matchId].label} فانتقلت لتابه`;
                }
            } else {
                parsed = parseStockCsv(content);
            }
            qtyByBranch[activeBranch] = parsed; // الملف الجديد بيبدّل القديم كله — ما بيضل رقم من ملف سابق
            saveQty(activeBranch);
            render();
            showMsg(`✅ تم تحميل ${Object.keys(parsed).length} صنف من الملف${note}`, 'success');
        } catch (err) {
            showMsg('خطأ: ' + err.message, 'error');
        }
        input.value = '';
    };
    reader.onerror = function () { showMsg('تعذّرت قراءة الملف', 'error'); input.value = ''; };
    reader.readAsArrayBuffer(file);
}

function showMsg(msg, type) {
    const el = document.getElementById('fileNote');
    el.textContent = msg;
    el.className = 'file-note ' + (type || '');
}

// ─── بحث نصي: بالاسم أو المورد أو مكان الشراء، بلا ترتيب معيّن للكلمات ───
function normalizeSearch(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/[ةه]/g, 'ه')
        .replace(/[أإآا]/g, 'ا')
        .replace(/[يى]/g, 'ي');
}
function itemMatchesSearch(item, normalizedTerm) {
    if (!normalizedTerm) return true;
    const sku = (item.sku || '').toLowerCase();
    if (sku.includes(normalizedTerm)) return true;
    const haystack = [item.name, item.filter, item.supplier, item.location].map(normalizeSearch).join(' ');
    const words = normalizedTerm.split(/\s+/).filter(Boolean);
    return words.length > 0 && words.every(w => haystack.includes(w));
}

const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const unitLabel = u => ({ G: 'جم', KG: 'كجم', PC: 'قطعة', L: 'لتر', ML: 'مل' }[u] || u);

function switchBranch(branchId) {
    activeBranch = branchId;
    document.querySelectorAll('.branch-tab').forEach(t => t.classList.toggle('active', t.dataset.branch === branchId));
    document.getElementById('fileNote').textContent = '';
    document.getElementById('fileNote').className = 'file-note';
    render();
}

function render() {
    const branch = PURCHASING_BRANCHES[activeBranch];
    const qty = qtyByBranch[activeBranch] || {};
    const term = normalizeSearch(document.getElementById('searchInput').value.trim());

    const rows = branch.items
        .filter(it => itemMatchesSearch(it, term))
        .map(it => {
            const q = qty[it.sku.toLowerCase()];
            const hasQty = q !== undefined;
            const isPlate = it.plateGrams != null;
            const hasMin = isPlate ? true : (it.min !== null && it.min !== undefined);
            let below = false, need = 0, plates = null, days = null, month = 0;
            if (isPlate) {
                month = omPlates * OM_MONTH_DAYS * it.plateGrams;
                plates = hasQty ? Math.floor(Math.max(0, q) / it.plateGrams) : null;
                days = hasQty ? Math.floor(plates / omPlates) : null;
                need = hasQty ? Math.max(0, month - Math.max(0, q)) : 0;
                below = hasQty && need > 0;
            } else {
                below = hasQty && hasMin && q < it.min;
                need = 0; // بالتنبيه فقط — بلا اقتراح كمية شراء محددة (إلا للمكسرات دفعة أم علي)
            }
            return { ...it, qty: q, hasQty, hasMin, isPlate, plates, days, month, below, need };
        })
        .sort((a, b) => {
            if (a.below !== b.below) return a.below ? -1 : 1;
            if (a.hasMin !== b.hasMin) return a.hasMin ? -1 : 1;
            return a.name.localeCompare(b.name, 'ar');
        });

    const list = document.getElementById('itemsList');
    if (!rows.length) {
        list.innerHTML = `<div class="empty">ما في نتائج مطابقة</div>`;
    } else {
        const sections = [];

        // ─── تفصيل مكسرات أم علي: شراء الشهر بالجرام بالضبط عشان تطلب من الموظف ───
        const nutRows = rows.filter(r => r.isPlate);
        if (nutRows.length) {
            sections.push(renderSection('🥜 مكسرات أم علي — شراء شهر بالجرام بالضبط', nutRows, true));
        }

        // ─── تجميع حسب المورد ───
        const bySupplier = new Map();
        rows.forEach(r => {
            if (!r.supplier) return;
            if (!bySupplier.has(r.supplier)) bySupplier.set(r.supplier, []);
            bySupplier.get(r.supplier).push(r);
        });
        bySupplier.forEach((items, supplier) => {
            sections.push(renderSection(`📦 احتياج من ${supplier}`, items));
        });

        // ─── كل الأصناف مع بعض، بلا فرز حسب المورد، المحتاج شراء أول ───
        sections.push(renderSection('🗂️ كل الأصناف', rows));

        list.innerHTML = sections.join('');
    }

    renderSupplierTiles(document.getElementById('supplierTiles'), s => supplierData(s, branch, qty));
    renderOrders();
    renderOmali(branch, qty);

    const lu = document.getElementById('lastUpload'), hasFile = Object.keys(qty).length > 0;
    if (lu) {
        const t = uploadedAt(activeBranch);
        lu.textContent = hasFile ? `📅 آخر رفع لـ ${branch.label}: ${ageText(t)}` : `📅 لسا ما انرفع ملف لـ ${branch.label} — ارفعه بصفحة الجرد وبيوصل هون لحاله، أو ارفعه من هون`;
        lu.className = 'last-upload' + (hasFile && isStale(t) ? ' stale' : '');
    }
    const db = document.getElementById('delFileBtn');
    if (db) db.style.display = hasFile ? '' : 'none';

    const withMin = branch.items.filter(it => it.min !== null && it.min !== undefined).length;
    const uploadedCount = Object.keys(qty).length;
    document.getElementById('branchStats').textContent =
        `${branch.items.length} صنف مسجّل — ${withMin} منهم له حد أدنى` +
        (uploadedCount ? ` — آخر ملف محمّل: ${uploadedCount} صنف` : ' — لسا ما انرفع ملف');
}

// ─── مربعات الموردين (../shared/supplier-popup.js): عندك كذا — اشتري كذا ───
function supplierData(s, branch, qty) {
    const items = branch.items.filter(it => s.skus.includes(it.sku));
    if (!items.length) return null;
    if (!Object.keys(qty).length) return { rows: [], note: '', empty: 'ارفع الملف أول' };
    const lines = (branch.orders || []).flatMap(o => o.lines || []);
    const rows = [], none = [];
    items.forEach(it => {
        const q = qty[it.sku.toLowerCase()], month = it.plateGrams != null ? omPlates * OM_MONTH_DAYS * it.plateGrams : null;
        if (month === null && it.min == null) return;
        if (q === undefined) { none.push(it.name); return; }
        const limit = month !== null ? month : it.min, have = Math.max(0, q);
        if (have >= limit) return;
        const unit = unitLabel(it.unit), line = lines.find(l => l.sku === it.sku), b = it.buy || {};
        const buy = line ? cartonsTxt(Math.max(1, Math.round(line.target - have / line.perCarton))) // نفس حسبة رسالة الأهرام
            : b.cartons ? cartonsTxt(b.cartons)
            : b.pack ? cartonsTxt(Math.ceil((limit - have) / b.pack))
            : supplierQty(b.add || (b.upTo || limit) - have, unit);
        rows.push({ name: it.name, have: supplierQty(q, unit), buy });
    });
    const t = uploadedAt(activeBranch);
    return {
        rows,
        note: none.length ? `مش بالملف: ${none.join('، ')}` : isStale(t) ? `الملف قديم: ${ageText(t)}` : '',
        empty: none.length ? 'مش بالملف' : items.every(it => it.min == null && it.plateGrams == null) ? 'من المركزي' : 'ما بدك شي ✓'
    };
}

// ─── طلبيات جاهزة (الأهرام، معتز) — بتتفعّل بس لما ينزل صنف من أصنافها عن حده الأدنى ───
const cartonsTxt = n => n === 1 ? 'كرتونة وحدة' : n === 2 ? 'كرتونتين' : `${n} كراتين`;

function buildOrder(order, qty, branch) {
    const calc = [], blocks = [];
    let missing = false;
    const minOf = sku => (branch.items.find(it => it.sku === sku) || {}).min;
    const isLow = sku => { const q = qty[sku.toLowerCase()], min = minOf(sku); return q !== undefined && min != null && q < min; };
    const low = (order.watch || order.lines.map(l => l.sku)).filter(isLow);
    const lowTag = sku => isLow(sku) ? ' <span class="low">🔴 تحت الحد</span>' : '';
    if (order.message) {
        order.watch.forEach(sku => {
            const it = branch.items.find(x => x.sku === sku), q = qty[sku.toLowerCase()];
            calc.push(q === undefined ? `${it.name}: <b>ما في كمية بالملف</b>` : `${it.name}: عندك <b>${fmt(q)}</b> — الحد الأدنى ${fmt(it.min)}${lowTag(sku)}`);
        });
        return { calc, message: low.length ? order.message : '', missing, blocks };
    }
    order.lines.forEach(l => {
        const q = qty[l.sku.toLowerCase()];
        if (q === undefined) { missing = true; calc.push(`${l.label}: <b>ما في كمية بالملف</b>`); return; }
        const have = Math.max(0, q) / l.perCarton;
        const n = Math.max(0, Math.round(l.target - have));
        calc.push(`${l.label}: عندك <b>${fmt(have)}</b> كرتونة — الهدف ${l.target} → اطلب <b>${n}</b>${lowTag(l.sku)}`);
        if (n > 0 && low.length) blocks.push(l.text.replace('{n}', cartonsTxt(n)));
    });
    const message = blocks.length
        ? `${order.header}\n\n\n${blocks.join('\n----------\n\n')}\n\n${order.footer}`
        : '';
    return { calc, message, missing, blocks };
}

let currentOrderMessages = [];

function renderOrders() {
    const box = document.getElementById('ordersBox');
    const branch = PURCHASING_BRANCHES[activeBranch];
    const qty = qtyByBranch[activeBranch] || {};
    currentOrderMessages = [];
    if (!branch.orders || !branch.orders.length) { box.innerHTML = ''; return; }
    if (!Object.keys(qty).length) {
        box.innerHTML = branch.orders.map(o => `<div class="panel order-panel"><div class="order-head"><h3>${o.title}</h3></div>
            <div class="order-calc">ارفع ملف المستويات أول عشان تنحسب الطلبية</div></div>`).join('');
        return;
    }
    box.innerHTML = branch.orders.map((o, i) => {
        const r = buildOrder(o, qty, branch);
        currentOrderMessages[i] = r.message;
        const body = r.message
            ? `<div class="order-preview">${escapeHtml(r.message)}</div>`
            : `<div class="order-empty">✓ كل شي فوق الحد الأدنى — الإرسال بيتفعّل لما ينزل صنف عن حده</div>`;
        return `<div class="panel order-panel">
            <div class="order-head"><h3>${o.title}</h3>
                <span class="order-btns">
                    <button class="copy-btn" onclick="copyOrder(${i}, this)" ${r.message ? '' : 'disabled'}>📋 نسخ</button>
                    ${o.waNumber ? `<button class="copy-btn wa-btn" onclick="sendOrderWA(${i})" ${r.message ? '' : 'disabled'}>💬 ${o.sendLabel}</button>` : ''}
                </span></div>
            <div class="order-calc">${r.calc.join('<br>')}</div>
            ${body}
            ${o.cliq ? `<div class="order-cliq">💳 كليك: <b dir="ltr">${o.cliq.alias}</b>${o.cliq.bank ? ' — ' + o.cliq.bank : ''} <button class="copy-btn" onclick="copyText('${o.cliq.alias}', this)">نسخ</button></div>` : ''}
        </div>`;
    }).join('') + renderCombinedOrder();
}

// ─── طلبية وحدة للفرعين: قسم لكل فرع مع اسم فاتورته، من ملف كل فرع المرفوع بتابه ───
let combinedOrder = null;
function renderCombinedOrder() {
    combinedOrder = null;
    const mine = (PURCHASING_BRANCHES[activeBranch].orders || []).find(o => o.group === 'ahram');
    if (!mine) return '';
    const parts = [];
    Object.keys(PURCHASING_BRANCHES).forEach(id => {
        const o = (PURCHASING_BRANCHES[id].orders || []).find(x => x.group === 'ahram');
        if (o) parts.push({ id, o, b: PURCHASING_BRANCHES[id] });
    });
    if (parts.length < 2) return '';
    const status = [], missingFile = [], staleFile = [], sections = [], names = [];
    parts.forEach(({ id, o, b }) => {
        const qty = qtyByBranch[id] || {};
        const t = uploadedAt(id);
        if (!Object.keys(qty).length) { missingFile.push(b.label); status.push(`${b.icon} ${b.label}: <b>ما انرفع ملف</b>`); return; }
        const r = buildOrder(o, qty, b);
        const stale = isStale(t);
        if (stale) staleFile.push(b.label);
        status.push(`${b.icon} ${b.label}: ${r.blocks.length ? `<b>${r.blocks.length}</b> صنف بدهم طلب` : 'ما بدها شي'} — <span class="${stale ? 'stale' : ''}">ملف ${ageText(t)}${stale ? ' ⚠️ قديم' : ''}</span>`);
        if (r.blocks.length) names.push(b.label);
        if (r.blocks.length) sections.push(`━━━━━━━━━━\n${b.icon} ${b.label}\nالفاتورة باسم :\n${o.invoiceName}\n\n${r.blocks.join('\n----------\n\n')}`);
    });
    let message = '';
    if (!missingFile.length && !staleFile.length && sections.length) {
        message = `السلام عليكم\nيعطيك العافية\nطلبية ${names.join(' و')}\n\n${sections.join('\n\n')}\n\n` +
            (sections.length > 1 ? 'ارسل لي الفواتير مشان احاسبك كليك واحولك مباشرة' : mine.footer);
    }
    combinedOrder = message ? { text: message, waNumber: mine.waNumber } : null;
    const body = missingFile.length
        ? `<div class="order-calc">ارفع ملف ${missingFile.join(' و')} من تابه أول، وبعدين ارجع هون</div>`
        : staleFile.length
        ? `<div class="order-calc stale">⚠️ ملف ${staleFile.join(' و')} أقدم من ${MAX_FILE_AGE_DAYS} أيام (أو تاريخه مش محفوظ) — ارفعه من جديد من تابه، وبعدين ابعت</div>`
        : message ? `<div class="order-preview">${escapeHtml(message)}</div>`
        : `<div class="order-empty">✓ الفرعين فوق الحد الأدنى — الإرسال بيتفعّل لما ينزل صنف عن حده</div>`;
    return `<div class="panel order-panel">
        <div class="order-head"><h3>🏭 طلبية الأهرام — الفرعين مع بعض</h3>
            <span class="order-btns">
                <button class="copy-btn" onclick="copyCombined(this)" ${message ? '' : 'disabled'}>📋 نسخ</button>
                ${mine.waNumber ? `<button class="copy-btn wa-btn" onclick="sendCombinedWA()" ${message ? '' : 'disabled'}>💬 إرسال للأهرام</button>` : ''}
            </span></div>
        <div class="order-calc">${status.join('<br>')}</div>
        ${body}
    </div>`;
}
function sendCombinedWA() {
    if (!combinedOrder || !combinedOrder.waNumber) return;
    sendWhatsApp(combinedOrder.text, combinedOrder.waNumber, 'مصنع الأهرام — الفرعين');
}
// نافذة الإرسال المشتركة (../shared/wa-send.js) — وإذا مش محمّلة: فتح مباشر للرقم الافتراضي
function sendWhatsApp(text, number, label) {
    if (typeof openWhatsAppSend === 'function') return openWhatsAppSend(text, number, label);
    const url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
    // تبويب جديد دايماً — صفحة الجرد ما بتنتقل من مكانها
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
}
function copyCombined(btn) {
    if (!combinedOrder) return;
    currentOrderMessages.__combined = combinedOrder.text;
    copyOrder('__combined', btn);
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// بيفتح محادثة المورد عالواتساب والطلبية مكتوبة جاهزة
function sendOrderWA(i) {
    const text = currentOrderMessages[i];
    const o = (PURCHASING_BRANCHES[activeBranch].orders || [])[i];
    if (!text || !o || !o.waNumber) return;
    sendWhatsApp(text, o.waNumber, o.waLabel);
}

function copyOrder(i, btn) { copyText(currentOrderMessages[i], btn); }
function copyText(text, btn) {
    if (!text) return;
    const done = () => { const t = btn.textContent; btn.textContent = '✅ انسخت'; setTimeout(() => { btn.textContent = t; }, 1500); };
    const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { alert('ما قدرت أنسخ — انسخها يدوي من المعاينة'); }
        ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
}

// ─── أم علي بالصحون: صحون اليوم (افتراضي 12) × غرامات الصحن × 30 يوم = شراء الشهر ───
const OM_PLATES_KEY = 'purchasing_omali_plates_v1';
const OM_MONTH_DAYS = 30;
let omPlates = (() => { try { return parseFloat(localStorage.getItem(OM_PLATES_KEY)) || 12; } catch (e) { return 12; } })();
const omBuyKg = {}; // الحاسبة: اللي رح تشتريه هلق بالكيلو (للحساب بس، ما بينحفظ)
let omNuts = [];
const dayClass = d => d <= 0 ? 'd-buy' : d < 7 ? 'd-warn' : 'd-ok';

function renderOmali(branch, qty) {
    const box = document.getElementById('omaliBox');
    if (!box) return;
    omNuts = branch.items.filter(it => it.plateGrams != null).map(it => {
        const q = qty[it.sku.toLowerCase()];
        return { ...it, hasQty: q !== undefined, have: Math.max(0, q || 0) };
    });
    if (!omNuts.length) { box.innerHTML = ''; return; }
    const total = omNuts.reduce((s, n) => s + n.plateGrams, 0);
    const hasAll = omNuts.every(n => n.hasQty);
    box.innerHTML = `<div class="panel om-panel">
        <div class="om-head"><h3>🍮 أم علي — شراء شهر</h3>
            <label>بيع اليوم: <input type="number" id="omPlatesInput" value="${omPlates}" min="1" step="1"> صحن</label></div>
        <div class="om-note">📝 كل صحن أم علي بيستهلك: ${omNuts.map(n => `${n.name} <b>${fmt(n.plateGrams)}</b> غ`).join(' · ')} — المجموع <b>${fmt(total)}</b> غ مكسرات للصحن</div>
        <div class="om-days" id="omDaysNow"></div>
        <div class="oc-title">🧮 الحاسبة — عندك + رح تشتري هلق</div>
        <div class="oc-row oc-head"><span>الصنف</span><span>عندك</span><span>رح تشتري (كغ)</span><span>بيكفي</span></div>
        ${omNuts.map((n, i) => `<div class="oc-row"><span class="oc-name">${n.name}</span><span>${n.hasQty ? fmt(n.have) + ' غ' : '—'}</span><span><input type="number" inputmode="decimal" id="omBuy_${i}" data-i="${i}" min="0" step="0.25" placeholder="0" value="${omBuyKg[n.sku] || ''}"></span><span id="omCalcD_${i}">—</span></div>`).join('')}
        <div class="om-days" id="omCalcResult"></div>
        ${hasAll ? '' : '<div class="file-note">ارفع ملف المستويات لهالفرع عشان تنحسب الأيام صح</div>'}
    </div>`;
    document.getElementById('omPlatesInput').addEventListener('change', e => {
        omPlates = Math.max(1, parseFloat(e.target.value) || 12);
        try { localStorage.setItem(OM_PLATES_KEY, String(omPlates)); } catch (err) {}
        render();
    });
    box.querySelectorAll('input[data-i]').forEach(inp => inp.addEventListener('input', e => {
        omBuyKg[omNuts[+e.target.dataset.i].sku] = Math.max(0, parseFloat(e.target.value) || 0);
        updateOmCalc();
    }));
    updateOmCalc();
}

// كم يوم بتكفي أم علي — حسب الصنف الأقل (أول واحد بيخلص بيوقّفها كلها)
function omDaysFor(extraKg) {
    const rows = omNuts.map((n, i) => {
        const tot = n.have + (extraKg ? (omBuyKg[n.sku] || 0) * 1000 : 0);
        const plates = Math.floor(tot / n.plateGrams);
        return { i, name: n.name, tot, plates, days: Math.floor(plates / omPlates) };
    });
    return { rows, min: rows.reduce((a, b) => b.days < a.days ? b : a) };
}
function updateOmCalc() {
    if (!omNuts.length) return;
    const nowEl = document.getElementById('omDaysNow');
    if (!omNuts.every(n => n.hasQty)) { nowEl.innerHTML = ''; document.getElementById('omCalcResult').innerHTML = ''; return; }
    const now = omDaysFor(false), after = omDaysFor(true);
    nowEl.className = 'om-days ' + dayClass(now.min.days);
    nowEl.innerHTML = `🍮 أم علي بتكفي <b>${fmt(now.min.days)}</b> يوم <small>${fmt(now.min.plates)} صحن على ${fmt(omPlates)} صحن باليوم — حسب ${now.min.name}، الأقل</small>`;
    after.rows.forEach(r => { document.getElementById('omCalcD_' + r.i).innerHTML = `<b>${fmt(r.days)}</b> يوم<small>${fmt(r.tot)} غ</small>`; });
    const bought = omNuts.some(n => omBuyKg[n.sku] > 0);
    const res = document.getElementById('omCalcResult');
    res.className = 'om-days ' + dayClass(after.min.days);
    res.innerHTML = `🧮 ${bought ? 'بعد الشراء' : 'بدون شراء'} أم علي بتكفي <b>${fmt(after.min.days)}</b> يوم <small>${fmt(after.min.plates)} صحن على ${fmt(omPlates)} باليوم — حسب ${after.min.name}، الأقل</small>`;
}

function renderSection(title, items, nutsDetail) {
    return `<div class="group-section">
        <h3 class="group-title">${title}</h3>
        <div class="items-list">${items.map(r => renderRow(r, nutsDetail)).join('')}</div>
    </div>`;
}

function renderRow(r, nutsDetail) {
    const badge = !r.hasMin
        ? `<span class="badge b-none">بلا حد أدنى محدد</span>`
        : !r.hasQty
            ? `<span class="badge b-wait">بانتظار رفع الملف</span>`
            : r.below
                ? `<span class="badge b-buy">تحت الحد — انتبه</span>`
                : `<span class="badge b-ok">متوفر ✓</span>`;
    const qtyTxt = r.hasQty
        ? (r.isPlate ? `${fmt(r.qty)} ${unitLabel(r.unit)} (~${fmt(r.plates)} صحن · ${fmt(r.days)} يوم)` : `${fmt(r.qty)} ${unitLabel(r.unit)}`)
        : '—';
    const minTxt = r.isPlate
        ? `شهر = ${fmt(r.month)} ${unitLabel(r.unit)} (${fmt(r.plateGrams)} غ للصحن)`
        : (r.hasMin ? `${fmt(r.min)} ${unitLabel(r.unit)}` : '—');
    const needLine = (r.below && r.isPlate)
        ? `<div class="need-line">🛒 اشترِ ${fmt(Math.ceil(r.need))} ${unitLabel(r.unit)} — عشان يكفي شهر (${fmt(omPlates)} صحن باليوم)</div>`
        : (nutsDetail && r.isPlate && r.hasQty ? `<div class="need-line ok-line">✓ بيغطي الشهر — ما في داعي تطلب هلق</div>` : '');
    const supplierLine = (r.supplier || r.location)
        ? `<div class="supplier-line">📍 ${[r.supplier, r.location].filter(Boolean).join(' — ')}</div>` : '';
    return `<div class="item-row ${r.below ? 'urgent' : ''}">
        <div class="row-top">
            <div class="iname">${r.name}<span class="isku">${r.sku}</span></div>
            ${badge}
        </div>
        <div class="row-mid">
            <span>المتوفر: <b>${qtyTxt}</b></span>
            <span>الحد الأدنى: <b>${minTxt}</b></span>
        </div>
        ${needLine}
        ${supplierLine}
    </div>`;
}

document.addEventListener('DOMContentLoaded', () => {
    const tabsEl = document.getElementById('branchTabs');
    tabsEl.innerHTML = Object.keys(PURCHASING_BRANCHES).map(id => {
        const b = PURCHASING_BRANCHES[id];
        return `<button class="branch-tab ${id === activeBranch ? 'active' : ''}" data-branch="${id}" onclick="switchBranch('${id}')">${b.icon} ${b.label}</button>`;
    }).join('');
    document.getElementById('searchInput').addEventListener('input', render);
    document.getElementById('stockFile').addEventListener('change', uploadStockFile);
    render();
});

// ─── خانات البحث: أول ما تنكبس بيتظلل النص كامل، عشان تكتب بحث جديد على طول أو تصحّح من الصفر ───
(function () {
    const isSearchBox = el => el && el.tagName === 'INPUT' && el.type !== 'file' && /^(search|\w+Search)Input$/.test(el.id || '');
    let justFocused = null;
    document.addEventListener('focusin', e => {
        const el = e.target;
        if (!isSearchBox(el) || el.readOnly) return;
        justFocused = el;
        try { el.select(); } catch (err) {}
        setTimeout(() => { try { if (document.activeElement === el) el.setSelectionRange(0, el.value.length); } catch (err) {} }, 0);
    });
    // الماوس/اللمس بعد التركيز مباشرة بيلغي التظليل — نمنعه مرة وحدة
    document.addEventListener('mouseup', e => {
        if (justFocused && e.target === justFocused) { e.preventDefault(); }
        justFocused = null;
    }, true);
    document.addEventListener('touchend', () => {
        const el = justFocused; justFocused = null;
        if (el) setTimeout(() => { try { if (document.activeElement === el) el.setSelectionRange(0, el.value.length); } catch (err) {} }, 30);
    }, true);
})();
