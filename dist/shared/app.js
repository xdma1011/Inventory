// ═══════════ منطق التطبيق المشترك — app.js ═══════════
// البيانات (الأصناف والشيتات والمعاملات) في data.js تبعك
// لا تعدل هنا إلا إذا كان التغيير يخص المنطق أو واجهة المستخدم
/* jshint esversion:6 */

// ─── اسم الفرع الديناميكي بعنوان الصفحة والهيدر (يميّز كل فرع عن غيره) ───
(function applyBranchBranding() {
    const name = window.BRANCH_NAME || '';
    if (!name) return;
    document.title = 'نظام الجرد - ' + name;
    const titleEl = document.getElementById('brandTitle');
    if (titleEl) titleEl.textContent = '🏪 ' + name;
})();

// ─── وضع "عرض فقط" — الصفحة مقفولة افتراضياً (بلا تعديل ولا مزامنة)، وتنفتح بكلمة السر وتنحفظ
// الحالة محلياً بهالجهاز (localStorage) — فما تحتاج تدخل الباسوورد كل مرة على نفس الجهاز/المتصفح.
// رابط ?view=1 بيفرض القفل حتى لو الجهاز مفتوح أصلاً (مفيد لمشاركة لينك مضمون إنه عرض بس).
const EDIT_UNLOCK_KEY = 'editUnlocked_' + (window.BRANCH_ID || 'gardens') + '_v1';
const EDIT_UNLOCK_ALL_KEY = 'editUnlocked_all_v1'; // فتح التعديل بفرع بيفتحه لكل الفروع على نفس الجهاز
function isEditUnlocked() {
    try { return localStorage.getItem(EDIT_UNLOCK_KEY) === '1' || localStorage.getItem(EDIT_UNLOCK_ALL_KEY) === '1'; } catch (e) { return false; }
}
const FORCE_VIEW_PARAM = (function () {
    try { return new URLSearchParams(window.location.search).get('view') === '1'; }
    catch (e) { return false; }
})();
const VIEW_ONLY = FORCE_VIEW_PARAM || !isEditUnlocked();
(function applyViewOnlyMode() {
    if (!VIEW_ONLY) return;
    // أزرار/عناصر البحث والفلترة مسموحة — هي عرض بس ما بتعدّل ولا بترفع أي بيانات
    const allowIds = new Set(['supKeyInput', 'searchInput', 'historySearchInput', 'cardSearchInput', 'toolsSearchInput', 'historyFromSelect', 'historyToSelect', 'visSearchInput', 'passwordInput', 'waNumberInput', 'waTextInput', 'omBuy_0', 'omBuy_1', 'omBuy_2', 'omBuy_3', 'odd_absG', 'odd_absPC', 'odd_absB', 'odd_zero']);
    function lockNode(node) {
        if (!(node instanceof Element)) return;
        if (node.matches && node.matches('input, select, textarea') && !allowIds.has(node.id) && !node.matches('.sup-in, .sup-free')) {
            node.disabled = true;
            if ('readOnly' in node) node.readOnly = true;
        }
        if (node.querySelectorAll) {
            node.querySelectorAll('input, select, textarea').forEach(function (el) {
                if (allowIds.has(el.id) || el.matches('.sup-in, .sup-free')) return; // خانات السوبر فايزر: app-sup.js بيقفلها
                el.disabled = true;
                if ('readOnly' in el) el.readOnly = true;
            });
        }
    }
    function start() {
        document.body.classList.add('view-only');
        if (FORCE_VIEW_PARAM) document.body.classList.add('review-only');
        lockNode(document.body);
        // أي عنصر إدخال ينضاف لاحقاً (بطاقات، شبكة، تبويب المشتريات...) ينقفل تلقائياً بلحظتها
        new MutationObserver(function (mutations) {
            mutations.forEach(function (m) { m.addedNodes.forEach(lockNode); });
        }).observe(document.body, { childList: true, subtree: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();

// فتح/قفل التعديل بكلمة السر — يستخدم نفس نافذة كلمة السر المشتركة (verifyPassword)
function confirmUnlockEdit() {
    if (FORCE_VIEW_PARAM) return; // رابط المراجعة ما بينفتح عليه التعديل، حتى بكلمة السر
    pendingPasswordAction = 'unlockEdit';
    document.getElementById('passwordModal').classList.add('show');
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordInput').focus();
}
function unlockEditAndReload() {
    if (FORCE_VIEW_PARAM) return;
    try { localStorage.setItem(EDIT_UNLOCK_KEY, '1'); localStorage.setItem(EDIT_UNLOCK_ALL_KEY, '1'); } catch (e) {}
    window.location.reload();
}
function lockEditAgain() {
    if (FORCE_VIEW_PARAM) { showToast('الصفحة مقفولة أصلاً عبر رابط ?view=1', 'warning'); return; }
    try { ['gardens', 'marj', 'central'].forEach(b => localStorage.removeItem('editUnlocked_' + b + '_v1')); localStorage.removeItem(EDIT_UNLOCK_KEY); localStorage.removeItem(EDIT_UNLOCK_ALL_KEY); } catch (e) {}
    window.location.reload();
}

/* DEFINED IN data.js */

        // ─── أقسام شيتات الجرد (عناوين فواصل داخل الجدول) ───
        /* DEFINED IN data.js */

        // ─── معامل التحويل إلى باتش لكل 1000 من الوحدة الحالية ───
        // القيم الافتراضية مأخوذة من جداول Foodics (إدخال 1000 → كم باتش ظهر)
        const BATCH_LS_KEY = 'batchFactors_' + (window.BRANCH_ID || 'gardens') + '_v1';
        /* DEFINED IN data.js */
        function loadBatchFactorsFromLS() {
            const f = Object.assign({}, batchDefaults);
            try {
                const raw = localStorage.getItem(BATCH_LS_KEY);
                if (raw) Object.assign(f, JSON.parse(raw));
            } catch (e) { console.error(e); }
            if (typeof batchFactorFixes !== 'undefined') {
                Object.entries(batchFactorFixes).forEach(([k, bad]) => {
                    if (f[k] !== undefined && bad.includes(parseFloat(f[k]))) f[k] = batchDefaults[k];
                });
            }
            return f;
        }
        let batchFactors = loadBatchFactorsFromLS();

        // ─── تعريف شيتات الجرد الستة لتصدير CSV جاهز للاستيراد في Foodics ───
        // كل عنصر: n = الاسم في Foodics ، s = SKU في Foodics ، page = [sku, name] لعنصر الصفحة إذا اختلف
        /* DEFINED IN data.js */

        const packageSizeOptions = [0.3, 0.4, 1.0, 1.7, 4.0, 4.4, 5.0, 6.0, 9.0, 9.6, 10.0, 12.0, 13.5, 15.0, 18.0, 24.0, 25.0, 50.0, 100.0];
        const secondMultiplierOptions = [0.815, 1.0, 1.1, 25.0];
        const CLEAR_PASSWORD = "123";
        let systemData = {};
        // اسم ووحدة كل صنف من ملف المستويات (للعرض بس — ما بيدخل بأي حساب)، محفوظ لحاله لكل فرع
        const SYS_META_LS_KEY = 'sysMeta_' + (window.BRANCH_ID || 'gardens') + '_v1';
        let sysMeta = (() => { try { return JSON.parse(localStorage.getItem(SYS_META_LS_KEY)) || {}; } catch (e) { return {}; } })();
        let isSorted = false;
        let originalRows = [];
        // minimum values per index
        const minValues = new Array(inventoryData.length).fill(0);
        // جرد السوبر فايزر اللي انجلب (app-sup.js): لكل صنف { p: طرود, u: حبات, c: كراتين } — لحاله، وما بيلمس خانات الجرد
        const supUse = inventoryData.map(() => null);
        const removed = inventoryData.map(() => false); // مواد مشيولة من الجرد الحالي بس (app-removed.js)
        const supTotals = inventoryData.map(() => 0), ownTotals = inventoryData.map(() => 0);
        let supMeta = { sid: '', at: null }; // sid = رقم الجرد الحالي (بيتغيّر مع المسح والجرد الجديد)، at = وقت الجلب
        const SUP_CELLS = ['u', 'u2', 'u3']; // خاناته الثلاث
        function cleanSup(e) {
            if (!e) return null;
            const r = {};
            ['p', ...SUP_CELLS, 'c'].forEach(k => { const v = String(e[k] == null ? '' : e[k]).trim(); if (v) r[k] = v; });
            if (!Object.keys(r).length) return null;
            const w = cleanTareUse(e.w); // علب وسطول مطروحة
            if (w.length) r.w = w;
            return r;
        }
        // نفس معادلة calculateRow: طرود × حجمها + كراتين × حجمها + حبات بالمعامل، وبعدها الغرام والعلبة والباتش
        // ما بيطلع سالب ولا لانهائي أبداً: بيرجع 0 مع السبب (err)، والخانة بتحمرّ
        function supCalc(item, e, pkg, csz, op, val, bf) {
            if (!e) return { total: 0, err: '' };
            const raw = SUP_CELLS.reduce((t, k) => t + evaluateExpression(e[k]), 0);
            let unit = raw;
            if (!bf) unit = op === '*' ? unit * val : (val !== 0 ? unit / val : 0);
            let t = evaluateExpression(e.p) * pkg + evaluateExpression(e.c) * csz + unit;
            if (item.unit === 'G' || item.unit === 'ML') t *= 1000;
            if (!isFinite(t)) return { total: 0, err: 'inf' };
            if (t < -1e-6) return { total: 0, err: 'neg' };
            const s = applyTare(item, e.w, t, tareUnitMult(raw, op, val, bf));
            if (s.state === 'less') return { total: 0, err: 'less' };
            t = Math.max(0, s.net);
            return { total: bf ? t / 1000 * bf : t, err: '' };
        }
        const supTotal = (...a) => supCalc(...a).total;
        function rowSupCalc(i, e) {
            const val = id => document.getElementById(`${id}-${i}`).value;
            return supCalc(inventoryData[i], e, parseFloat(val('package')) || 1, cartonSizeOf(i), val('secondOp'), parseFloat(val('secondVal')) || 1, getBatchFactor(i));
        }

        // ─── مفاتيح الخانات ───
        // الطرود: 1-4 + 9 (الخامسة) | الحبات: 5-7 + 10 (الخامسة) + 8 (السالب، تبقى آخر خانة) | الكرتونة: 11 (مربع لحاله)
        // المفاتيح القديمة ما تغيّرت عشان الجرد المحفوظ والسحابة والأرشيف يضلوا شغّالين
        const PKG_KS = [1, 2, 3, 4, 9];
        const UNIT_KS = [5, 6, 7, 10, 8];
        const ADD_UNIT_KS = [5, 6, 7, 10];
        const CARTON_K = 11;
        const ROW_KS = [...PKG_KS, ...UNIT_KS];
        const NAV_KS = [...ROW_KS, CARTON_K];
        const ALL_KS = NAV_KS;
        const INPUT_NAMES = ALL_KS.map(k => 'input' + k);
        // حجم الكرتونة: من ملاحظة الصنف (كرتون = N) وإلا نفس حجم الطرد — بنفس وحدة الطرد، وقابل للتعديل بالجدول/البطاقة
        // حجم محفوظ من البطاقة/الجدول (itemExtras.carton) بيغلب الافتراضي، وبيضل بعد جرد جديد وبينزامن مع السحابة
        function cartonDefaultSize(item) {
            const saved = savedCartonSize(item);
            if (saved) return saved;
            const m = String((item && item.note) || '').match(/كرتون\S*\s*=\s*([\d.]+)/);
            return m ? parseFloat(m[1]) : (parseFloat(item && item.packageSize) || 1);
        }
        function cartonSizeOf(idx) {
            const el = document.getElementById(`cartonsize-${idx}`);
            const v = el ? parseFloat(el.value) : NaN;
            return (isFinite(v) && v > 0) ? v : cartonDefaultSize(inventoryData[idx]);
        }
        function sumKs(idx, ks) { return ks.reduce((t, k) => t + evaluateExpression((document.getElementById(`input${k}-${idx}`) || {}).value), 0); }

        // ─── HELPERS ───
        function evaluateExpression(expr) {
            if (!expr || expr.trim() === '') return 0;
            expr = expr.trim();
            if (!/^[\d\s\+\-\*\/\(\)\.]+$/.test(expr)) return 0;
            try {
                const result = Function('"use strict"; return (' + expr + ')')();
                return isNaN(result) ? 0 : result;
            } catch (e) { return 0; }
        }

        // ─── CREATE TABLE ───
        function createTable() {
            loadPreviousSnapshot();
            const tbody = document.getElementById('tableBody');
            tbody.innerHTML = '';
            const sectionKeys = Object.keys(sectionStarts).map(Number).sort((a, b) => a - b);
            inventoryData.forEach((item, index) => {
                if (sectionStarts[index]) {
                    const sr = document.createElement('tr');
                    sr.className = 'section-row';
                    const secLabel = sectionStarts[index];
                    const secSheet = sheetIdForSectionLabel(secLabel);
                    const kIdx = sectionKeys.indexOf(index);
                    const secEnd = kIdx >= 0 && kIdx < sectionKeys.length - 1 ? sectionKeys[kIdx + 1] : inventoryData.length;
                    let secBtns = '';
                    if (secSheet) {
                        secBtns = `<span class="sec-actions"><button class="sec-btn sec-btn-xlsx" onclick="exportSheetXLSX('${secSheet}')">📊 Excel</button><button class="sec-btn sec-btn-csv" onclick="exportSheetCSV('${secSheet}')">📥 CSV</button></span>`;
                    } else {
                        // قسم بصري لا يقابل شيت فوديكس واحد (مثل: الماتركس والمياه، خارج الشيت) — نصدّر أصنافه بالفهرس مباشرة
                        const rid = 'sec' + index;
                        secBtns = `<span class="sec-actions"><button class="sec-btn sec-btn-xlsx" onclick="exportRangeXLSX('${rid}', '${secLabel.replace(/'/g, "\\'")}', ${index}, ${secEnd})">📊 Excel</button><button class="sec-btn sec-btn-csv" onclick="exportRangeCSV('${rid}', '${secLabel.replace(/'/g, "\\'")}', ${index}, ${secEnd})">📥 CSV</button></span>`;
                    }
                    sr.innerHTML = `<td colspan="20"><span class="sec-label">${secLabel}</span>${secBtns}</td>`;
                    tbody.appendChild(sr);
                }
                const row = document.createElement('tr');
                row.dataset.index = index;
                // نضمن أن قيمة الصنف نفسها موجودة ضمن الخيارات حتى لو لم تكن بالقائمة الجاهزة (مثل ÷3.5 أو ÷0.4)
                const pkgList = packageSizeOptions.includes(item.packageSize) ? packageSizeOptions : [...packageSizeOptions, item.packageSize].sort((a, b) => a - b);
                let pkgOpts = pkgList.map(s => `<option value="${s}" ${s === item.packageSize ? 'selected' : ''}>${s}</option>`).join('');
                let secOpOpts = `<option value="*" ${item.secondOp === '*' ? 'selected' : ''}>×</option><option value="/" ${item.secondOp === '/' ? 'selected' : ''}>÷</option>`;
                const secValList = secondMultiplierOptions.includes(item.secondVal) ? secondMultiplierOptions : [...secondMultiplierOptions, item.secondVal].sort((a, b) => a - b);
                let secValOpts = secValList.map(v => `<option value="${v}" ${v === item.secondVal ? 'selected' : ''}>${v}</option>`).join('');
                const isFixed = item.isFixed;
                const fixClass = isFixed ? 'fixed-coeff' : '';
                const disabled = isFixed ? 'disabled' : '';
                let badge = '';
                if (item.unit === 'G') badge = '<span class="unit-badge unit-g">G</span>';
                else if (item.unit === 'ML') badge = '<span class="unit-badge unit-ml">ML</span>';
                else if (item.unit === 'PC') badge = '<span class="unit-badge unit-pc">PC</span>';
                const noteBtn = item.note
                    ? `<button class="note-btn" onclick="showNote(${index})" title="ملاحظة">📌</button>`
                    : '';
                row.innerHTML = `
<td data-col="result"><div class="result-cell" data-index="${index}" tabindex="0" title="انقر للنسخ — ↑↓ للتنقل"><span id="result-${index}">0</span><span class="batch-tag" id="btag-${index}" style="display:none">باتش</span><span class="tare-tag" id="ttag-${index}" dir="ltr" hidden></span><span class="sup-tag" id="stag-${index}" hidden></span><span class="prev-diff" id="prevDiff-${index}"></span></div></td>
<td class="batch-cell" data-col="batch"><input type="text" inputmode="decimal" autocomplete="off" readonly id="batchf-${index}" value="${lookupByItem(batchFactors, item) !== undefined ? lookupByItem(batchFactors, item) : ''}" oninput="onFactorInput(this, ${index})" ondblclick="unlockFactor(this)" onblur="lockFactor(this)" onkeydown="if(event.key==='Enter') this.blur()" placeholder="—" title="كم باتش يساوي 1000 ${item.unit} — دبل كليك للتعديل"><div class="batch-result" id="batchres-${index}">—</div></td>
<td data-col="diff"><div class="diff-cell diff-zero" id="diff-${index}"><span id="diffValue-${index}">-</span></div></td>
<td class="min-cell" data-col="min"><input type="number" inputmode="decimal" id="min-${index}" value="0" min="0" oninput="onMinChange(${index})" placeholder="0" title="الحد الأدنى"></td>
<td data-col="name"><div class="item-name">${item.name}${noteBtn}<button type="button" class="note-btn cmt-btn" id="cbtn-${index}" onclick="showNote(${index}, true)" title="في تعليق — اكبس تشوفه" hidden>💬</button><button type="button" class="row-merge-btn" onclick="event.stopPropagation(); confirmMerge(${index})" title="تجميع: الطرود بأول خانة طرد والحبات بأول خانة حبة">🧮</button><button type="button" class="row-merge-btn row-out-btn" onclick="event.stopPropagation(); askRemove([${index}], true)" title="شيل المادة من هالجرد (بترجع بكبسة)" aria-label="شيل المادة من هالجرد">🗑️</button></div></td>
<td data-col="pkg"><select id="package-${index}" onchange="calculateRow(${index})" ${disabled}>${pkgOpts}</select></td>
<td><input type="text" inputmode="decimal" autocomplete="off" id="input1-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td><input type="text" inputmode="decimal" autocomplete="off" id="input2-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td><input type="text" inputmode="decimal" autocomplete="off" id="input3-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td><input type="text" inputmode="decimal" autocomplete="off" id="input4-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td><input type="text" inputmode="decimal" autocomplete="off" id="input9-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td class="section-divider gap-col"><select hidden id="multiplier-${index}" onchange="calculateRow(${index})" ${disabled}>${pkgOpts}</select></td>
<td class="section-divider"><input type="text" inputmode="decimal" autocomplete="off" id="input5-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td class="section-divider"><input type="text" inputmode="decimal" autocomplete="off" id="input6-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td class="section-divider"><input type="text" inputmode="decimal" autocomplete="off" id="input7-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td class="section-divider"><input type="text" inputmode="decimal" autocomplete="off" id="input10-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0"></td>
<td class="section-divider"><input type="text" inputmode="decimal" autocomplete="off" id="input8-${index}" class="negative-allowed" oninput="onExprInput(this, ${index})" placeholder="-0"></td>
<td class="section-divider">
  <div class="multiplier-box">
    <select id="secondOp-${index}" onchange="calculateRow(${index})" class="op-select ${item.secondOp === '*' ? 'op-multiply' : 'op-divide'} ${fixClass}" ${disabled}>${secOpOpts}</select>
    <select id="secondVal-${index}" onchange="calculateRow(${index})" class="${fixClass}" ${disabled}>${secValOpts}</select>
  </div>
</td>
<td class="section-divider"><span class="sku-display">${item.sku}</span>${badge}</td>
<td class="section-divider"><span style="font-weight:700;color:var(--muted)">${item.unit}</span></td>
<td class="carton-td"><div class="carton-cell"><input type="text" inputmode="decimal" autocomplete="off" id="input11-${index}" oninput="onExprInput(this, ${index})" onkeydown="if(event.key==='Enter') lockInput(this)" ondblclick="unlockInput(this)" placeholder="0" title="عدد الكراتين"><span class="carton-x">×</span><input type="number" inputmode="decimal" class="carton-size" id="cartonsize-${index}" value="${cartonDefaultSize(item)}" min="0" step="any" oninput="onCartonSizeInput(${index})" title="حجم الكرتونة (بنفس وحدة الطرد)"></div></td>`;
                tbody.appendChild(row);
            });
            originalRows = Array.from(tbody.children);
            setupEventListeners();
            loadSavedData();
            inventoryData.forEach((_, i) => {
                updateBatchDisplay(i);
                fitTableRow(i);
                unlockEmptyCells(i);
                updateCommentBtn(i);
                INPUT_NAMES.forEach(n => {
                    const el = document.getElementById(`${n}-${i}`);
                    if (el && el.value) el.title = el.value;
                    if (el && cellHasValue(el)) lockExprCell(el);
                });
            });
            applyInputMode();
        }

        // ─── CALCULATE ───
        function calculateRow(index) {
            const item = inventoryData[index];
            const packageSize = parseFloat(document.getElementById(`package-${index}`).value) || 1;
            const input1 = evaluateExpression(document.getElementById(`input1-${index}`).value);
            const input2 = evaluateExpression(document.getElementById(`input2-${index}`).value);
            const input3 = evaluateExpression(document.getElementById(`input3-${index}`).value);
            const input4 = evaluateExpression(document.getElementById(`input4-${index}`).value);
            const input5 = evaluateExpression(document.getElementById(`input5-${index}`).value);
            const input6 = evaluateExpression(document.getElementById(`input6-${index}`).value);
            const input7 = evaluateExpression(document.getElementById(`input7-${index}`).value);
            const input8 = evaluateExpression(document.getElementById(`input8-${index}`).value);
            const input9 = evaluateExpression(document.getElementById(`input9-${index}`).value);
            const input10 = evaluateExpression(document.getElementById(`input10-${index}`).value);
            const cartonCnt = evaluateExpression(document.getElementById(`input11-${index}`).value);
            const secondOp = document.getElementById(`secondOp-${index}`).value;
            const secondVal = parseFloat(document.getElementById(`secondVal-${index}`).value) || 1;
            const bf = getBatchFactor(index);
            const firstSection = (input1 + input2 + input3 + input4 + input9) * packageSize + cartonCnt * cartonSizeOf(index);
            let secondSection = input5 + input6 + input7 + input8 + input10;
            const unitMult = tareUnitMult(secondSection, secondOp, secondVal, bf);
            // إذا كان للصنف معامل باتش: نتجاهل ÷/× المعامل القديم لتفادي التحويل المزدوج
            if (!bf) secondSection = secondOp === '*' ? secondSection * secondVal : (secondVal !== 0 ? secondSection / secondVal : 0);
            let total = firstSection + secondSection;
            if (item.unit === 'G' || item.unit === 'ML') total = total * 1000;
            // وزن العلبة الفاضية (إذا انكبس «اطرح» بالبطاقة) بينشال هون، فكل شي بعده بياخد الصافي
            tareState[index] = applyTare(item, tareUse[index], total, unitMult);
            total = tareState[index].net;
            // التحويل إلى باتش: (المجموع بالوحدة الخام ÷ 1000) × معامل الباتش
            if (bf) total = total / 1000 * bf;
            ownTotals[index] = total;
            supTotals[index] = rowSupCalc(index, supUse[index]).total;
            total += supTotals[index];
            updateSupTag(index);
            document.getElementById(`result-${index}`).textContent = total.toLocaleString('en-US', { maximumFractionDigits: bf ? 5 : 2 });
            updateBatchDisplay(index);
            updateTareTag(index);
            syncCoeffState(index);
            checkMinimum(index);
            updateDiff(index);
            updatePrevDiffDisplay(index, total);
            updateGrandTotal();
            fitTableRow(index);
            unlockEmptyCells(index);
            triggerAutoSave();
        }

        // ─── MINIMUM CHECK ───
        function onMinChange(index) {
            minValues[index] = parseFloat(document.getElementById(`min-${index}`).value) || 0;
            checkMinimum(index);
            fitTableInput(document.getElementById(`min-${index}`));
            triggerAutoSave();
        }
        function checkMinimum(index) {
            const minVal = minValues[index];
            if (minVal === 0) {
                // ignore
                document.getElementById(`min-${index}`).parentElement.classList.remove('min-alert-min');
                document.getElementById(`result-${index}`).classList.remove('min-alert-result', 'pulse-red');
                document.querySelector(`tr[data-index="${index}"]`).classList.remove('min-alert-row');
                return;
            }
            const result = parseFloat(document.getElementById(`result-${index}`).textContent.replace(/,/g, '')) || 0;
            const inputEl = document.getElementById(`min-${index}`);
            const resultCell = document.getElementById(`result-${index}`);
            const row = document.querySelector(`tr[data-index="${index}"]`);
            if (result < minVal) {
                inputEl.parentElement.classList.add('min-alert-min');
                resultCell.classList.add('min-alert-result', 'pulse-red');
                row.classList.add('min-alert-row');
            } else {
                inputEl.parentElement.classList.remove('min-alert-min');
                resultCell.classList.remove('min-alert-result', 'pulse-red');
                row.classList.remove('min-alert-row');
            }
        }

        // ─── DIFF ───
        function updateDiff(index) {
            const sku = inventoryData[index].sku.toLowerCase();
            const manualQty = parseFloat(document.getElementById(`result-${index}`).textContent.replace(/,/g, '')) || 0;
            const diffCell = document.getElementById(`diff-${index}`);
            const diffValue = document.getElementById(`diffValue-${index}`);
            if (systemData[sku] !== undefined) {
                const diff = manualQty - systemData[sku];
                diffValue.textContent = diff.toLocaleString('en-US', { maximumFractionDigits: getBatchFactor(index) ? 5 : 2 });
                diffCell.classList.remove('diff-positive', 'diff-negative', 'diff-zero');
                if (diff > 0) diffCell.classList.add('diff-positive');
                else if (diff < 0) diffCell.classList.add('diff-negative');
                else diffCell.classList.add('diff-zero');
                const row = document.querySelector(`tr[data-index="${index}"]`);
                row.classList.remove('has-negative-diff', 'has-positive-diff');
                if (diff < 0) row.classList.add('has-negative-diff');
                else if (diff > 0) row.classList.add('has-positive-diff');
            } else {
                diffValue.textContent = '-';
                diffCell.classList.remove('diff-positive', 'diff-negative');
                diffCell.classList.add('diff-zero');
                document.querySelector(`tr[data-index="${index}"]`).classList.remove('has-negative-diff', 'has-positive-diff');
            }
            updateDiffSummary();
        }
        function updateDiffSummary() {
            let totalDiff = 0, withDiff = 0, matched = 0;
            inventoryData.forEach((item, i) => {
                if (removed[i]) return;
                const sk = item.sku.toLowerCase();
                if (systemData[sk] !== undefined) {
                    const manual = parseFloat(document.getElementById(`result-${i}`).textContent.replace(/,/g, '')) || 0;
                    const diff = manual - systemData[sk];
                    totalDiff += diff;
                    if (diff !== 0) withDiff++; else matched++;
                }
            });
            document.getElementById('totalDiff').textContent = totalDiff.toLocaleString('en-US', { maximumFractionDigits: 2 });
            document.getElementById('itemsWithDiff').textContent = withDiff;
            document.getElementById('itemsMatched').textContent = matched;
            scheduleViewsRefresh();
        }

        function updateGrandTotal() {
            let grand = 0;
            inventoryData.forEach((_, i) => grand += removed[i] ? 0 : parseFloat(document.getElementById(`result-${i}`).textContent.replace(/,/g, '')) || 0);
            document.getElementById('grandTotal').textContent = `📊 المجموع الكلي للجرد: ${grand.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
        }

        // ─── SORT ───
        function sortByVariance() {
            const tbody = document.getElementById('tableBody');
            tbody.querySelectorAll('tr.section-row').forEach(r => r.classList.add('hidden'));
            const rows = Array.from(tbody.querySelectorAll('tr[data-index]'));
            rows.sort((a, b) => {
                const ia = parseInt(a.dataset.index);
                const ib = parseInt(b.dataset.index);
                const da = Math.abs(parseFloat(document.getElementById(`diffValue-${ia}`).textContent.replace(/,/g, '')) || 0);
                const db = Math.abs(parseFloat(document.getElementById(`diffValue-${ib}`).textContent.replace(/,/g, '')) || 0);
                return db - da;
            });
            rows.forEach(r => tbody.appendChild(r));
            isSorted = true;
            document.getElementById('sortBanner').classList.add('active');
            showToast('تم الترتيب حسب أكبر فرق', 'success');
        }
        function resetSort() {
            const tbody = document.getElementById('tableBody');
            originalRows.forEach(r => tbody.appendChild(r));
            tbody.querySelectorAll('tr.section-row').forEach(r => r.classList.remove('hidden'));
            isSorted = false;
            document.getElementById('sortBanner').classList.remove('active');
            showToast('تم إعادة الترتيب الأصلي', 'success');
        }

        // ─── EVENT LISTENERS ───
        function setupEventListeners() {
            // ── Fix: use delegation on tbody so dynamically-sorted rows always work ──
            document.getElementById('tableBody').addEventListener('click', function (e) {
                const cell = e.target.closest('.result-cell');
                if (!cell) return;
                cell.focus();
                copyResultCell(cell);
            });
            // Arrow key navigation + Enter copy on result-cells
            document.getElementById('tableBody').addEventListener('keydown', function (e) {
                const cell = e.target.closest('.result-cell');
                if (!cell) return;
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    // find the next/prev result-cell in DOM order (works even when sorted)
                    const all = Array.from(document.querySelectorAll('.result-cell'));
                    const ci = all.indexOf(cell);
                    const next = e.key === 'ArrowDown' ? all[ci + 1] : all[ci - 1];
                    if (next) { next.focus(); copyResultCell(next); }
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    copyResultCell(cell);
                }
            });
            document.getElementById('searchInput').addEventListener('input', function () {
                const term = normalizeSearch(this.value);
                document.querySelectorAll('#tableBody tr').forEach((row) => {
                    if (row.classList.contains('section-row')) { row.classList.toggle('hidden', !!term || isSorted); return; }
                    const i = parseInt(row.dataset.index);
                    if (itemMatchesSearch(inventoryData[i], term)) { row.classList.remove('hidden'); if (term) row.classList.add('highlighted'); else row.classList.remove('highlighted'); }
                    else { row.classList.add('hidden'); row.classList.remove('highlighted'); }
                });
            });
            document.getElementById('searchInput').addEventListener('keydown', function (e) {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                const term = normalizeSearch(this.value);
                if (invView !== 'table') { // جدول الفروقات: افتح بطاقة أول صنف مطابق
                    const first = term ? inventoryData.findIndex(it => itemMatchesSearch(it, term)) : -1;
                    if (first >= 0) openCardFromBoard(first);
                    return;
                }
                let firstVisible = null;
                document.querySelectorAll('#tableBody tr').forEach((row) => {
                    if (row.classList.contains('section-row')) { row.classList.toggle('hidden', !!term || isSorted); return; }
                    const i = parseInt(row.dataset.index);
                    if (itemMatchesSearch(inventoryData[i], term)) { row.classList.remove('hidden'); if (term && !firstVisible) firstVisible = row; }
                    else row.classList.add('hidden');
                });
                if (term) {
                    this.select(); if (firstVisible) {
                        setTimeout(() => {
                            const idx = parseInt(firstVisible.dataset.index);
                            const cols = INPUT_NAMES;
                            let target = null;
                            for (const col of cols) {
                                const el = document.getElementById(`${col}-${idx}`);
                                if (el && !el.disabled && !el.readOnly) { target = el; break; }
                            }
                            if (target) { target.focus(); target.select(); }
                        }, 100);
                    }
                }
            });
            document.addEventListener('keydown', function (e) {
                if (e.target.closest && e.target.closest('#icardExtras')) return; // التعليق وأوزان العلب: إنتر إلهم
                if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.type !== 'file' && e.target.type !== 'password' && e.target.id !== 'searchInput' && e.target.id !== 'cardSearchInput' && !(e.target.id || '').startsWith('batchf-') && !(e.target.id || '').startsWith('cinput')) {
                    e.preventDefault();
                    const bar = document.getElementById('opBar');
                    if (bar) bar.classList.remove('show');
                    opBarTarget = null;
                    jumpToSearch();
                }
            });
            document.getElementById('passwordInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') verifyPassword(); });
            document.querySelectorAll('input[type="text"]').forEach(input => {
                input.addEventListener('keydown', function (e) {
                    if (!this.id.startsWith('input')) return;
                    const [colName, rowIndex] = this.id.split('-');
                    const row = parseInt(rowIndex);
                    let targetId = null;
                    const near = d => { let r = row + d; while (removed[r]) r += d; return r; }; // المشيولة مخفية: بننط عنها
                    if (e.key === 'ArrowDown') { targetId = `${colName}-${near(1)}`; e.preventDefault(); }
                    else if (e.key === 'ArrowUp') { targetId = `${colName}-${near(-1)}`; e.preventDefault(); }
                    else if (e.key === 'ArrowLeft') { const p = NAV_KS.indexOf(parseInt(colName.replace('input', ''))); if (p >= 0 && p < NAV_KS.length - 1) targetId = `input${NAV_KS[p + 1]}-${row}`; e.preventDefault(); }
                    else if (e.key === 'ArrowRight') { const p = NAV_KS.indexOf(parseInt(colName.replace('input', ''))); if (p > 0) targetId = `input${NAV_KS[p - 1]}-${row}`; e.preventDefault(); }
                    if (targetId) { const next = document.getElementById(targetId); if (next) { next.focus(); next.select(); } }
                });
            });
            // الحفظ لحظي مع كل حركة (triggerAutoSave) — هدول شبكة أمان لو حفظة سابقة فشلت
            ['beforeunload', 'pagehide'].forEach(ev => window.addEventListener(ev, flushSave));
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) flushSave();
                else if (changedElsewhere) location.reload();
            });
            setInterval(flushSave, 30000);
            // نفس الفرع مفتوح بتبويب تاني وانحفظ منه شي: هالنسخة صارت قديمة، فمنعيد تحميلها بدل ما تكتب فوق الشغل الجديد
            window.addEventListener('storage', e => {
                if (importInProgress || FORCE_VIEW_PARAM) return; // صفحة المراجعة بتقرأ من السحابة بس
                // أوزان العلب والتعليقات: بتتحدّث بدون إعادة تحميل
                if (e.key === EXTRAS_LS_KEY) { itemExtras = loadExtras(); refreshExtrasUI(); return; }
                if (e.key !== null && e.key !== window.LS_KEY) return;
                changedElsewhere = true;
                clearTimeout(elsewhereTimer);
                if (!document.hidden) elsewhereTimer = setTimeout(() => location.reload(), 1500);
            });
        }

        function showNote(index, comment) {
            const item = inventoryData[index];
            const txt = comment ? commentOf(index) : item.note;
            if (!txt) return;
            document.querySelector('#noteModal .note-icon-lg').textContent = comment ? '💬' : '📌';
            document.getElementById('noteTitle').textContent = item.name;
            document.getElementById('noteSku').textContent = item.sku;
            document.getElementById('noteBody').textContent = txt;
            document.getElementById('noteModal').classList.add('show');
        }
        function closeNoteModal() { document.getElementById('noteModal').classList.remove('show'); }
        // تطبيع البحث العربي: ة=ه، أ/إ/آ=ا، ى=ي — "بندورة" و"بندوره" سيان
        function normalizeSearch(str) {
            return String(str || '')
                .toLowerCase()
                .replace(/[ةه]/g, 'ه')
                .replace(/[أإآا]/g, 'ا')
                .replace(/[يى]/g, 'ي');
        }
        // ─── مفتاح التخزين لكل صنف (SKU + الاسم) + خطة بديلة بالاسم القديم ───
        // لو صنف تغيّر اسمه بـ data.js (تقصير الاسم مثلاً)، أي بيانات محفوظة قبل التغيير
        // (محلياً أو بالسحابة) بتضل تنقرأ صح عن طريق legacyNames (خريطة SKU → الاسم القديم)
        function keyForItem(item) { return item.sku + '||' + item.name; }
        // بيرجع كل مفاتيح الأسماء القديمة الممكنة لصنف — الاسم ممكن يتغيّر أكتر من مرة بمرور الوقت،
        // فـ legacyNames[sku] ممكن يكون نص واحد (اسم قديم واحد) أو مصفوفة (أكتر من اسم قديم)
        function legacyKeysForItem(item) {
            const ln = (typeof legacyNames !== 'undefined' && legacyNames) ? legacyNames[item.sku] : null;
            if (!ln) return [];
            const names = Array.isArray(ln) ? ln : [ln];
            return names.map(n => item.sku + '||' + n);
        }
        function lookupByItem(dataObj, item) {
            if (!dataObj) return undefined;
            const v = dataObj[keyForItem(item)];
            if (v !== undefined) return v;
            for (const lk of legacyKeysForItem(item)) {
                if (dataObj[lk] !== undefined) return dataObj[lk];
            }
            return undefined;
        }
        // مطابقة البحث لصنف: بالاسم، أو الـ SKU، أو حقل "filter" الاختياري بـ data.js
        // (كلمات بحث إضافية بدون ما تغيّر الاسم المعروض — مثلاً "بشاميل" لصنف اسمه "باشميل")
        // البحث بتسلسل كلمات حر: كل كلمة تكتبها لازم تكون موجودة بمكان ما (الاسم أو الفلتر)،
        // بغض النظر عن ترتيبها — "طب صح" أو "صح طب" الاثنين بيطلعوا "صحن كشري - طبق"
        function itemMatchesSearch(item, normalizedTerm) {
            if (!normalizedTerm) return true;
            const sku = (item.sku || '').toLowerCase();
            if (sku.includes(normalizedTerm)) return true;
            const haystack = normalizeSearch(item.name) + ' ' + normalizeSearch(item.filter || '');
            const words = normalizedTerm.split(/\s+/).filter(Boolean);
            return words.length > 0 && words.every(w => haystack.includes(w));
        }
        // كل مسج بيضل 4 ثواني على الأقل (والطويل أكثر)، وإله ✕ لحاله. مسج جديد بيطلع فوق القديم بدل ما يمسحه
        function showToast(msg, type = 'success') {
            msg = String(msg);
            const box = document.getElementById('toast');
            const same = [...box.children].find(x => x.dataset.msg === msg);
            if (same) same.remove(); // نفس المسج مرة ثانية: بيبلش وقته من جديد
            const t = document.createElement('div'), x = document.createElement('button');
            t.className = `toast ${type} show`;
            t.dataset.msg = msg;
            t.append(Object.assign(document.createElement('span'), { textContent: msg }), x);
            x.type = 'button';
            x.textContent = '✕';
            x.setAttribute('aria-label', 'إغلاق');
            x.addEventListener('pointerdown', e => e.preventDefault()); // ما تطير الخانة اللي عم تكتب فيها
            x.addEventListener('mousedown', e => e.preventDefault());
            x.addEventListener('click', e => { e.stopPropagation(); t.remove(); });
            box.prepend(t);
            while (box.children.length > 4) box.lastElementChild.remove();
            setTimeout(() => t.remove(), Math.min(12000, Math.max(type === 'error' ? 6000 : 4000, msg.length * 90)));
        }
        function copyResultCell(cell) {
            const index = cell.dataset.index;
            const val = document.getElementById(`result-${index}`).textContent.replace(/,/g, '');
            const copy = (v) => {
                cell.classList.add('copied');
                setTimeout(() => cell.classList.remove('copied'), 900);
                showToast(`${inventoryData[index].name} — ${v}`, 'success');
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(val).then(() => copy(val)).catch(() => { fallbackCopy(val); copy(val); });
            } else { fallbackCopy(val); copy(val); }
        }
        function fallbackCopy(text) {
            const ta = document.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); showToast('تم النسخ', 'success'); } catch (e) { }
            document.body.removeChild(ta);
        }
        let pendingPasswordAction = 'clear';
        let pendingDeleteHistoryAt = null;
        function setPwText(title, msg) { document.getElementById('pwTitle').textContent = title; document.getElementById('pwMsg').textContent = msg; }
        function confirmClearAll() { pendingPasswordAction = 'clear'; setPwText('🗑️ Delete', 'بيمسح أرقام الجرد وبيانات النظام مع بعض، وما بينحفظوا بالأرشيف. وشغل السوبر فايزر بينمسح كمان. أوزان العلب والكراتين والتعليقات والحدود بتضل. اكتب كلمة السر'); document.getElementById('passwordModal').classList.add('show'); document.getElementById('passwordInput').value = ''; document.getElementById('passwordInput').focus(); }
        function confirmNewInventory() { pendingPasswordAction = 'newInventory'; setPwText('🆕 بدء جرد جديد', 'الجرد الحالي بينحفظ بالأرشيف وبعدها الجدول بيفضى، وخانات السوبر فايزر كمان (اللي ما جلبته منها ما بينحفظ). أوزان العلب والكراتين والتعليقات والحدود بتضل. اكتب كلمة السر'); document.getElementById('passwordModal').classList.add('show'); document.getElementById('passwordInput').value = ''; document.getElementById('passwordInput').focus(); }
        function confirmDeleteHistoryEntry(archivedAt) {
            pendingPasswordAction = 'deleteHistory';
            pendingDeleteHistoryAt = archivedAt;
            document.getElementById('passwordModal').classList.add('show');
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordInput').focus();
        }
        function confirmForcePull() {
            pendingPasswordAction = 'forcePull';
            document.getElementById('passwordModal').classList.add('show');
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordInput').focus();
        }
        // الزر اليدوي بس محمي بكلمة سر (مشان ما تنكبس بالغلط) — المزامنة التلقائية بالخلفية
        // (عند فتح الصفحة، وكل 20 حفظة) تضل صامتة وما بتطلب كلمة سر إطلاقاً
        function confirmSync() {
            pendingPasswordAction = 'sync';
            setPwText('🔄 مزامنة مع السحابة', 'اكتب كلمة السر');
            document.getElementById('passwordModal').classList.add('show');
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordInput').focus();
        }
        function closePasswordModal() {
            document.getElementById('passwordModal').classList.remove('show');
            document.getElementById('pwTitle').textContent = '🔐 تأكيد مسح البيانات';
            document.getElementById('pwMsg').textContent = 'هذا الإجراء لا يمكن التراجع عنه!';
        }
        // الانتقال لفرع تاني بكلمة السر — مشان ما ينكبس بالغلط ويكمّل الجرد على الفرع الغلط
        let pendingNavHref = '';
        function confirmBranchNav(a) {
            if (VIEW_ONLY) { location.href = a.href; return; } // عرض بس: ما في جرد يروح عالفرع الغلط
            pendingPasswordAction = 'nav';
            pendingNavHref = a.href;
            document.getElementById('pwTitle').textContent = '🔐 الانتقال إلى ' + a.textContent.trim();
            document.getElementById('pwMsg').textContent = 'متأكد إنك بدك تطلع من ' + (window.BRANCH_NAME || 'هالفرع') + '؟ اكتب كلمة السر';
            document.getElementById('passwordModal').classList.add('show');
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordInput').focus();
            return false;
        }
        function verifyPassword() {
            if (FORCE_VIEW_PARAM) return;
            if (document.getElementById('passwordInput').value === CLEAR_PASSWORD) {
                closePasswordModal();
                if (pendingPasswordAction === 'newInventory') startNewInventory();
                else if (pendingPasswordAction === 'deleteHistory') deleteHistoryEntry(pendingDeleteHistoryAt);
                else if (pendingPasswordAction === 'forcePull') forcePullFromCloud();
                else if (pendingPasswordAction === 'sync') syncWithCloud(false);
                else if (pendingPasswordAction === 'unlockEdit') unlockEditAndReload();
                else if (pendingPasswordAction === 'remove') applyRemove();
                else if (pendingPasswordAction === 'nav') location.href = pendingNavHref;
                else clearAllData();
            }
            else { showToast('كلمة المرور غير صحيحة!', 'error'); document.getElementById('passwordInput').value = ''; document.getElementById('passwordInput').focus(); }
        }

        // ─── SYSTEM DATA ───
        // ═══ قراءة الملف بأي ترميز (أندرويد يصدّر أحياناً UTF-16 أو windows-1256) ═══
        function decodeSysBuffer(buf) {
            const bytes = new Uint8Array(buf);
            if (bytes[0] === 0x50 && bytes[1] === 0x4B) return '__XLSX__'; // ملف Excel مضغوط
            if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
            if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf);
            let zeros = 0; const n = Math.min(bytes.length, 400);
            for (let i = 0; i < n; i++) if (bytes[i] === 0) zeros++;
            if (zeros > n * 0.2) return new TextDecoder('utf-16le').decode(buf);
            const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buf);
            if (!utf8.includes('\uFFFD')) return utf8;
            try { return new TextDecoder('windows-1256').decode(buf); } catch (e) { return utf8; }
        }
        function detectSysSep(line) {
            const counts = { ',': 0, ';': 0, '\t': 0 }; let inQ = false;
            for (const ch of line) {
                if (ch === '"') inQ = !inQ;
                else if (!inQ && counts[ch] !== undefined) counts[ch]++;
            }
            return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        }
        function splitSysLine(line, sep) {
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
        // تحليل نص النظام (CSV أو JSON) — يرجع عدد المواد أو يرمي خطأ برسالة واضحة
        function parseSystemText(content, mergeMode) {
            content = String(content || '').replace(/^\uFEFF/, '').trim();
            if (!content) throw new Error('المحتوى فارغ');
            if (!mergeMode) systemData = {}; // sysMeta بيضل: الأسماء اللي انعرفت من ملفات سابقة بتنفع لو الملف الجديد بلا أسماء
            if (content[0] === '[' || content[0] === '{') {
                const arr = JSON.parse(content);
                (Array.isArray(arr) ? arr : [arr]).forEach(item => {
                    const sku = (item.SKU || item.sku || '').toString().trim().toLowerCase();
                    if (sku) systemData[sku] = parseFloat(item.Quantity || item.quantity || item.Qty || item.qty || 0);
                });
            } else {
                const lines = content.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                if (lines.length < 2) throw new Error('الملف ناقص — سطر واحد فقط');
                const sep = detectSysSep(lines[0]);
                const headers = splitSysLine(lines[0], sep).map(h => h.toLowerCase());
                let si = headers.findIndex(h => h.includes('sku') || h.includes('كود') || h.includes('رمز'));
                let qi = headers.findIndex(h => h.includes('quantity') || h.includes('qty') || h.includes('كمية') || h.includes('الكمية') || h.includes('رصيد'));
                const ni = headers.findIndex(h => h === 'name' || h.includes('الاسم') || h.includes('اسم'));
                const ui = headers.findIndex(h => h.includes('unit') || h.includes('وحدة'));
                let start = 1;
                if (si < 0 || qi < 0) {
                    // لا عناوين معروفة؟ خمّن: عمود يشبه sk-0000 هو الكود، وآخر عمود رقمي هو الكمية
                    const probe = splitSysLine(lines[1] || lines[0], sep);
                    si = probe.findIndex(c => /^(sk|p)-?\d+/i.test(c));
                    for (let k = probe.length - 1; k >= 0; k--) { if (/^-?[\d.,]+$/.test(probe[k])) { qi = k; break; } }
                    if (si < 0 || qi < 0) throw new Error('ما لقيت أعمدة SKU والكمية — تأكد أنه ملف CSV من فوديكس');
                    start = /sku|كود|quantity|كمية/i.test(lines[0]) ? 1 : 0;
                }
                for (let i = start; i < lines.length; i++) {
                    const cols = splitSysLine(lines[i], sep);
                    const sku = (cols[si] || '').toLowerCase();
                    if (!sku) continue;
                    const q = parseFloat(String(cols[qi] || '0').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, ''));
                    systemData[sku] = isNaN(q) ? 0 : q;
                    if (ni >= 0 || ui >= 0) sysMeta[sku] = { name: ni >= 0 ? (cols[ni] || '') : '', unit: ui >= 0 ? (cols[ui] || '') : '' };
                }
                if (!Object.keys(systemData).length) throw new Error('ما قدرت أقرأ أي صنف من الملف');
            }
            try { localStorage.setItem(SYS_META_LS_KEY, JSON.stringify(sysMeta)); } catch (e) {}
            return Object.keys(systemData).length;
        }
        function refreshLiveAfterSystemUpdate() {
            const a = document.activeElement;
            if (!a || !a.matches || !a.matches('input[id^="input"], input[id^="min-"], input[id^="batchf-"]')) return;
            const row = a.closest('tr[data-index]');
            if (!row) return;
            renderLive(parseInt(row.dataset.index), a);
        }
        function applySystemData() {
            const matched = Object.keys(systemData).filter(sku => inventoryData.some(item => item.sku.toLowerCase() === sku)).length;
                    inventoryData.forEach((_, i) => updateDiff(i));
                    let sysTotal = 0;
                    inventoryData.forEach(item => { if (systemData[item.sku.toLowerCase()] !== undefined) sysTotal += systemData[item.sku.toLowerCase()]; });
                    document.getElementById('systemTotal').textContent = `💻 المجموع الكلي من النظام: ${sysTotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
            showToast(`تم تحميل ${Object.keys(systemData).length} مادة، ${matched} متطابقة`, 'success');
            saveData();
            // نفس الملف لصفحة المشتريات الموحدة (purchasing/app.js) — بدون رفعة ثانية
            if (!VIEW_ONLY) try {
                const key = `purchasing_qty_${window.BRANCH_ID || 'gardens'}_v1`;
                localStorage.setItem(key + '_time', new Date().toISOString());
                localStorage.setItem(key, JSON.stringify(systemData));
            } catch (e) {}
            if (window.refreshShopTab) window.refreshShopTab();
            refreshLiveAfterSystemUpdate();
        }
        function uploadSystemData() {
            const files = Array.from(document.getElementById('systemFile').files || []);
            if (!files.length) { showToast('الرجاء اختيار ملف أولاً', 'error'); return; }
            let done = 0, ok = 0, failed = [];
            // ملفات متعددة تُدمج معاً: كل شيت فوديكس يغطي جزءاً من الأصناف، والدمج يعطي فروقات للجميع
            files.forEach((file, fi) => {
                const reader = new FileReader();
                reader.onload = function (e) {
                    try {
                        const content = decodeSysBuffer(e.target.result);
                        if (content === '__XLSX__') { failed.push(file.name + ' (Excel — صدّره CSV)'); }
                        else { parseSystemText(content, fi > 0 || ok > 0); ok++; }
                    } catch (err) { failed.push(file.name + ' (' + err.message + ')'); }
                    if (++done === files.length) finishUpload(ok, failed, files.length);
                };
                reader.onerror = function () {
                    failed.push(file.name + ' (المتصفح منع القراءة)');
                    if (++done === files.length) finishUpload(ok, failed, files.length);
                };
                reader.readAsArrayBuffer(file);
            });
        }
        function finishUpload(ok, failed, total) {
            if (ok > 0) applySystemData();
            if (failed.length) showToast('⚠️ تعذّر: ' + failed.join('، ') + ' — جرّب زر \uD83D\uDCCB لصق', 'error');
            else if (total > 1) showToast(`✅ دُمج ${ok} ملفات — ${Object.keys(systemData).length} كود بالنظام`, 'success');
        }
        function togglePasteBox() {
            const b = document.getElementById('pasteSysBox');
            b.style.display = b.style.display === 'none' ? '' : 'none';
            if (b.style.display === '') document.getElementById('pasteSysArea').focus();
        }
        function pasteSystemData(merge) {
            try {
                const txt = document.getElementById('pasteSysArea').value;
                if (!txt.trim()) { showToast('الصق محتوى الملف أولاً', 'error'); return; }
                const before = Object.keys(systemData).length;
                parseSystemText(txt, !!merge);
                applySystemData();
                document.getElementById('pasteSysArea').value = '';
                if (merge) showToast(`➕ أُضيف ${Object.keys(systemData).length - before} كوداً — الإجمالي ${Object.keys(systemData).length}`, 'success');
                else document.getElementById('pasteSysBox').style.display = 'none';
            } catch (err) { showToast('خطأ في القراءة: ' + err.message, 'error'); }
        }
        function clearSystemData() {
            systemData = {};
            inventoryData.forEach((_, i) => {
                document.getElementById(`diffValue-${i}`).textContent = '-';
                const dc = document.getElementById(`diff-${i}`);
                dc.classList.remove('diff-positive', 'diff-negative'); dc.classList.add('diff-zero');
                document.querySelector(`tr[data-index="${i}"]`).classList.remove('has-negative-diff', 'has-positive-diff');
            });
            scheduleViewsRefresh();
            if (window.refreshShopTab) window.refreshShopTab();
            document.getElementById('systemTotal').style.display = 'none';
            document.getElementById('diffSummary').style.display = 'none';
            document.getElementById('systemFile').value = '';
            triggerAutoSave();
        }

        // ─── SAVE / LOAD (SKU-keyed — index-independent) ───
        let importInProgress = false; // أثناء استيراد نسخة احتياطية: يمنع أي حفظ من الكتابة فوق البيانات المستوردة
        let loadingData = false;      // أثناء قراءة المحفوظ: إعادة الحساب مش تعديل، فما بتنحفظ
        let saveDirty = false;        // في تعديل على هالشاشة لسا ما انكتب
        let saveQueued = false;
        let changedElsewhere = false; // تبويب تاني حفظ نسخة أحدث
        let elsewhereTimer = null;
        function flushSave() { if (saveDirty && !changedElsewhere) saveData(true); }
        function sameContent(a, b) {
            if (a === b) return true;
            if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
            const ka = Object.keys(a);
            return ka.length === Object.keys(b).length && ka.every(k => sameContent(a[k], b[k]));
        }
        function showSaveState(ok) {
            const pill = document.getElementById('savePill');
            if (pill) pill.classList.toggle('bad', !ok);
            const el = document.getElementById('lastSave');
            if (el) el.textContent = ok ? 'محفوظ ' + new Date().toLocaleTimeString('ar-EG-u-nu-latn') : 'ما انحفظ!';
        }
        function saveData(isAuto = false) {
            if (importInProgress || VIEW_ONLY) return; // عرض بس: المعروض نسخة السحابة، وما بتنكتب فوق جرد هالجهاز
            const data = {};
            inventoryData.forEach((item, i) => {
                const key = item.sku + '||' + item.name; // double-key: sku+name avoids duplicate-SKU collision
                data[key] = {
                    packageSize: document.getElementById(`package-${i}`).value,
                    multiplier: document.getElementById(`multiplier-${i}`).value,
                    secondOp: document.getElementById(`secondOp-${i}`).value,
                    secondVal: document.getElementById(`secondVal-${i}`).value,
                    input1: document.getElementById(`input1-${i}`).value,
                    input2: document.getElementById(`input2-${i}`).value,
                    input3: document.getElementById(`input3-${i}`).value,
                    input4: document.getElementById(`input4-${i}`).value,
                    input5: document.getElementById(`input5-${i}`).value,
                    input6: document.getElementById(`input6-${i}`).value,
                    input7: document.getElementById(`input7-${i}`).value,
                    input8: document.getElementById(`input8-${i}`).value,
                    input9: document.getElementById(`input9-${i}`).value,
                    input10: document.getElementById(`input10-${i}`).value,
                    input11: document.getElementById(`input11-${i}`).value,
                    cartonSize: document.getElementById(`cartonsize-${i}`).value,
                    minVal: minValues[i]
                };
                if (tareUse[i].length) data[key].tareUse = cleanTareUse(tareUse[i]);
                if (supUse[i]) data[key].sup = supUse[i];
                if (removed[i]) data[key].out = 1;
            });
            try {
                // الوقت بيتغيّر بس لما المحتوى يتغيّر فعلاً — عليه بتعتمد المزامنة لتعرف أي جهاز شغله أحدث
                let old = null;
                try { old = JSON.parse(localStorage.getItem(window.LS_KEY)); } catch (e) {}
                if (!old || !sameContent(old.data, data) || !sameContent(old.systemData || {}, systemData) || !sameContent(old.supMeta || { sid: '', at: null }, supMeta)) {
                    localStorage.setItem(window.LS_KEY, JSON.stringify({ data, systemData, supMeta, timestamp: new Date().toISOString() }));
                }
            } catch (e) {
                console.error('Save failed', e);
                showSaveState(false);
                showToast('⛔ ما انحفظ! ذاكرة المتصفح ممتلئة أو محجوبة — نزّل نسخة احتياطية قبل ما تسكّر', 'error');
                return;
            }
            saveDirty = false;
            showSaveState(true);
            if (!isAuto) showToast('تم حفظ البيانات بنجاح!', 'success');
        }
        function loadSavedData(copy) { // copy = نسخة للعرض بس (السوبر فايزر) بدل المحفوظ على الجهاز
            // Try new SKU-keyed format first, fall back to old index format
            const saved = copy || localStorage.getItem(window.LS_KEY)
                || null;
            if (!saved) return;
            loadingData = true;
            try {
                const parsed = JSON.parse(saved);
                // Detect format: v8 = object with string keys, v7 = array
                const isV8 = parsed.data && !Array.isArray(parsed.data);
                supMeta = parsed.supMeta || { sid: '', at: null };
                inventoryData.forEach((item, i) => {
                    let entry;
                    if (isV8) {
                        entry = lookupByItem(parsed.data, item);
                    } else {
                        // legacy: map by position
                        entry = Array.isArray(parsed.data) ? parsed.data[i] : null;
                    }
                    supUse[i] = entry ? cleanSup(entry.sup) : null;
                    removed[i] = !!(entry && entry.out);
                    if (!entry) return;
                    tareUse[i] = TARE_UNIT[item.unit] ? cleanTareUse(entry.tareUse) : [];
                    const pkg = document.getElementById(`package-${i}`);
                    const mul = document.getElementById(`multiplier-${i}`);
                    const sop = document.getElementById(`secondOp-${i}`);
                    const sva = document.getElementById(`secondVal-${i}`);
                    if (!item.isFixed) {
                        // حجم طرد قديم انشال من data.js (oldPackageSizes): بيتبدّل بالجديد بس لما خانات الطرود فاضية،
                        // عشان ما يتغيّر معنى أي رقم مدخل على أساس الحجم القديم
                        const pkgEmpty = !PKG_KS.map(k => 'input' + k).some(n => String(entry[n] || '').trim());
                        const oldPkg = item.oldPackageSizes && item.oldPackageSizes.includes(parseFloat(entry.packageSize)) && pkgEmpty;
                        if (pkg) pkg.value = oldPkg ? item.packageSize : (entry.packageSize || item.packageSize);
                        if (mul) mul.value = oldPkg ? item.packageSize : (entry.multiplier || item.packageSize);
                        const unitEmpty = !UNIT_KS.map(k => 'input' + k).some(n => String(entry[n] || '').trim());
                        const oldSec = item.oldSecondVals && item.oldSecondVals.includes(parseFloat(entry.secondVal)) && unitEmpty;
                        if (sop) sop.value = oldSec ? item.secondOp : (entry.secondOp || '*');
                        if (sva) sva.value = oldSec ? item.secondVal : (entry.secondVal || 1);
                    }
                    if (entry.input7 === undefined && entry.input8 === undefined) {
                        // حفظ من النسخة القديمة (3+3): نرحّل المجموعة الثانية لمواقعها الجديدة
                        entry.input8 = entry.input6 || '';
                        entry.input6 = entry.input5 || '';
                        entry.input5 = entry.input4 || '';
                        entry.input4 = '';
                        entry.input7 = '';
                    }
                    INPUT_NAMES.forEach(n => {
                        const el = document.getElementById(`${n}-${i}`);
                        if (el) el.value = entry[n] || '';
                    });
                    const csEl = document.getElementById(`cartonsize-${i}`);
                    // حجم كرتونة قديم تصلّح بـ data.js (oldCartonSizes): بيتبدّل بس إذا خانة الكرتونة فاضية
                    const oldCarton = item.oldCartonSizes && item.oldCartonSizes.includes(parseFloat(entry.cartonSize)) && !String(entry.input11 || '').trim();
                    if (csEl) csEl.value = savedCartonSize(item) || ((entry.cartonSize !== undefined && entry.cartonSize !== '' && !oldCarton) ? entry.cartonSize : cartonDefaultSize(item));
                    if (entry.minVal !== undefined) {
                        minValues[i] = parseFloat(entry.minVal) || 0;
                        const mel = document.getElementById(`min-${i}`);
                        if (mel) mel.value = minValues[i] || '';
                    }
                    calculateRow(i);
                });
                if (parsed.systemData && Object.keys(parsed.systemData).length > 0) {
                    systemData = parsed.systemData;
                    inventoryData.forEach((_, i) => updateDiff(i));
                    if (window.refreshShopTab) window.refreshShopTab();
                }
                if (!copy) showToast('تم تحميل البيانات المحفوظة', 'success');
            } catch (e) {
                console.error(e);
                // ما قدرنا نقرأ المحفوظ: نخلي منه نسخة قبل ما أي حفظ جديد يكتب فوقه
                if (copy) { showToast('ما قدرت أقرأ نسخة السحابة', 'error'); return; }
                try { localStorage.setItem(window.LS_KEY + '_unreadable', saved); } catch (err) {}
                showToast('⚠️ ما قدرت أقرأ الجرد المحفوظ — خليت نسخة منه على الجهاز', 'error');
            } finally { loadingData = false; }
        }

