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
    const allowIds = new Set(['searchInput', 'historySearchInput', 'cardSearchInput', 'toolsSearchInput', 'historyFromSelect', 'historyToSelect', 'visSearchInput', 'passwordInput', 'waNumberInput', 'omBuy_0', 'omBuy_1', 'omBuy_2', 'omBuy_3', 'odd_absG', 'odd_absPC', 'odd_absB', 'odd_zero']);
    function lockNode(node) {
        if (!(node instanceof Element)) return;
        if (node.matches && node.matches('input, select, textarea') && !allowIds.has(node.id)) {
            node.disabled = true;
            if ('readOnly' in node) node.readOnly = true;
        }
        if (node.querySelectorAll) {
            node.querySelectorAll('input, select, textarea').forEach(function (el) {
                if (allowIds.has(el.id)) return;
                el.disabled = true;
                if ('readOnly' in el) el.readOnly = true;
            });
        }
    }
    function start() {
        document.body.classList.add('view-only');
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
    pendingPasswordAction = 'unlockEdit';
    document.getElementById('passwordModal').classList.add('show');
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordInput').focus();
}
function unlockEditAndReload() {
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
        let autoSaveTimer = null;
        let isSorted = false;
        let originalRows = [];
        // minimum values per index
        const minValues = new Array(inventoryData.length).fill(0);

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
<td data-col="result"><div class="result-cell" data-index="${index}" tabindex="0" title="انقر للنسخ — ↑↓ للتنقل"><span id="result-${index}">0</span><span class="batch-tag" id="btag-${index}" style="display:none">باتش</span><span class="tare-tag" id="ttag-${index}" dir="ltr" hidden></span><span class="prev-diff" id="prevDiff-${index}"></span></div></td>
<td class="batch-cell" data-col="batch"><input type="text" inputmode="decimal" autocomplete="off" readonly id="batchf-${index}" value="${lookupByItem(batchFactors, item) !== undefined ? lookupByItem(batchFactors, item) : ''}" oninput="onFactorInput(this, ${index})" ondblclick="unlockFactor(this)" onblur="lockFactor(this)" onkeydown="if(event.key==='Enter') this.blur()" placeholder="—" title="كم باتش يساوي 1000 ${item.unit} — دبل كليك للتعديل"><div class="batch-result" id="batchres-${index}">—</div></td>
<td data-col="diff"><div class="diff-cell diff-zero" id="diff-${index}"><span id="diffValue-${index}">-</span></div></td>
<td class="min-cell" data-col="min"><input type="number" inputmode="decimal" id="min-${index}" value="0" min="0" oninput="onMinChange(${index})" placeholder="0" title="الحد الأدنى"></td>
<td data-col="name"><div class="item-name">${item.name}${noteBtn}<button type="button" class="note-btn cmt-btn" id="cbtn-${index}" onclick="showNote(${index}, true)" title="في تعليق — اكبس تشوفه" hidden>💬</button><button type="button" class="row-merge-btn" onclick="event.stopPropagation(); confirmMerge(${index})" title="تجميع: الطرود بأول خانة طرد والحبات بأول خانة حبة">🧮</button></div></td>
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
<td class="section-divider"><span style="font-weight:700;color:#90a4ae">${item.unit}</span></td>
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
            }
            updateDiffSummary();
        }
        function updateDiffSummary() {
            let totalDiff = 0, withDiff = 0, matched = 0;
            inventoryData.forEach((item, i) => {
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
        }

        function updateGrandTotal() {
            let grand = 0;
            inventoryData.forEach((_, i) => grand += parseFloat(document.getElementById(`result-${i}`).textContent.replace(/,/g, '')) || 0);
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
                    if (e.key === 'ArrowDown') { targetId = `${colName}-${row + 1}`; e.preventDefault(); }
                    else if (e.key === 'ArrowUp') { targetId = `${colName}-${row - 1}`; e.preventDefault(); }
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
                if (importInProgress) return;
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
        function showToast(msg, type = 'success') {
            const t = document.getElementById('toast');
            t.textContent = msg; t.className = `toast ${type} show`;
            setTimeout(() => t.classList.remove('show'), 3000);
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
        function confirmClearAll() { pendingPasswordAction = 'clear'; setPwText('🗑️ Delete', 'بيمسح أرقام الجرد وبيانات النظام مع بعض، وما بينحفظوا بالأرشيف. اكتب كلمة السر'); document.getElementById('passwordModal').classList.add('show'); document.getElementById('passwordInput').value = ''; document.getElementById('passwordInput').focus(); }
        function confirmNewInventory() { pendingPasswordAction = 'newInventory'; setPwText('🆕 بدء جرد جديد', 'الجرد الحالي بينحفظ بالأرشيف وبعدها الجدول بيفضى. اكتب كلمة السر'); document.getElementById('passwordModal').classList.add('show'); document.getElementById('passwordInput').value = ''; document.getElementById('passwordInput').focus(); }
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
            if (document.getElementById('passwordInput').value === CLEAR_PASSWORD) {
                closePasswordModal();
                if (pendingPasswordAction === 'newInventory') startNewInventory();
                else if (pendingPasswordAction === 'deleteHistory') deleteHistoryEntry(pendingDeleteHistoryAt);
                else if (pendingPasswordAction === 'forcePull') forcePullFromCloud();
                else if (pendingPasswordAction === 'sync') syncWithCloud(false);
                else if (pendingPasswordAction === 'unlockEdit') unlockEditAndReload();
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
            if (importInProgress) return;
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
            });
            try {
                // الوقت بيتغيّر بس لما المحتوى يتغيّر فعلاً — عليه بتعتمد المزامنة لتعرف أي جهاز شغله أحدث
                let old = null;
                try { old = JSON.parse(localStorage.getItem(window.LS_KEY)); } catch (e) {}
                if (!old || !sameContent(old.data, data) || !sameContent(old.systemData || {}, systemData)) {
                    localStorage.setItem(window.LS_KEY, JSON.stringify({ data, systemData, timestamp: new Date().toISOString() }));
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
        function loadSavedData() {
            // Try new SKU-keyed format first, fall back to old index format
            const saved = localStorage.getItem(window.LS_KEY)
                || null;
            if (!saved) return;
            loadingData = true;
            try {
                const parsed = JSON.parse(saved);
                // Detect format: v8 = object with string keys, v7 = array
                const isV8 = parsed.data && !Array.isArray(parsed.data);
                inventoryData.forEach((item, i) => {
                    let entry;
                    if (isV8) {
                        entry = lookupByItem(parsed.data, item);
                    } else {
                        // legacy: map by position
                        entry = Array.isArray(parsed.data) ? parsed.data[i] : null;
                    }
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
                showToast('تم تحميل البيانات المحفوظة', 'success');
            } catch (e) {
                console.error(e);
                // ما قدرنا نقرأ المحفوظ: نخلي منه نسخة قبل ما أي حفظ جديد يكتب فوقه
                try { localStorage.setItem(window.LS_KEY + '_unreadable', saved); } catch (err) {}
                showToast('⚠️ ما قدرت أقرأ الجرد المحفوظ — خليت نسخة منه على الجهاز', 'error');
            } finally { loadingData = false; }
        }

        // ═══════════ مزامنة تجريبية مع Supabase (بكبسة زر — العمل offline يبقى كما هو) ═══════════
        // عميل Supabase (supabaseClient) وثابت SUPABASE_TABLE معرّفين بملف shared/supabase-client.js المشترك بين كل الصفحات

        // يدمج أرشيف الجرودات المحلي مع أرشيف السحابة — بدون كتابة فوق أي طرف، فقط اتحاد الاثنين
        // ويحتفظ بكل الجرودات ضمن مدة الاحتفاظ (90 يوم) فقط
        function mergeHistories(localHist, cloudHist) {
            const seen = new Set();
            const merged = [...(localHist || []), ...(cloudHist || [])].filter(h => {
                if (!h || !h.archivedAt || seen.has(h.archivedAt)) return false;
                seen.add(h.archivedAt);
                return true;
            });
            return pruneHistory(merged);
        }

        // auto=true: يشتغل لحاله عند فتح/تحديث الصفحة — بدون أي نافذة تأكيد تقاطع المستخدم.
        // قاعدة أمان صارمة: الوضع التلقائي ممنوع يمسح/يستبدل أي بيانات محلية إطلاقاً — بس يرفع (Push) أو
        // ينبّه بصمت. الاستبدال الفعلي لبيانات الجهاز بنسخة السحابة ما بيصير إلا لما المستخدم بنفسه يضغط
        // زر Sync يدوياً، وبعد ما يوافق صراحة على نافذة التأكيد.
        function markSyncState(ok) {
            const btn = document.getElementById('syncBtn');
            if (!btn) return;
            btn.classList.toggle('sync-down', !ok);
            btn.title = ok ? 'آخر مزامنة نجحت' : 'آخر محاولة مزامنة فشلت — اضغط لتعرف السبب';
        }
        function syncErrorText(e) {
            const msg = String((e && e.message) || e || '');
            const safe = '\n\nشغلك محفوظ على هالجهاز وما راح منه شي.';
            if (!navigator.onLine) return 'ما في إنترنت على الجهاز — شغّله وجرّب Sync مرة ثانية.' + safe;
            if (/fetch|network|load failed/i.test(msg))
                return 'سيرفر المزامنة (Supabase) مش راد.\nإذا الإنترنت عندك شغّال، فغالباً المشروع موقوف أو محذوف: ادخل supabase.com/dashboard وشغّله (Restore).' + safe;
            return 'سيرفر المزامنة رفض الطلب:\n' + msg + safe;
        }
        // quiet = مزامنة بعد تعديل تعليق أو وزن علبة: بدون رسالة «في نسخة أحدث»
        async function syncWithCloud(auto, quiet) {
            if (VIEW_ONLY) { if (!auto) showToast('الصفحة بوضع عرض فقط — المزامنة مقفولة', 'warning'); return; } // وضع عرض فقط — ممنوع أي رفع أو سحب مزامنة إطلاقاً
            const btn = document.getElementById('syncBtn');
            if (!supabaseClient) { if (!auto) showToast('تعذر تحميل مكتبة المزامنة', 'error'); return; }
            if (btn && !auto) { btn.disabled = true; btn.textContent = '🔄 جاري...'; }
            try {
                // نحدّث آخر حفظ بس لو أصلاً في بيانات محفوظة على هالجهاز من قبل — جهاز جديد بدون أي حفظ سابق
                // ما لازم يتختم بوقت "الآن"، وإلا رح يبين وكأنه أحدث من السحابة ويمسح البيانات الحقيقية فوقها!
                const hadLocalSave = !!localStorage.getItem(window.LS_KEY);
                if (hadLocalSave) flushSave();

                const localRaw = localStorage.getItem(window.LS_KEY);
                const localPayload = localRaw ? JSON.parse(localRaw) : { data: {}, systemData: {}, timestamp: null };
                const localTime = localPayload.timestamp ? new Date(localPayload.timestamp).getTime() : 0;

                const { data: cloudRow, error: selErr } = await supabaseClient
                    .from(SUPABASE_TABLE)
                    .select('payload, history, updated_at')
                    .eq('branch_id', window.BRANCH_ID || 'gardens')
                    .maybeSingle();
                if (selErr) throw selErr;

                // 1) الجرودات السابقة (الأرشيف) — دايماً دمج بالاتجاهين، ما في كتابة فوق
                const mergedHistory = mergeHistories(loadInventoryHistory(), cloudRow ? cloudRow.history : []);
                saveInventoryHistory(mergedHistory);
                // التعليقات وأوزان العلب: دمج بالأحدث لكل صنف، مهما كان الجرد الفايز
                if (cloudRow) mergeCloudExtras(cloudRow.payload);

                // 2) الجرد الحالي المفتوح — الأحدث بالتاريخ يفوز، بس الاستبدال الفعلي محلياً
                //    ما بيصير أبداً إلا بموافقة صريحة من المستخدم (نافذة تأكيد بالوضع اليدوي فقط)
                // وقت آخر تعديل فعلي محفوظ جوا النسخة نفسها (updated_at هو وقت الرفع، ودايماً بعده بشوي)
                const cloudStamp = cloudRow && ((cloudRow.payload && cloudRow.payload.timestamp) || cloudRow.updated_at);
                const cloudTime = cloudStamp ? new Date(cloudStamp).getTime() : 0;
                const cloudIsNewer = !!(cloudRow && cloudTime > localTime);
                let finalPayload = localPayload;
                let pulled = false;
                let skipPush = false; // true = ما منلمس بيانات الجرد الحالي عالسحابة إطلاقاً (بس الأرشيف بينضم)

                if (cloudIsNewer) {
                    if (auto && !hadLocalSave) {
                        // جهاز/متصفح جديد بدون أي بيانات محلية إطلاقاً (مثلاً incognito) — ما في شي
                        // نخسره، فآمن نسحب نسخة السحابة تلقائياً وبصمت
                        localStorage.setItem(window.LS_KEY, JSON.stringify(withoutExtras(cloudRow.payload)));
                        loadSavedData();
                        refreshOpenCard();
                        finalPayload = cloudRow.payload;
                        pulled = true;
                    } else if (auto) {
                        // وضع تلقائي وفي بيانات محلية حقيقية أصلاً على هالجهاز: ممنوع نلمسها — بس ننبّه بهدوء
                        skipPush = true;
                        if (!quiet) showToast('⚠️ في نسخة أحدث بالسحابة لهالفرع — اضغط Sync يدوياً من الأدوات لو بدك تحمّلها', 'warning');
                    } else {
                        const cloudWhen = new Date(cloudStamp).toLocaleString('ar-EG-u-nu-latn');
                        const pullDown = confirm(`في نسخة أحدث محفوظة بالسحابة (${cloudWhen}).\nموافق = نحمّلها بدل الجرد الحالي على هالجهاز.\nإلغاء = نرفع نسخة هالجهاز فوقها بالسحابة.`);
                        if (pullDown) {
                            localStorage.setItem(window.LS_KEY, JSON.stringify(withoutExtras(cloudRow.payload)));
                            loadSavedData();
                            refreshOpenCard();
                            finalPayload = cloudRow.payload;
                            pulled = true;
                        } else {
                            // اختار نسخة هالجهاز: نختمها بوقت الآن عشان تضل هي الأحدث عند باقي الأجهزة
                            finalPayload = Object.assign({}, localPayload, { timestamp: new Date().toISOString() });
                            localStorage.setItem(window.LS_KEY, JSON.stringify(finalPayload));
                        }
                    }
                }

                // الأرشيف (history) دايماً بينضم/بيترفع — هاد اتحاد آمن ما بيمسح شي من أي طرف.
                // بيانات الجرد الحالي (payload) بس بتترفع لو ما كان في تجاوز اتسكيب (skipPush).
                extrasPending = false;
                const { error: upErr } = await supabaseClient
                    .from(SUPABASE_TABLE)
                    .upsert({
                        branch_id: window.BRANCH_ID || 'gardens',
                        payload: withExtras(skipPush ? (cloudRow ? cloudRow.payload : finalPayload) : finalPayload),
                        history: mergedHistory,
                        updated_at: skipPush ? (cloudRow ? cloudRow.updated_at : new Date().toISOString()) : (pulled ? cloudRow.updated_at : new Date().toISOString())
                    });
                if (upErr) throw upErr;
                markSyncState(true);

                loadPreviousSnapshot();
                inventoryData.forEach((_, i) => calculateRow(i));
                renderHistoryTab();
                if (!auto) showToast('تمت المزامنة (الجرد الحالي + الأرشيف) ✓', 'success');
                else if (pulled) showToast('في تحديث أحدث — تم تحميله من السحابة ✓', 'success');
            } catch (e) {
                console.error('Sync failed', e);
                if (Object.keys(itemExtras).length) extrasPending = true; // بتنرفع أول ما يرجع النت
                markSyncState(false);
                if (!auto) alert(syncErrorText(e));
            } finally {
                if (btn && !auto) { btn.disabled = false; btn.textContent = '🔄 Sync'; }
            }
        }

        // يجيب آخر نسخة موجودة بالسحابة (آخر مزامنة) ويستبدل فيها الجرد الحالي على هالجهاز بالكامل —
        // بغض النظر عن التاريخ (Override صريح)، بعد تأكيد المستخدم لأنه إجراء غير قابل للتراجع
        async function forcePullFromCloud() {
            if (VIEW_ONLY) { showToast('الصفحة بوضع عرض فقط — افتح التعديل أول عشان تسترجع من السحابة', 'warning'); return; }
            if (!supabaseClient) { showToast('تعذر تحميل مكتبة المزامنة', 'error'); return; }
            showToast('⏳ جاري جلب آخر نسخة من السحابة...', 'success');
            // التأكيد صار عبر كلمة السر (confirmForcePull) بدل نافذة confirm عادية
            try {
                const { data: cloudRow, error } = await supabaseClient
                    .from(SUPABASE_TABLE)
                    .select('payload, history, updated_at')
                    .eq('branch_id', window.BRANCH_ID || 'gardens')
                    .maybeSingle();
                if (error) throw error;
                if (!cloudRow) { showToast('ما في نسخة محفوظة بالسحابة لهالفرع', 'warning'); return; }
                const cp = typeof cloudRow.payload === 'string' ? JSON.parse(cloudRow.payload) : cloudRow.payload;
                if (!cp || !cp.data) { showToast('النسخة بالسحابة فاضية أو تالفة — ما تغيّر شي', 'error'); return; }

                // نفضّي الجدول أول: الأصناف اللي مش موجودة بنسخة السحابة كانت تضل بقيمها القديمة، فيبين إنه الاسترجاع ما اشتغل
                inventoryData.forEach((_, i) => {
                    INPUT_NAMES.forEach(n => {
                        const el = document.getElementById(`${n}-${i}`);
                        if (el) { el.value = ''; el.title = ''; el.readOnly = false; el.classList.remove('cell-locked'); }
                    });
                    tareUse[i] = [];
                });
                mergeCloudExtras(cp);
                systemData = cp.systemData || {};
                localStorage.setItem(window.LS_KEY, JSON.stringify(withoutExtras(cp)));
                loadSavedData();
                inventoryData.forEach((_, i) => {
                    INPUT_NAMES.forEach(n => {
                        const el = document.getElementById(`${n}-${i}`);
                        if (el && el.value) el.title = el.value;
                        if (el && cellHasValue(el)) lockExprCell(el);
                    });
                });
                if (cloudRow.history) saveInventoryHistory(cloudRow.history);
                loadPreviousSnapshot();
                inventoryData.forEach((_, i) => calculateRow(i));
                refreshOpenCard();
                renderHistoryTab();
                const when = cloudRow.updated_at ? new Date(cloudRow.updated_at).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '';
                showToast('تم استرجاع آخر نسخة من السحابة ✓' + (when ? ' — محفوظة ' + when : ''), 'success');
            } catch (e) {
                console.error('Force pull failed', e);
                alert(syncErrorText(e));
            }
        }

        // ─── COPY / PASTE localStorage ───
        function copyLocalStorage() {
            let raw = localStorage.getItem(window.LS_KEY)
                || null;
            if (!raw) { showToast('لا توجد بيانات محفوظة للنسخ', 'warning'); return; }
            try { raw = JSON.stringify(withExtras(JSON.parse(raw))); } catch (e) {} // ومعهم التعليقات وأوزان العلب
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(raw)
                    .then(() => showToast('✅ تم نسخ البيانات — الصقها في المتصفح الآخر', 'success'))
                    .catch(() => fallbackCopy(raw));
            } else { fallbackCopy(raw); }
        }
        function pasteLocalStorage() {
            const input = document.getElementById('lsPasteInput');
            const text = (input ? input.value : '').trim();
            if (!text) { showToast('الحقل فارغ — الصق البيانات أولاً', 'error'); return; }
            try {
                const parsed = JSON.parse(text);
                if (!parsed.data) throw new Error('صيغة غير صحيحة');
                mergeCloudExtras(parsed);
                localStorage.setItem(window.LS_KEY, JSON.stringify(withoutExtras(parsed)));
                closeLsModal();
                loadSavedData();
                refreshOpenCard();
                showToast('✅ تم استيراد البيانات بنجاح', 'success');
            } catch (e) { showToast('خطأ في البيانات: ' + e.message, 'error'); }
        }

        // ═══════════ تصدير/استيراد كامل التخزين المحلي كملف (للنقل بين المتصفحات) ═══════════
        function exportLsFile() {
            const dump = {};
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                dump[k] = localStorage.getItem(k);
            }
            const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
            const blob = new Blob(['\uFEFF' + JSON.stringify({ __app: 'inventory_backup', __branch: 'gardens', __when: new Date().toISOString(), keys: dump }, null, 2)], { type: 'text/plain;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'backup_gardens_' + stamp + '.txt';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            showToast('تم تنزيل ملف النسخة الاحتياطية — انقله لأي متصفح واستورده هناك', 'success');
        }
        function importLsFile() { document.getElementById('lsFileInput').click(); }
        function handleLsFile(inp) {
            const file = inp.files[0];
            inp.value = '';
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const txt = decodeSysBuffer(e.target.result);
                    if (txt === '__XLSX__') throw new Error('هذا ملف Excel وليس ملف نسخة احتياطية');
                    const parsed = JSON.parse(String(txt).replace(/^\uFEFF/, ''));
                    const keys = parsed && parsed.keys && typeof parsed.keys === 'object' ? parsed.keys
                        : (parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null);
                    if (!keys) throw new Error('صيغة الملف غير معروفة');
                    const n = Object.keys(keys).length;
                    if (!n) throw new Error('الملف فارغ');
                    if (parsed.__branch && parsed.__branch !== 'gardens' && !confirm('تنبيه: هذا الملف من فرع "' + parsed.__branch + '" وهذه صفحة فرع آخر — تستورده رغم ذلك؟')) return;
                    if (!confirm('سيتم استبدال البيانات المحفوظة هنا بمحتوى الملف (' + n + ' مفتاح). متابعة؟')) return;
                    importInProgress = true; // من هذه اللحظة: لا حفظ تلقائي، لا حفظ عند الإغلاق — الملف هو المرجع
                    Object.entries(keys).forEach(([k, v]) => { try { localStorage.setItem(k, String(v)); } catch (err) {} });
                    showToast('تم الاستيراد — سيُعاد تحميل الصفحة الآن', 'success');
                    setTimeout(() => location.reload(), 700);
                } catch (err) { showToast('فشل الاستيراد: ' + err.message, 'error'); }
            };
            reader.onerror = () => showToast('تعذر قراءة الملف', 'error');
            reader.readAsArrayBuffer(file);
        }
        function openLsModal() { document.getElementById('lsModal').classList.add('show'); document.getElementById('lsPasteInput').value = ''; }
        function closeLsModal() { document.getElementById('lsModal').classList.remove('show'); }
        function resetInventoryState() {
            inventoryData.forEach((_, i) => {
                tareUse[i] = []; // الطرح لهالجرد بس — الأوزان والتعليقات نفسها بتضل محفوظة
                document.getElementById(`package-${i}`).value = inventoryData[i].packageSize;
                document.getElementById(`multiplier-${i}`).value = inventoryData[i].packageSize;
                document.getElementById(`secondOp-${i}`).value = inventoryData[i].secondOp;
                document.getElementById(`secondVal-${i}`).value = inventoryData[i].secondVal;
                INPUT_NAMES.forEach(n => { const el = document.getElementById(`${n}-${i}`); el.value = ''; el.readOnly = false; el.classList.remove('cell-locked'); });
                minValues[i] = 0;
                document.getElementById(`min-${i}`).value = '';
                const csr = document.getElementById(`cartonsize-${i}`); if (csr) csr.value = cartonDefaultSize(inventoryData[i]);
                calculateRow(i);
            });
            batchFactors = Object.assign({}, batchDefaults);
            saveBatchFactors();
            inventoryData.forEach((item, i) => {
                const bf = document.getElementById(`batchf-${i}`);
                if (bf) bf.value = batchFactors[factorKey(i)] !== undefined ? batchFactors[factorKey(i)] : '';
                updateBatchDisplay(i);
                unlockEmptyCells(i);
            });
            localStorage.removeItem(window.LS_KEY);
            refreshOpenCard();
        }
        function clearAllData() {
            if (VIEW_ONLY) return;
            resetInventoryState();
            clearSystemData();
            showToast('تم مسح جميع البيانات', 'success');
        }

        // ═══════════ أرشيف الجرودات السابقة (الاحتفاظ بالوقت لا بالعدد — آخر 90 يوم ≈ 3 شهور، لكل فرع) ═══════════
        const HISTORY_LS_KEY = 'invHistory_' + (window.BRANCH_ID || 'gardens') + '_v1';
        const HISTORY_RETENTION_DAYS = 90;
        // آخر جرد مؤرشف — يُستخدم فقط لعرض "الفرق عن الجرد السابق" كمعلومة، بدون أي تأثير على حساب الناتج الحالي
        let previousSnapshot = null;
        function loadPreviousSnapshot() {
            const h = loadInventoryHistory();
            previousSnapshot = h.length ? h[0] : null;
        }

        // يشيل أي جرد أقدم من مدة الاحتفاظ، ويرتب الباقي الأحدث أولاً
        function pruneHistory(list) {
            const cutoff = Date.now() - HISTORY_RETENTION_DAYS * 24 * 60 * 60 * 1000;
            return (list || [])
                .filter(h => h && h.archivedAt && new Date(h.archivedAt).getTime() >= cutoff)
                .sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt));
        }

        function loadInventoryHistory() {
            try { return pruneHistory(JSON.parse(localStorage.getItem(HISTORY_LS_KEY)) || []); }
            catch (e) { return []; }
        }
        function saveInventoryHistory(list) {
            try { localStorage.setItem(HISTORY_LS_KEY, JSON.stringify(pruneHistory(list))); return true; } catch (e) { console.error(e); return false; }
        }

        // يبني نفس شكل بيانات saveData() من الشاشة الحالية، بدون الكتابة على window.LS_KEY
        function buildCurrentSnapshotData() {
            const data = {};
            let hasAnyValue = false;
            inventoryData.forEach((item, i) => {
                const key = item.sku + '||' + item.name;
                const entry = {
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
                if (tareUse[i].length) entry.tareUse = cleanTareUse(tareUse[i]);
                if (INPUT_NAMES.some(n => entry[n] !== '')) hasAnyValue = true;
                data[key] = entry;
            });
            return { data, hasAnyValue };
        }

        // يحفظ نسخة عن الجرد الحالي بالأرشيف (كل الجرودات ضمن آخر 90 يوم، الأحدث أولاً) قبل ما تُمسح الشاشة
        function archiveCurrentInventory() {
            const { data, hasAnyValue } = buildCurrentSnapshotData();
            if (!hasAnyValue) return false; // ما في داعي نؤرشف جرد فاضي
            const history = loadInventoryHistory();
            history.unshift({
                archivedAt: new Date().toISOString(),
                data,
                batchFactors: Object.assign({}, batchFactors)
            });
            if (!saveInventoryHistory(history)) throw new Error('archive failed');
            return true;
        }

        // يحذف جرد محفوظ واحد من الأرشيف (بعد تأكيد كلمة المرور) — محلياً، وبيحاول ينشرها عالسحابة
        // مباشرة (مو عبر الدمج/الاتحاد المعتاد) عشان الحذف يوصل فعلياً وما يرجع يتدمج من جهاز تاني
        async function deleteHistoryEntry(archivedAt) {
            if (VIEW_ONLY || !archivedAt) return;
            const history = loadInventoryHistory().filter(h => h.archivedAt !== archivedAt);
            saveInventoryHistory(history);
            loadPreviousSnapshot();
            inventoryData.forEach((_, i) => calculateRow(i));
            renderHistoryTab();
            showToast('تم حذف الجرد المحفوظ', 'success');

            if (supabaseClient) {
                try {
                    await supabaseClient
                        .from(SUPABASE_TABLE)
                        .update({ history })
                        .eq('branch_id', window.BRANCH_ID || 'gardens');
                } catch (e) { console.error('Cloud history delete sync failed', e); }
            }
        }

        // يحسب الناتج النهائي لصنف من نسخة أرشيف (بدون لمس الجدول الحالي) — نفس معادلة calculateRow تماماً
        function computeSnapshotTotal(item, entry, snapBatchFactors) {
            if (!entry) return null;
            const packageSize = parseFloat(entry.packageSize) || 1;
            const input1 = evaluateExpression(entry.input1);
            const input2 = evaluateExpression(entry.input2);
            const input3 = evaluateExpression(entry.input3);
            const input4 = evaluateExpression(entry.input4);
            const input5 = evaluateExpression(entry.input5);
            const input6 = evaluateExpression(entry.input6);
            const input7 = evaluateExpression(entry.input7);
            const input8 = evaluateExpression(entry.input8);
            const input9 = evaluateExpression(entry.input9);
            const input10 = evaluateExpression(entry.input10);
            const cartonSz = parseFloat(entry.cartonSize);
            const cartonCnt = evaluateExpression(entry.input11) * ((isFinite(cartonSz) && cartonSz > 0) ? cartonSz : cartonDefaultSize(item));
            const secondOp = entry.secondOp || '*';
            const secondVal = parseFloat(entry.secondVal) || 1;
            const bfRaw = snapBatchFactors ? parseFloat(lookupByItem(snapBatchFactors, item)) : NaN;
            const bf = (isFinite(bfRaw) && bfRaw > 0) ? bfRaw : 0;
            const firstSection = (input1 + input2 + input3 + input4 + input9) * packageSize + cartonCnt;
            let secondSection = input5 + input6 + input7 + input8 + input10;
            const unitMult = tareUnitMult(secondSection, secondOp, secondVal, bf);
            if (!bf) secondSection = secondOp === '*' ? secondSection * secondVal : (secondVal !== 0 ? secondSection / secondVal : 0);
            let total = firstSection + secondSection;
            if (item.unit === 'G' || item.unit === 'ML') total = total * 1000;
            total = applyTare(item, cleanTareUse(entry.tareUse), total, unitMult).net;
            if (bf) total = total / 1000 * bf;
            return total;
        }

        // يعرض فقط "الفرق عن آخر جرد مؤرشف" كمعلومة بصفوف الجدول — لا يدخل بأي حساب للناتج الحالي
        function updatePrevDiffDisplay(index, currentTotal) {
            const el = document.getElementById(`prevDiff-${index}`);
            if (!el) return;
            if (!previousSnapshot) { el.textContent = ''; el.className = 'prev-diff'; return; }
            const item = inventoryData[index];
            const prevTotal = computeSnapshotTotal(item, lookupByItem(previousSnapshot.data, item), previousSnapshot.batchFactors);
            if (prevTotal === null) { el.textContent = ''; el.className = 'prev-diff'; return; }
            const diff = currentTotal - prevTotal;
            const fmt = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
            const sign = diff > 0 ? '+' : '';
            el.textContent = `${sign}${fmt(diff)}`;
            el.title = `الفرق عن آخر جرد محفوظ (${formatHistoryDate(previousSnapshot.archivedAt)}) — كان وقتها ${fmt(prevTotal)}`;
            el.className = 'prev-diff ' + (diff > 0 ? 'prev-diff-pos' : diff < 0 ? 'prev-diff-neg' : 'prev-diff-zero');
        }

        function getPrevSnapshotTotalForCard(index) {
            if (!previousSnapshot) return null;
            const item = inventoryData[index];
            return computeSnapshotTotal(item, lookupByItem(previousSnapshot.data, item), previousSnapshot.batchFactors);
        }

        function startNewInventory() {
            if (VIEW_ONLY) return;
            let archived;
            try { archived = archiveCurrentInventory(); }
            catch (e) { showToast('⛔ ما قدرت أحفظ الجرد الحالي بالأرشيف (الذاكرة ممتلئة) — ما مسحت شي', 'error'); return; }
            resetInventoryState();
            loadPreviousSnapshot();
            inventoryData.forEach((_, i) => calculateRow(i));
            renderHistoryTab();
            showToast(archived ? 'تم حفظ الجرد السابق بالأرشيف، وبدأ جرد جديد ✓' : 'بدأ جرد جديد', 'success');
        }

        function formatHistoryDate(iso) {
            try { return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
            catch (e) { return iso; }
        }

        // يبقى محتفظ فيه آخر عرض للجدول (بعد الفلترة) — يستخدمه زر التصدير عشان يطلع نفس الأرقام المعروضة بالظبط
        let lastHistoryRender = null;

        // يملأ قائمتي "من" و"إلى" بتواريخ الجرودات المحفوظة فعلياً — ويحافظ على اختيار المستخدم بس لو
        // نفس مجموعة الجرودات المتاحة ما تغيّرت؛ لو انضاف/انحذف جرد (يعني المجموعة تغيّرت)، يرجع
        // للافتراضي (من الأقدم إلى الأحدث) — وإلا القائمة ممكن تعلق على جرد قديم صار "من" و"إلى" مع بعض
        let lastHistoryValidAts = null;
        function populateHistoryPeriodSelects(historyChronological) {
            const fromEl = document.getElementById('historyFromSelect');
            const toEl = document.getElementById('historyToSelect');
            if (!fromEl || !toEl) return { fromAt: null, toAt: null };

            const validAts = historyChronological.map(s => s.archivedAt);
            const setChanged = JSON.stringify(validAts) !== JSON.stringify(lastHistoryValidAts);
            const prevFrom = setChanged ? null : fromEl.value;
            const prevTo = setChanged ? null : toEl.value;

            const opts = historyChronological.map(s => `<option value="${s.archivedAt}">${formatHistoryDate(s.archivedAt)}</option>`).join('');
            fromEl.innerHTML = opts;
            toEl.innerHTML = opts;

            fromEl.value = (prevFrom && validAts.includes(prevFrom)) ? prevFrom : validAts[0];
            toEl.value = (prevTo && validAts.includes(prevTo)) ? prevTo : validAts[validAts.length - 1];

            lastHistoryValidAts = validAts;
            return { fromAt: fromEl.value, toAt: toEl.value };
        }

        function renderHistoryTab() {
            const wrap = document.getElementById('historyTableWrap');
            const empty = document.getElementById('historyEmpty');
            const periodBar = document.getElementById('historyPeriodBar');
            if (!wrap) return;
            const history = loadInventoryHistory(); // الأحدث أولاً
            lastHistoryRender = null;
            if (history.length === 0) {
                wrap.innerHTML = '';
                if (empty) empty.style.display = 'block';
                if (periodBar) periodBar.style.display = 'none';
                return;
            }
            if (empty) empty.style.display = 'none';
            if (periodBar) periodBar.style.display = history.length >= 2 ? 'flex' : 'none';

            const historyChronological = [...history].reverse(); // الأقدم أولاً — أوضح لقوائم "من/إلى"
            const { fromAt, toAt } = populateHistoryPeriodSelects(historyChronological);
            const fromIdx = fromAt ? history.findIndex(s => s.archivedAt === fromAt) : -1;
            const toIdx = toAt ? history.findIndex(s => s.archivedAt === toAt) : -1;
            const hasPeriod = history.length >= 2 && fromIdx !== -1 && toIdx !== -1;

            const historySearchEl = document.getElementById('historySearchInput');
            const q = normalizeSearch((historySearchEl ? historySearchEl.value : '').trim());

            // نحسب ناتج كل صنف بكل نسخة أرشيف + الفرق بين الفترتين المختارتين (إلى - من)
            const rows = inventoryData.map(item => {
                const totals = history.map(snap => computeSnapshotTotal(item, lookupByItem(snap.data, item), snap.batchFactors));
                const periodDiff = (hasPeriod && totals[toIdx] !== null && totals[fromIdx] !== null) ? (totals[toIdx] - totals[fromIdx]) : null;
                return { item, totals, periodDiff };
            }).filter(r => {
                if (!itemMatchesSearch(r.item, q)) return false;
                return r.totals.some(t => t !== null && Math.abs(t) > 0.0001);
            });

            const fmt = n => n === null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });

            // صف الإجمالي — مجموع كل عمود تاريخ + مجموع فرق الفترة، لكل الصفوف المعروضة حالياً (بعد الفلترة)
            const colSums = history.map((_, ci) => rows.reduce((s, r) => s + (r.totals[ci] || 0), 0));
            const periodDiffSum = rows.reduce((s, r) => s + (r.periodDiff || 0), 0);

            // فرق الفترة يجي مباشرة بعد اسم المادة — عشان النتيجة النهائية تتقرأ أول شي بدون ما تدوّر عالآخر
            let html = '<table class="history-table"><thead><tr><th>اسم المادة</th><th>فرق الفترة</th>';
            history.forEach(snap => {
                html += `<th>${formatHistoryDate(snap.archivedAt)}<button type="button" class="hist-del-btn" title="حذف هالجرد" onclick="confirmDeleteHistoryEntry('${snap.archivedAt}')">🗑️</button></th>`;
            });
            html += '<th>وحدة</th></tr></thead><tbody>';
            if (rows.length === 0) {
                html += `<tr><td colspan="${3 + history.length}" style="text-align:center;color:#999;padding:20px">ما في نتائج</td></tr>`;
            } else {
                rows.forEach(r => {
                    const pdClass = r.periodDiff === null ? '' : (r.periodDiff > 0 ? 'prev-diff-pos' : r.periodDiff < 0 ? 'prev-diff-neg' : 'prev-diff-zero');
                    html += `<tr><td class="hist-name">${r.item.name}</td>`;
                    html += `<td class="hist-val hist-month-diff ${pdClass}">${hasPeriod ? fmt(r.periodDiff) : '—'}</td>`;
                    r.totals.forEach(t => { html += `<td class="hist-val">${fmt(t)}</td>`; });
                    html += `<td class="hist-unit">${r.item.unit}</td>`;
                    html += '</tr>';
                });
                html += '<tr class="hist-total-row"><td class="hist-name">الإجمالي</td>';
                html += `<td class="hist-val hist-month-diff">${hasPeriod ? fmt(periodDiffSum) : '—'}</td>`;
                colSums.forEach(s => { html += `<td class="hist-val">${fmt(s)}</td>`; });
                html += '<td></td></tr>';
            }
            html += '</tbody></table>';
            wrap.innerHTML = html;

            lastHistoryRender = { history, rows, colSums, periodDiffSum, hasPeriod, fromAt, toAt };
        }

        function exportHistoryCSV() {
            if (!lastHistoryRender || lastHistoryRender.rows.length === 0) {
                showToast('ما في بيانات جرودات للتصدير', 'warning');
                return;
            }
            const { history, rows, colSums, periodDiffSum, hasPeriod } = lastHistoryRender;
            const fmt = n => n === null || n === undefined ? '' : Number(n.toFixed(2));
            const headers = ['اسم المادة', 'فرق الفترة', ...history.map(s => formatHistoryDate(s.archivedAt)), 'وحدة'];
            const lines = [headers.map(csvEscape).join(',')];
            rows.forEach(r => {
                const cols = [r.item.name, hasPeriod ? fmt(r.periodDiff) : '', ...r.totals.map(fmt), r.item.unit];
                lines.push(cols.map(csvEscape).join(','));
            });
            const totalCols = ['الإجمالي', hasPeriod ? fmt(periodDiffSum) : '', ...colSums.map(fmt), ''];
            lines.push(totalCols.map(csvEscape).join(','));
            downloadFile('﻿' + lines.join('\n'), `فرق_الفترة_${(window.BRANCH_ID || 'branch')}_${todayDateStr()}.csv`, 'text/csv;charset=utf-8;');
            showToast('تم تصدير فرق الفترة ✓', 'success');
        }
        function todayDateStr() {
            const d = new Date();
            return d.toISOString().slice(0, 10);
        }

        // ─── EXPORT ───
        // مجاميع الماتركس والمياه لملفات التصدير (ما عادت معروضة بالصفحة)
        function drinkSums() {
            const fmt = (n, d) => n.toLocaleString('en-US', { maximumFractionDigits: d });
            const sum = (cat, f) => inventoryData.reduce((t, it, i) => it.category === cat ? t + f(i) : t, 0);
            return { matrix: fmt(sum('matrix', getRawResult), 2), water: fmt(sum('water', getRawResult), 2), boxes: fmt(sum('matrix', i => sumKs(i, PKG_KS)), 0) + ' صندوق' };
        }
        function exportToText() {
            const sums = drinkSums();
            let t = 'نظام الجرد - الجاردنز\n22-FEB-2026\n' + '='.repeat(100) + '\n';
            t += 'الناتج\tالفرق\tالحد الأدنى\tالمادة\tSKU\tوحدة\t1\t2\t3\t4\t5\t6\n' + '-'.repeat(100) + '\n';
            inventoryData.forEach((_, i) => {
                t += `${document.getElementById(`result-${i}`).textContent}\t${document.getElementById(`diffValue-${i}`).textContent}\t${minValues[i] || 0}\t${inventoryData[i].name}\t${inventoryData[i].sku}\t${inventoryData[i].unit}\t${document.getElementById(`input1-${i}`).value || '0'}\t${document.getElementById(`input2-${i}`).value || '0'}\t${document.getElementById(`input3-${i}`).value || '0'}\t${document.getElementById(`input4-${i}`).value || '0'}\t${document.getElementById(`input5-${i}`).value || '0'}\t${document.getElementById(`input6-${i}`).value || '0'}\t${document.getElementById(`input7-${i}`).value || '0'}\t${document.getElementById(`input8-${i}`).value || '0'}\n`;
            });
            t += `\n${document.getElementById('grandTotal').textContent}\nمجموع الماتركس: ${sums.matrix}\nمجموع المياه: ${sums.water}\nصناديق الماتركس: ${sums.boxes}\n`;
            downloadFile(t, 'inventory_22FEB2026.txt', 'text/plain');
            showToast('تم تصدير البيانات كنص', 'success');
        }
        function exportToExcel() {
            const sums = drinkSums();
            const escHtml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            // حمولات localStorage تُوضع بعيداً في الأسفل: A300 و A301 و A302
            const zPayloads = [
                localStorage.getItem(window.LS_KEY) || '',
                localStorage.getItem(BATCH_LS_KEY) || JSON.stringify(batchFactors),
                JSON.stringify({ exported: new Date().toISOString(), items: inventoryData.length, keys: [window.LS_KEY, BATCH_LS_KEY] })
            ];
            let html = '<table border="1" dir="rtl"><thead><tr><th>الناتج</th><th>باتش/1000</th><th>الكمية الخام</th><th>الفرق</th><th>الحد الأدنى</th><th>المادة</th><th>SKU</th><th>وحدة</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th></tr></thead><tbody>';
            inventoryData.forEach((_, i) => {
                const f = getBatchFactor(i);
                const bq = f ? parseFloat((getRawResult(i) / f * 1000).toFixed(2)) : '';
                html += `<tr><td>${document.getElementById(`result-${i}`).textContent}</td><td>${f || ''}</td><td>${bq}</td><td>${document.getElementById(`diffValue-${i}`).textContent}</td><td>${minValues[i] || 0}</td><td>${escHtml(inventoryData[i].name)}</td><td>${inventoryData[i].sku}</td><td>${inventoryData[i].unit}</td><td>${escHtml(document.getElementById(`input1-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input2-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input3-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input4-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input5-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input6-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input7-${i}`).value || '0')}</td><td>${escHtml(document.getElementById(`input8-${i}`).value || '0')}</td></tr>`;
            });
            html += '</tbody></table>';
            html += `<p><strong>${document.getElementById('grandTotal').textContent}</strong></p>`;
            html += `<p><strong>مجموع الماتركس (جرد): ${sums.matrix}</strong></p>`;
            html += `<p><strong>صناديق الماتركس (أول 3): ${sums.boxes}</strong></p>`;
            html += `<p><strong>مجموع المياه (جرد): ${sums.water}</strong></p>`;
            // صفوف فارغة حتى نصل الصف 300 بالضبط ثم نطبع الحمولات في A300 / A301 / A302
            const rowsSoFar = 1 + inventoryData.length + 4; // صف العناوين + الأصناف + 4 أسطر المجاميع
            let padTable = '<table>';
            for (let r = rowsSoFar + 1; r < 300; r++) padTable += '<tr><td></td></tr>';
            zPayloads.forEach(pl => { padTable += `<tr><td>${escHtml(pl)}</td></tr>`; });
            padTable += '</table>';
            html += padTable;
            const full = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>${html}</body></html>`;
            downloadFile(full, 'inventory_22FEB2026.xls', 'application/vnd.ms-excel');
            showToast('تم التصدير كـ Excel', 'success');
        }
        function copyAllToClipboard() {
            let t = 'الناتج\tالفرق\tالحد الأدنى\tالمادة\tSKU\tوحدة\t1\t2\t3\t4\t5\t6\n';
            inventoryData.forEach((_, i) => { t += `${document.getElementById(`result-${i}`).textContent.replace(/,/g, '')}\t${document.getElementById(`diffValue-${i}`).textContent}\t${minValues[i] || 0}\t${inventoryData[i].name}\t${inventoryData[i].sku}\t${inventoryData[i].unit}\t${document.getElementById(`input1-${i}`).value || '0'}\t${document.getElementById(`input2-${i}`).value || '0'}\t${document.getElementById(`input3-${i}`).value || '0'}\t${document.getElementById(`input4-${i}`).value || '0'}\t${document.getElementById(`input5-${i}`).value || '0'}\t${document.getElementById(`input6-${i}`).value || '0'}\t${document.getElementById(`input7-${i}`).value || '0'}\t${document.getElementById(`input8-${i}`).value || '0'}\n`; });
            navigator.clipboard.writeText(t).then(() => showToast('تم نسخ جميع البيانات!', 'success'));
        }
        function downloadFile(content, filename, mimeType) {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = filename;
            document.body.appendChild(a); a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 3000);
        }
        // كل 20 حفظة تلقائية (يعني كل 20 إدخال تقريباً) بتصير مزامنة صامتة بالخلفية مع السحابة،
        // وبعدها العداد يرجع صفر ويبلش يعد من جديد. صامتة بالكامل — ما بتوقف ولا تقاطع أي شغل إطلاقاً
        // (نفس مسار المزامنة التلقائية الآمن: بترفع بس، ما بتمسح ولا تستبدل شي محلي أبداً)
        let syncCheckpointCount = 0;
        const SYNC_EVERY_N_SAVES = 20;
        function triggerAutoSave() {
            if (loadingData) return;
            // الحفظ على الجهاز فوري: أول ما تخلص الحركة نفسها (ومرة وحدة لو الحركة لمست أكثر من صف)
            saveDirty = true;
            if (!saveQueued) { saveQueued = true; queueMicrotask(() => { saveQueued = false; flushSave(); }); }
            clearTimeout(autoSaveTimer);
            autoSaveTimer = setTimeout(() => {
                syncCheckpointCount++;
                if (syncCheckpointCount >= SYNC_EVERY_N_SAVES) {
                    syncCheckpointCount = 0;
                    if (typeof syncWithCloud === 'function') syncWithCloud(true);
                }
            }, 2000);
        }
        function lockInput(input) {
            // القفل فقط إذا فيها قيمة (غير فارغة وغير صفر) — ثم الإغلاق
            if (cellHasValue(input)) {
                input.readOnly = true;
                input.classList.add('cell-locked');
                if (navigator.vibrate) navigator.vibrate(12);
            }
            input.blur();
        }
        function unlockInput(input) { input.readOnly = false; input.classList.remove('cell-locked'); input.style.background = ''; input.style.cursor = ''; input.focus(); try { input.select(); } catch (e) {} if (typeof maybeOpenPadAfterUnlock === 'function' && input.id.indexOf('input') === 0) maybeOpenPadAfterUnlock(input); }


        // ═══════════ إدخال رقمي فقط (أرقام + رموز حسابية) ═══════════
        const AR_DIGITS = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','٫':'.','×':'*','÷':'/','−':'-' };
        function sanitizeExprValue(v) {
            v = v.replace(/[٠-٩٫×÷−]/g, ch => AR_DIGITS[ch] || ch);
            return v.replace(/[^0-9+\-*/().\s]/g, '');
        }
        function onExprInput(el, index) {
            const clean = sanitizeExprValue(el.value);
            if (clean !== el.value) {
                const pos = el.selectionStart - (el.value.length - clean.length);
                el.value = clean;
                try { el.setSelectionRange(Math.max(0, pos), Math.max(0, pos)); } catch (e) {}
            }
            el.title = el.value; // tooltip للمدخلات الطويلة
            calculateRow(index);
            if (document.activeElement === el || opBarTarget === el) renderLive(index, el);
        }

        // ═══════════ كل رقم لازم يبين كامل بخانته ═══════════
        // الخانات ضيقة (3 أرقام وبس)، فكان 161 يبين 16 والحساب صح. الخانة هلق بتوسع على قد اللي مكتوب فيها
        let fitCtx = null;
        function textWidthIn(el, cs) {
            if (!fitCtx) fitCtx = document.createElement('canvas').getContext('2d');
            fitCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            return fitCtx.measureText(el.value).width;
        }
        function showCellEnd(el) {
            // أطول من أكبر عرض مسموح: بنضل شايفين آخر شي انكتب
            if (document.activeElement === el && el.selectionStart === el.value.length) el.scrollLeft = el.scrollWidth;
        }
        function fitTableInput(el) {
            if (!el) return;
            if (el.value.length < 3) { if (el.style.minWidth) el.style.minWidth = ''; return; }
            const cs = getComputedStyle(el);
            const extra = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
            // خانات type=number فيها أسهم على الكمبيوتر، فبدها مساحة زيادة
            const w = Math.ceil(textWidthIn(el, cs) * 1.08 + extra + (el.type === 'number' ? 18 : 4));
            el.style.minWidth = Math.min(w, 170) + 'px';
            showCellEnd(el);
        }
        function fitTableRow(index) {
            INPUT_NAMES.concat('min', 'batchf', 'cartonsize').forEach(n => fitTableInput(document.getElementById(`${n}-${index}`)));
        }
        // البطاقات: الخانة بتاخد مكان خانتين أو أكثر لما الرقم يطول
        function fitMirror(mi) {
            const row = mi.parentElement;
            if (!row || !row.clientWidth) return; // مش ظاهرة هلق — المراقب بيرجعلها لما تظهر
            const single = row.children.length === 1;
            const cs = getComputedStyle(mi), gap = parseFloat(getComputedStyle(row).columnGap) || 0;
            const colW = (row.clientWidth - gap * 4) / 5;
            const extra = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
            const need = mi.value ? textWidthIn(mi, cs) * 1.08 + extra + 2 : 0;
            let span = 1;
            while (span < 5 && span * colW + (span - 1) * gap < need) span++;
            const want = single || span === 1 ? '' : 'span ' + span;
            if (mi.style.gridColumn !== want) mi.style.gridColumn = want;
            showCellEnd(mi);
        }
        const fitRowObserver = typeof ResizeObserver === 'undefined' ? null
            : new ResizeObserver(list => list.forEach(x => [...x.target.children].forEach(fitMirror)));
        function fitAllCells() {
            inventoryData.forEach((_, i) => fitTableRow(i));
            document.querySelectorAll('input[id^="cinput"]').forEach(fitMirror);
        }
        // الخط الحقيقي بينزل بعد الصفحة وعرضه غير، والخط بيكبر عالشاشة الصغيرة
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (document.getElementById('input1-0')) fitAllCells(); });
        let fitTimer = null, fitWidth = window.innerWidth;
        window.addEventListener('resize', () => {
            if (window.innerWidth === fitWidth) return;
            fitWidth = window.innerWidth;
            clearTimeout(fitTimer); fitTimer = setTimeout(fitAllCells, 150);
        });
        // خانة فاضية أو صفر ما بتنقفل أبداً
        function unlockEmptyCells(index) {
            if (VIEW_ONLY) return;
            INPUT_NAMES.forEach(n => ['', 'c'].forEach(pre => {
                const el = document.getElementById(`${pre}${n}-${index}`);
                if (el && el.readOnly && !cellHasValue(el)) { el.readOnly = false; el.classList.remove('cell-locked'); }
            }));
            const bf = document.getElementById(`batchf-${index}`);
            if (bf && document.activeElement !== bf) bf.readOnly = cellHasValue(bf);
        }

        // ═══════════ معامل التحويل إلى باتش ═══════════
        function factorKey(index) { const it = inventoryData[index]; return it.sku + '||' + it.name; }
        function getBatchFactor(index) {
            const v = parseFloat(lookupByItem(batchFactors, inventoryData[index]));
            return (isFinite(v) && v > 0) ? v : 0;
        }
        function getRawResult(index) {
            const el = document.getElementById(`result-${index}`);
            return el ? (parseFloat(el.textContent.replace(/,/g, '')) || 0) : 0;
        }
        function onFactorInput(el, index) {
            let clean = el.value.replace(/[٠-٩٫]/g, ch => AR_DIGITS[ch] || ch).replace(/[^0-9.]/g, '');
            if (clean !== el.value) el.value = clean;
            el.title = el.value ? `كل 1000 ${inventoryData[index].unit} = ${el.value} باتش` : 'كم باتش يساوي 1000 من الوحدة';
            const v = parseFloat(clean);
            if (isFinite(v) && v > 0) batchFactors[factorKey(index)] = v;
            else delete batchFactors[factorKey(index)];
            saveBatchFactors();
            calculateRow(index);
            if (document.activeElement === el || opBarTarget === el) renderLive(index, el);
        }
        function saveBatchFactors() {
            try { localStorage.setItem(BATCH_LS_KEY, JSON.stringify(batchFactors)); } catch (e) { console.error(e); }
        }
        function updateBatchDisplay(index) {
            const el = document.getElementById(`batchres-${index}`);
            const tag = document.getElementById(`btag-${index}`);
            if (!el) return;
            const f = getBatchFactor(index);
            if (!f) {
                el.textContent = '—'; el.classList.remove('active');
                if (tag) tag.style.display = 'none';
                return;
            }
            const rawUnits = getRawResult(index) / f * 1000; // عكس التحويل لعرض الكمية الخام
            el.textContent = '= ' + rawUnits.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + inventoryData[index].unit;
            el.classList.add('active');
            if (tag) tag.style.display = 'inline-block';
        }
        function syncCoeffState(index) {
            const bf = getBatchFactor(index);
            const item = inventoryData[index];
            ['secondOp', 'secondVal'].forEach(idp => {
                const el = document.getElementById(`${idp}-${index}`);
                if (!el) return;
                if (item.isFixed) { el.disabled = true; return; }
                el.disabled = !!bf;
                el.title = bf ? 'معطَّل — معامل الباتش هو المعتمد لهذا الصنف' : '';
            });
        }
        function unlockFactor(el) { el.readOnly = false; el.classList.add('unlocked'); el.focus(); try { el.select(); } catch (e) {} if (typeof maybeOpenPadAfterUnlock === 'function') maybeOpenPadAfterUnlock(el); }
        function lockFactor(el) { el.readOnly = VIEW_ONLY || cellHasValue(el); el.classList.remove('unlocked'); }

        // ═══════════ تصدير CSV لكل شيت جرد (جاهز لاستيراد Foodics) ═══════════
        function findPageIndex(entry) {
            if (entry.page === null) return -1; // عنصر غير موجود بالصفحة
            const sku = (entry.page ? entry.page[0] : entry.s).toLowerCase();
            const name = entry.page ? entry.page[1] : null;
            const matches = [];
            inventoryData.forEach((it, i) => { if (it.sku.toLowerCase() === sku) matches.push(i); });
            if (!matches.length) return -1;
            if (name) { const m = matches.find(i => inventoryData[i].name === name); if (m !== undefined) return m; }
            return matches[0];
        }
        function csvEscape(v) {
            v = String(v == null ? '' : v);
            return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        }

        // ═══════════ توليد ملف Excel (xlsx) حقيقي بدون مكتبات — ZIP مخزّن + XML ═══════════
        function crc32Bytes(u8) {
            if (!crc32Bytes.t) {
                const t = [];
                for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
                crc32Bytes.t = t;
            }
            let crc = 0 ^ (-1);
            for (let i = 0; i < u8.length; i++) crc = (crc >>> 8) ^ crc32Bytes.t[(crc ^ u8[i]) & 0xFF];
            return (crc ^ (-1)) >>> 0;
        }
        function makeZip(entries) { // entries: [[name, textContent], ...] — تخزين بلا ضغط (يقبله كل قارئ xlsx)
            const enc = new TextEncoder();
            const d = new Date();
            const zTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
            const zDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
            const parts = [], central = [];
            let offset = 0;
            entries.forEach(([name, content]) => {
                const nameB = enc.encode(name), data = enc.encode(content), crc = crc32Bytes(data);
                const lh = new DataView(new ArrayBuffer(30));
                lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
                lh.setUint16(10, zTime, true); lh.setUint16(12, zDate, true);
                lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
                lh.setUint16(26, nameB.length, true);
                parts.push(new Uint8Array(lh.buffer), nameB, data);
                const ch = new DataView(new ArrayBuffer(46));
                ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
                ch.setUint16(12, zTime, true); ch.setUint16(14, zDate, true);
                ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
                ch.setUint16(28, nameB.length, true);
                ch.setUint32(42, offset, true);
                central.push(new Uint8Array(ch.buffer), nameB);
                offset += 30 + nameB.length + data.length;
            });
            const centralSize = central.reduce((a, p) => a + p.length, 0);
            const eocd = new DataView(new ArrayBuffer(22));
            eocd.setUint32(0, 0x06054b50, true); eocd.setUint16(8, entries.length, true); eocd.setUint16(10, entries.length, true);
            eocd.setUint32(12, centralSize, true); eocd.setUint32(16, offset, true);
            const all = [...parts, ...central, new Uint8Array(eocd.buffer)];
            const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
            let pos = 0; all.forEach(p => { out.set(p, pos); pos += p.length; });
            return out;
        }
        function xlsxFromRows(rows, sheetName) {
            const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - 1 - m) / 26; } return s; };
            let body = '';
            rows.forEach((r, ri) => {
                body += '<row r="' + (ri + 1) + '">';
                r.forEach((c, ci) => {
                    if (c === '' || c === null || c === undefined) return;
                    const ref = colL(ci) + (ri + 1);
                    if (typeof c === 'number' && isFinite(c)) body += '<c r="' + ref + '"><v>' + c + '</v></c>';
                    else body += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(c) + '</t></is></c>';
                });
                body += '</row>';
            });
            const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + body + '</sheetData></worksheet>';
            return makeZip([
                ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
                ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
                ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + esc(sheetName).slice(0, 60) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
                ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
                ['xl/worksheets/sheet1.xml', sheetXml]
            ]);
        }
        // صفوف شيت الجرد (مشتركة بين CSV وExcel) — بقالب Foodics حرفياً
        // ═══════════ عمود Ingredients quantity لأصناف الباتش ═══════════
        const ING_LS_KEY = 'exportIngredients_v1';
        let exportIngredients = localStorage.getItem(ING_LS_KEY) === '1';
        function toggleExportIngredients() {
            exportIngredients = !exportIngredients;
            try { localStorage.setItem(ING_LS_KEY, exportIngredients ? '1' : '0'); } catch (e) {}
            applyIngredientsBtn();
            showToast(exportIngredients
                ? '\u2705 أصناف الباتش سيُملأ لها عمود Ingredients quantity'
                : 'عمود Ingredients quantity سيبقى فارغاً (الوضع الأصلي)', 'success');
        }
        function applyIngredientsBtn() {
            const b = document.getElementById('ingToggleBtn');
            if (b) {
                b.textContent = exportIngredients ? '\uD83E\uDDEA Ingredients: نعم' : '\uD83E\uDDEA Ingredients: لا';
                b.classList.toggle('ing-on', exportIngredients);
            }
        }
        // القيمة الخام قبل تحويل الباتش (بوحدة الصنف الأصلية) — تُكتب بعمود Ingredients
        function ingredientsValueFor(idx) {
            if (!exportIngredients || idx < 0) return '';
            const bf = getBatchFactor(idx);
            if (!bf) return ''; // ليس صنف باتش — يبقى فارغاً كما هو
            const item = inventoryData[idx];
            const pkgEl = document.getElementById(`package-${idx}`);
            const packageSize = pkgEl ? (parseFloat(pkgEl.value) || 1) : (parseFloat(item.packageSize) || 1);
            let total = 0;
            for (const k of ROW_KS) {
                const el = document.getElementById(`input${k}-${idx}`);
                if (!el) continue;
                const v = evaluateExpression(el.value);
                if (!isFinite(v)) continue;
                total += PKG_KS.includes(k) ? v * packageSize : v;
            }
            total += evaluateExpression((document.getElementById(`input${CARTON_K}-${idx}`) || {}).value) * cartonSizeOf(idx);
            // نفس قاعدة المحرك: الإدخال بالكيلو/اللتر لهذه الوحدات
            if (item.unit === 'G' || item.unit === 'ML') total = total * 1000;
            total = applyTare(item, tareUse[idx], total, 1).net; // صافي، بدون وزن العلبة
            return total ? parseFloat(total.toFixed(5)) : '';
        }
        function buildSheetRows(sheet) {
            const rows = [['Inventory Item Name', 'Inventory Item SKU', 'Storage quantity', 'Ingredients quantity', 'Inventory Count ID']];
            const missing = [];
            sheet.items.forEach(entry => {
                const idx = findPageIndex(entry);
                let qty = '';
                let ing = '';
                if (idx >= 0) {
                    ing = ingredientsValueFor(idx);
                    // لو صنف باتش وفعّلنا عمود Ingredients: يكفي عمود واحد، لا داعي لتكرار نفس الكمية بوحدتين
                    qty = (exportIngredients && ing !== '') ? '' : parseFloat(getRawResult(idx).toFixed(5));
                } else { missing.push(entry.n); }
                rows.push([entry.n, entry.s, qty, ing, '']);
            });
            return { rows, missing };
        }
        function exportSheetXLSX(sheetId) {
            const sheet = countSheets.find(s => s.id === sheetId);
            if (!sheet) return;
            exportSheetObjXLSX(sheet);
        }
        function exportSheetObjXLSX(sheet) {
            if (!sheet) return;
            const { rows, missing } = buildSheetRows(sheet);
            const bytes = xlsxFromRows(rows, sheet.title);
            const d = new Date().toISOString().slice(0, 10);
            downloadFile(bytes, `foodics_${sheet.id}_${d}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            if (missing.length) showToast(`⚠️ ${sheet.title}: بدون كمية (${missing.join('، ')})`, 'warning');
            else showToast(`✅ Excel ${sheet.title} جاهز للاستيراد في Foodics`, 'success');
        }
        // ربط عنوان القسم بالجدول بشيت الجرد الموافق له
        // يبني كائن شيت مؤقت من نطاق أصناف بالجدول (للأقسام البصرية التي ليست شيت فوديكس واحد مباشر)
        function rangeSheet(id, title, startIdx, endIdx) {
            const items = [];
            for (let i = startIdx; i < endIdx; i++) {
                if (inventoryData[i]) items.push({ n: inventoryData[i].name, s: inventoryData[i].sku });
            }
            return { id, title, items };
        }
        function exportRangeCSV(id, title, startIdx, endIdx) { exportSheetObjCSV(rangeSheet(id, title, startIdx, endIdx)); }
        function exportRangeXLSX(id, title, startIdx, endIdx) { exportSheetObjXLSX(rangeSheet(id, title, startIdx, endIdx)); }
        function sheetIdForSectionLabel(label) {
            // شيتات مرج الحمام المرقمة أولاً (عناوينها تحوي كلمات تتقاطع مع شيتات الجاردنز)
            if (label.includes('شيت الجرد 1') || label.includes('شيت الجرد ١')) return 'sheet1';
            if (label.includes('شيت الجرد 2') || label.includes('شيت الجرد ٢')) return 'sheet2';
            // ملاحظة: "main" (الشيت الموحد القديم) لم يعد موجوداً — قسم "الترتيب الرسمي" الآن يُصدَّر بالفهرس مباشرة (rangeSheet)
            if (label.includes('خارج الشيت')) return null;
            if (label.includes('مشروبات')) return 'drinks';
            if (label.includes('الجرد العام')) return 'general';
            if (label.includes('معكرونة')) return 'pasta';
            if (label.includes('كشري')) return 'koshari';
            if (label.includes('حلويات')) return 'desserts';
            if (label.includes('إنتاج') || label.includes('الانتاج')) return 'production';
            return null;
        }


        // ═══════════ 🖼️ صورة الفروقات (الاسم + الفرق) للتدقيق — قراءة فقط، ما بتغيّر أي قيمة ═══════════
        // الترتيب: الصحون والماتركس والمياه، بعدها أصناف diffPhotoPriority، وبعدها الباقي — وكل مجموعة من الأكبر للأصغر بالقيمة المطلقة
        // بتجمع الفروقات مرتبة — مشتركة بين الصورة ورسالة الواتساب
        function collectDiffRows() {
            if (!Object.keys(systemData || {}).length) { showToast('ارفع بيانات النظام أول عشان تنحسب الفروقات', 'error'); return null; }
            const prio = (typeof diffPhotoPriority !== 'undefined' ? diffPhotoPriority : []).map(s => s.toLowerCase());
            // الصحون، وبعدها الماتركس والمياه: دايماً ظاهرين بنفس القسم
            const always = (typeof diffAlwaysShow !== 'undefined' ? diffAlwaysShow : [])
                .concat(...['matrix', 'water'].map(c => inventoryData.filter(it => it.category === c).map(it => it.sku)))
                .map(s => s.toLowerCase());
            const UNIT_AR = { G: 'غرام', ML: 'مل', PC: 'حبة', KG: 'كيلو', 'باتش': 'باتش', Batch: 'باتش' };
            const top = [], rest = [], bySku = {}, zeroRows = [];
            let zero = 0, noSys = 0;
            inventoryData.forEach((it, i) => {
                const sys = systemData[it.sku.toLowerCase()];
                if (sys === undefined) { noSys++; return; }
                const qty = parseFloat((document.getElementById(`result-${i}`) || { textContent: '0' }).textContent.replace(/,/g, '')) || 0;
                const diff = qty - sys;
                const row = { name: it.name, diff, unit: UNIT_AR[resultUnitOf(i)] || resultUnitOf(i) };
                bySku[it.sku.toLowerCase()] = row;
                if (Math.abs(diff) < 0.005) { zero++; if (!always.includes(it.sku.toLowerCase()) && isItemTouched(i)) zeroRows.push(row); return; }
                if (always.includes(it.sku.toLowerCase())) return; // بتطلع بقسم الصحون تحت
                (prio.includes(it.sku.toLowerCase()) ? top : rest).push(row);
            });
            // أزواج بتعوّض بعض: الفرق الصافي = مجموع فروقاتهم (بيطلع بس لما كل أصناف الزوج إلها رصيد بالنظام)
            const pairs = (typeof diffPairs !== 'undefined' ? diffPairs : []).map(pr => {
                const parts = pr.skus.map(sk => bySku[sk.toLowerCase()]);
                if (parts.some(x => !x)) return null;
                return { title: pr.title, parts, net: { diff: parts.reduce((t, x) => t + x.diff, 0), unit: parts[0].unit } };
            }).filter(Boolean);
            // الصحون والعلب المهمة: دايماً ظاهرة بالترتيب المحدد، حتى لو فرقها 0
            const dishes = always.map(sk => bySku[sk]).filter(Boolean).map(r => ({ ...r, dish: true }));
            const byAbs = (a, b) => Math.abs(b.diff) - Math.abs(a.diff);
            top.sort(byAbs); rest.sort(byAbs);
            if (!top.length && !rest.length && !dishes.length) { showToast('✅ ما في ولا فرق — كل الأصناف متطابقة', 'success'); return null; }
            const diffCount = top.length + rest.length + dishes.filter(r => Math.abs(r.diff) >= 0.005).length;
            return { top, rest, zero, noSys, pairs, dishes, diffCount, zeroRows };
        }
        const DIFF_SECTIONS = ['🧃 التعبئة والإنتاج', '📦 باقي المواد'];
        const DISHES_TITLE = '🍽️ الصحون والعلب والماتركس والمياه — كلها حتى اللي فرقها 0';
        const PAIRS_TITLE = '⚖️ الفرق الصافي — أصناف بتعوّض بعض';
        const diffNum = r => Math.abs(r.diff) < 0.005 ? '0' : (r.diff > 0 ? '+' : '−') + Math.abs(r.diff).toLocaleString('en-US', { maximumFractionDigits: 2 });
        const pairDetail = pr => pr.parts.map(x => `${x.name} ${diffNum(x)}`).join('  ·  ');

        // ═══════════ 💬 إرسال الفروقات كرسالة نص لواتساب السوبر فايزر مباشرة ═══════════
        const SUPERVISOR_WHATSAPP = '962796497707';
        // ═══════════ ⚠️ إرسال السوالب: كل صنف رصيده بفوديكس (ملف المستويات) بالسالب ═══════════
        // سالب = غالباً فاتورة مش مدخلة (مواد) أو إنتاج مش منتج على فوديكس (P-/SP-)
        // رقم بإشارته (+/-) لرسائل الواتساب — علامة اتجاه (LRM) عشان الإشارة ما تنقلب للجهة التانية
        function waNum(v) {
            if (Math.abs(v) < 0.005) return '0';
            return '\u200E' + (v > 0 ? '+' : '-') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '\u200E';
        }
        // اسم الصنف بفوديكس من شيتات الجرد (لما ما يكون في اسم من ملف المستويات)
        function sheetName(sk) {
            if (typeof countSheets === 'undefined') return '';
            for (const sh of countSheets) for (const e of sh.items) if (String(e.s).toLowerCase() === sk) return e.n;
            return '';
        }
        function sendNegativesWhatsApp() {
            const skus = Object.keys(systemData || {});
            if (!skus.length) { showToast('ارفع ملف المستويات (بيانات النظام) أول', 'error'); return; }
            const UNIT_AR = { G: 'غرام', ML: 'مل', PC: 'حبة', KG: 'كيلو', BATCH: 'باتش' };
            const pageItem = sk => inventoryData.find(it => it.sku.toLowerCase() === sk);
            const neg = skus.filter(sk => systemData[sk] < -0.0049).map(sk => {
                const m = sysMeta[sk] || {}, it = pageItem(sk);
                const u = String(m.unit || (it && it.unit) || '').toUpperCase();
                return { sk, q: systemData[sk], name: m.name || (it && it.name) || sheetName(sk) || sk.toUpperCase(), unit: UNIT_AR[u] || u.toLowerCase() };
            }).sort((a, b) => a.q - b.q);
            if (!neg.length) { showToast('✅ ما في ولا صنف بالسالب بملف المستويات', 'success'); return; }
            const RLM = '\u200F';
            const isProd = x => /^s?p-/i.test(x.sk);
            const groups = [['📄 مواد — غالباً فاتورة مش مدخلة', neg.filter(x => !isProd(x))], ['🏭 إنتاج — غالباً إنتاج مش منتج على فوديكس', neg.filter(isProd)]];
            const lines = [`*رصيد سالب — ${window.BRANCH_NAME || ''}*`,
                new Date().toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })];
            groups.forEach(([title, rows]) => {
                if (!rows.length) return;
                lines.push('', `*${title}*`);
                rows.forEach(x => lines.push(`${RLM}${x.name}: ${waNum(x.q)} ${x.unit}`, ''));
                lines.pop(); // بلا سطر فاضي زيادة بآخر المجموعة
            });
            lines.push('', `${neg.length} صنف بالسالب`);
            sendWhatsApp(lines.join('\n'), SUPERVISOR_WHATSAPP, 'السوالب للسوبر فايزر');
        }

        function sendDiffWhatsApp() {
            const d = collectDiffRows();
            if (!d) return;
            const RLM = '\u200F';
            const lines = [`*فروقات الجرد — ${window.BRANCH_NAME || ''}*`,
                new Date().toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }),
                'الفرق = الجرد − النظام'];
            if (d.dishes.length) {
                lines.push('', `*${DISHES_TITLE}*`);
                d.dishes.forEach(r => lines.push(`${RLM}${r.name}: ${Math.abs(r.diff) < 0.005 ? '0 ✅' : waNum(r.diff) + ' ' + r.unit + ' ❌'}`));
            }
            if (d.pairs.length) {
                lines.push('', `*${PAIRS_TITLE}*`);
                d.pairs.forEach(pr => {
                    lines.push(`${RLM}*${pr.title}: صافي ${waNum(pr.net.diff)} ${pr.net.unit}*`);
                    lines.push(`${RLM}    (${pr.parts.map(x => `${x.name} ${waNum(x.diff)}`).join(' + ')})`);
                });
            }
            [[DIFF_SECTIONS[0], d.top], [DIFF_SECTIONS[1], d.rest]].forEach(([title, rows]) => {
                if (!rows.length) return;
                lines.push('', `*${title}*`);
                rows.forEach(r => lines.push(`${RLM}${r.name}: ${waNum(r.diff)} ${r.unit}`));
            });
            const foot = [`${d.diffCount} صنف فيه فرق`, `${d.zero} صنف بدون فرق`];
            if (d.noSys) foot.push(`${d.noSys} صنف ما إله رصيد بالنظام`);
            lines.push('', foot.join(' · '));
            lines.push(...oddWhatsAppLines()); // الأرقام غير المنطقية
            // آخر الرسالة: الأصناف اللي انعدّت وما فيها فروقات
            if (d.zeroRows.length) {
                lines.push('', `*✅ بدون فروقات (${d.zeroRows.length})*`);
                d.zeroRows.forEach(r => lines.push(`${RLM}${r.name} ✅`));
            }
            sendWhatsApp(lines.join('\n'), SUPERVISOR_WHATSAPP, 'الفروق للسوبر فايزر');
        }
        // ═══════════ 🚩 الأرقام غير المنطقية — تنبيه لأخطاء الإدخال (كيلو بدل غرام، فاتورة غلط، فاصلة بمكان غلط...) ═══════════
        // الحدود قابلة للتعديل من نافذة «🚩 أرقام غير منطقية» وبتنحفظ على الجهاز
        const ODD_LS_KEY = 'oddCfg_' + (window.BRANCH_ID || 'gardens') + '_v2';
        // فرق غير منطقي = فرق كبير بالكمية نفسها (مثلاً 10 كيلو) — الحدود قابلة للتعديل من النافذة
        const ODD_DEFAULTS = { absG: 10000, absPC: 100, absB: 5, zero: false };
        function loadOddCfg() { try { return Object.assign({}, ODD_DEFAULTS, JSON.parse(localStorage.getItem(ODD_LS_KEY)) || {}); } catch (e) { return Object.assign({}, ODD_DEFAULTS); } }
        function saveOddCfg(c) { try { localStorage.setItem(ODD_LS_KEY, JSON.stringify(c)); } catch (e) {} }
        function isItemTouched(i) {
            return INPUT_NAMES.some(n => {
                const el = document.getElementById(`${n}-${i}`); return el && String(el.value || '').trim() !== '';
            });
        }
        function collectOddRows() {
            const cfg = loadOddCfg();
            const sysAll = systemData || {};
            if (!Object.keys(sysAll).length) return { rows: [], cfg, noSys: true };
            const UNIT_AR = { G: 'غرام', ML: 'مل', PC: 'حبة', KG: 'كيلو', 'باتش': 'باتش', Batch: 'باتش' };
            const rows = [];
            inventoryData.forEach((it, i) => {
                const sys = sysAll[it.sku.toLowerCase()];
                if (sys === undefined) return;
                const touched = isItemTouched(i);
                if (!touched && !cfg.zero) return; // اللي ما انعد ما بنحسبه غير منطقي إلا إذا طلبت
                const cnt = parseFloat((document.getElementById(`result-${i}`) || { textContent: '0' }).textContent.replace(/,/g, '')) || 0;
                const u = resultUnitOf(i);
                const minAbs = (u === 'G' || u === 'ML') ? cfg.absG : (u === 'باتش' || u === 'Batch') ? cfg.absB : cfg.absPC;
                const diff = cnt - sys;
                if (!(minAbs > 0) || Math.abs(diff) < minAbs) return;
                rows.push({ i, name: it.name, sku: it.sku, cnt, sys, diff, unit: UNIT_AR[u] || u, touched });
            });
            rows.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
            return { rows, cfg, noSys: false };
        }
        function openOddModal() {
            const cfg = loadOddCfg();
            ['absG', 'absPC', 'absB'].forEach(k => { const el = document.getElementById('odd_' + k); if (el) el.value = cfg[k]; });
            ['zero'].forEach(k => { const el = document.getElementById('odd_' + k); if (el) el.checked = !!cfg[k]; });
            renderOddList();
            document.getElementById('oddModal').classList.add('show');
        }
        function closeOddModal() { document.getElementById('oddModal').classList.remove('show'); }
        function onOddCfgChange() {
            const cfg = loadOddCfg();
            ['absG', 'absPC', 'absB'].forEach(k => { const el = document.getElementById('odd_' + k); if (el && el.value !== '') cfg[k] = Math.max(0, parseFloat(el.value) || 0); });
            ['zero'].forEach(k => { const el = document.getElementById('odd_' + k); if (el) cfg[k] = el.checked; });
            saveOddCfg(cfg); renderOddList();
        }
        function resetOddCfg() { saveOddCfg(Object.assign({}, ODD_DEFAULTS)); openOddModal(); }
        function renderOddList() {
            const box = document.getElementById('oddList'); if (!box) return;
            const { rows, noSys } = collectOddRows();
            const t = document.getElementById('oddTitle');
            if (t) t.textContent = `🚩 أرقام غير منطقية${noSys ? '' : ` (${rows.length})`}`;
            box.innerHTML = noSys ? '<div class="bc-empty">ارفع بيانات النظام أول عشان نقارن</div>'
                : !rows.length ? '<div class="bc-empty">✅ ما في ولا رقم غريب حسب الحدود الحالية</div>'
                : rows.map(r => `<div class="odd-row sev${Math.abs(r.diff) >= 2 * ((r.unit === 'غرام' || r.unit === 'مل') ? loadOddCfg().absG : r.unit === 'باتش' ? loadOddCfg().absB : loadOddCfg().absPC) ? 5 : 3}" onclick="closeOddModal(); jumpToUncountedItem(${r.i})"><div class="odd-top"><b>${r.name}</b><span class="odd-nums">الفرق ${waNum(r.diff)} ${r.unit}</span></div><div class="odd-why">جرد ${r.touched ? r.cnt.toLocaleString('en-US', { maximumFractionDigits: 2 }) : 'ما انعد'} · نظام ${r.sys.toLocaleString('en-US', { maximumFractionDigits: 2 })}</div></div>`).join('');
        }
        function oddWhatsAppLines() {
            const { rows, noSys } = collectOddRows();
            if (noSys) return [];
            const RLM = '‏';
            const out = ['', '*🚩 فرق غير منطقي*'];
            if (!rows.length) { out.push('✅ ما في'); return out; }
            rows.forEach(r => out.push(`${RLM}${r.name}: ${waNum(r.diff)} ${r.unit}`));
            return out;
        }

        // نافذة الإرسال المشتركة (wa-send.js) — وإذا مش محمّلة لأي سبب: فتح مباشر للرقم الافتراضي زي قبل
        function sendWhatsApp(text, number, label) {
            if (typeof openWhatsAppSend === 'function') return openWhatsAppSend(text, number, label);
            const url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
            // تبويب جديد دايماً — صفحة الجرد ما بتنتقل من مكانها
            const a = document.createElement('a');
            a.href = url; a.target = '_blank'; a.rel = 'noopener';
            document.body.appendChild(a); a.click(); a.remove();
        }

        function exportDiffPhoto(mode) {
            const d = collectDiffRows();
            if (!d) return;
            const { top, rest, zero, noSys, pairs, dishes, diffCount } = d;
            const pairH = 60;

            // الفرق أول عمود (يمين) بعرض قد أطول رقم، والاسم لاصق فيه مباشرة — عرض الصورة قد المحتوى
            const rowH = 44, secH = 40, headH = 96, footH = 64, S = 2, PAD = 20, GAP = 22;
            const F = 'Tahoma, Arial, sans-serif';
            const branch = window.BRANCH_NAME || '';
            const sections = [[DISHES_TITLE, dishes], [DIFF_SECTIONS[0], top], [DIFF_SECTIONS[1], rest]].filter(s => s[1].length);
            const diffText = r => diffNum(r) + ' ' + r.unit + (r.dish ? (Math.abs(r.diff) < 0.005 ? ' ✅' : ' ❌') : '');
            const titleTxt = `فروقات الجرد — ${branch}`;
            const subTxt = new Date().toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) + '  ·  الفرق = الجرد − النظام';
            const foot = [`${diffCount} صنف فيه فرق`, `${zero} صنف بدون فرق`];
            if (noSys) foot.push(`${noSys} صنف ما إله رصيد بالنظام`);
            const footTxt = foot.join('  ·  ');
            const m = document.createElement('canvas').getContext('2d');
            const wOf = (font, t) => { m.font = font; return m.measureText(t).width; };
            const all = dishes.concat(top, rest);
            const pairNetTxt = pr => 'صافي ' + diffText(pr.net);
            const diffW = Math.ceil(Math.max(wOf(`bold 15px ${F}`, 'الفرق'), ...all.map(r => wOf(`bold 17px ${F}`, diffText(r))), ...pairs.map(pr => wOf(`bold 17px ${F}`, pairNetTxt(pr)))));
            const NAME_MAX = 360;
            const nameW = Math.ceil(Math.min(NAME_MAX, Math.max(...all.map(r => wOf(`16px ${F}`, r.name)), ...sections.map(sc => wOf(`bold 15px ${F}`, sc[0])),
                ...(pairs.length ? [wOf(`bold 15px ${F}`, PAIRS_TITLE)] : []), ...pairs.map(pr => wOf(`bold 16px ${F}`, pr.title)), ...pairs.map(pr => wOf(`13px ${F}`, pairDetail(pr))))));
            const W = Math.ceil(Math.max(PAD * 2 + diffW + GAP + nameW, wOf(`bold 24px ${F}`, titleTxt) + PAD * 2, wOf(`13px ${F}`, subTxt) + PAD * 2, wOf(`13px ${F}`, footTxt) + PAD * 2));
            const H = headH + (pairs.length ? secH + pairs.length * pairH : 0) + sections.reduce((h, sc) => h + secH + sc[1].length * rowH, 0) + footH;
            const canvas = document.createElement('canvas');
            canvas.width = W * S; canvas.height = H * S;
            const ctx = canvas.getContext('2d');
            ctx.scale(S, S);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
            ctx.textBaseline = 'middle'; ctx.direction = 'rtl'; ctx.textAlign = 'right';
            ctx.fillStyle = '#1a237e'; ctx.font = `bold 24px ${F}`;
            ctx.fillText(titleTxt, W - PAD, 34);
            ctx.fillStyle = '#607d8b'; ctx.font = `13px ${F}`;
            ctx.fillText(subTxt, W - PAD, 64);
            const diffRight = W - PAD;                    // بداية عمود الفرق (أقصى اليمين)
            const sepX = W - PAD - diffW - GAP / 2;       // خط فاصل خفيف بين العمودين
            const nameRight = W - PAD - diffW - GAP;      // الاسم مباشرة بعد الفرق
            let y = headH;
            if (pairs.length) {
                ctx.fillStyle = '#fff3e0'; ctx.fillRect(0, y, W, secH);
                ctx.fillStyle = '#e65100'; ctx.font = `bold 15px ${F}`; ctx.textAlign = 'right';
                ctx.fillText('الفرق', diffRight, y + secH / 2);
                ctx.fillText(PAIRS_TITLE, nameRight, y + secH / 2, nameW);
                y += secH;
                pairs.forEach(pr => {
                    ctx.fillStyle = '#fffaf3'; ctx.fillRect(0, y, W, pairH);
                    ctx.textAlign = 'right';
                    const nd = pr.net.diff;
                    ctx.fillStyle = Math.abs(nd) < 0.005 ? '#607d8b' : nd > 0 ? '#2e7d32' : '#c62828'; ctx.font = `bold 17px ${F}`;
                    ctx.fillText(pairNetTxt(pr), diffRight, y + pairH / 2);
                    ctx.fillStyle = '#212121'; ctx.font = `bold 16px ${F}`;
                    ctx.fillText(pr.title, nameRight, y + 20, nameW);
                    ctx.fillStyle = '#607d8b'; ctx.font = `13px ${F}`;
                    ctx.fillText(pairDetail(pr), nameRight, y + 42, nameW);
                    ctx.strokeStyle = '#ffe0b2';
                    ctx.beginPath(); ctx.moveTo(0, y + pairH); ctx.lineTo(W, y + pairH); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(sepX, y + 8); ctx.lineTo(sepX, y + pairH - 8); ctx.stroke();
                    y += pairH;
                });
            }
            sections.forEach(([title, rows]) => {
                ctx.fillStyle = '#e8eaf6'; ctx.fillRect(0, y, W, secH);
                ctx.fillStyle = '#1a237e'; ctx.font = `bold 15px ${F}`; ctx.textAlign = 'right';
                ctx.fillText('الفرق', diffRight, y + secH / 2);
                ctx.fillText(title, nameRight, y + secH / 2, nameW);
                y += secH;
                rows.forEach((r, k) => {
                    ctx.fillStyle = k % 2 ? '#f7f8fc' : '#ffffff'; ctx.fillRect(0, y, W, rowH);
                    ctx.textAlign = 'right';
                    ctx.fillStyle = Math.abs(r.diff) < 0.005 ? '#607d8b' : r.diff > 0 ? '#2e7d32' : '#c62828'; ctx.font = `bold 17px ${F}`;
                    ctx.fillText(diffText(r), diffRight, y + rowH / 2);
                    ctx.fillStyle = '#212121';
                    let fs = 16; ctx.font = `${fs}px ${F}`;
                    while (fs > 11 && ctx.measureText(r.name).width > nameW) { fs--; ctx.font = `${fs}px ${F}`; }
                    ctx.fillText(r.name, nameRight, y + rowH / 2, nameW);
                    ctx.strokeStyle = '#eceff1';
                    ctx.beginPath(); ctx.moveTo(0, y + rowH); ctx.lineTo(W, y + rowH); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(sepX, y + 8); ctx.lineTo(sepX, y + rowH - 8); ctx.stroke();
                    y += rowH;
                });
            });
            ctx.fillStyle = '#607d8b'; ctx.font = `13px ${F}`; ctx.textAlign = 'right';
            ctx.fillText(footTxt, W - PAD, y + footH / 2);

            const fname = `diff_${window.BRANCH_ID || 'branch'}_${new Date().toISOString().slice(0, 10)}.png`;
            canvas.toBlob(blob => {
                const download = () => {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = fname;
                    document.body.appendChild(a); a.click(); a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 3000);
                    showToast('✅ تم تنزيل صورة الفروقات', 'success');
                };
                if (mode !== 'share') { download(); return; }
                // مشاركة: نافذة المشاركة تبع التلفون (واتساب...) — ولو فشلت لأي سبب بنزّلها بدالها
                const file = new File([blob], fname, { type: 'image/png' });
                navigator.share({ files: [file], title: `فروقات الجرد — ${branch}` })
                    .catch(err => {
                        if (err && err.name === 'AbortError') return;
                        showToast('ما زبطت المشاركة — نزّلت الصورة بدالها', 'error');
                        download();
                    });
            }, 'image/png');
        }
        // زر المشاركة بيطلع بس إذا المتصفح بيقدر يشارك صور
        function canShareImages() {
            try {
                return !!(navigator.canShare && typeof File !== 'undefined' &&
                    navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] }));
            } catch (e) { return false; }
        }
        (function showDiffShareBtn() {
            const run = () => { const b = document.getElementById('diffShareBtn'); if (b && canShareImages()) b.style.display = ''; };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
        })();
        function renderCsvBar() {
            const bar = document.getElementById('csvBar');
            if (!bar || typeof countSheets === 'undefined') return;
            let html = '<span class="csv-bar-label">\uD83D\uDCE5 للاستيراد في Foodics:</span>';
            html += `<button class="btn csv-btn ing-toggle" id="ingToggleBtn" onclick="toggleExportIngredients()" title="تعبئة عمود Ingredients quantity لأصناف الباتش">\uD83E\uDDEA Ingredients: لا</button>`;
            countSheets.forEach(sh => {
                html += `<button class="btn csv-btn" onclick="exportSheetCSV('${sh.id}')">${sh.icon} ${sh.title} CSV</button>`;
                html += `<button class="btn csv-btn" onclick="exportSheetXLSX('${sh.id}')">${sh.icon} ${sh.title} Excel</button>`;
            });
            if (countSheets.length > 1) {
                html += `<button class="btn csv-btn csv-all" onclick="exportAllCSV()">\uD83D\uDCE6 الكل CSV</button>`;
                html += `<button class="btn csv-btn csv-all" onclick="exportAllXLSX()">\uD83D\uDCE6 الكل Excel</button>`;
            }
            bar.innerHTML = html;
        }
        function mergedSheet() {
            // يدمج كل الشيتات بنفس ترتيبها الحالي بشيت واحد للتصدير الموحد
            const items = [];
            countSheets.forEach(sh => sh.items.forEach(it => items.push(it)));
            return { id: '_all', title: 'كل الشيتات', icon: '\uD83D\uDCE6', items };
        }
        function exportAllCSV() { exportSheetObjCSV(mergedSheet()); }
        function exportAllXLSX() { exportSheetObjXLSX(mergedSheet()); }
        // كبسة «الجرد لفودكس»: الملفين (CSV + Excel) وبعدها صفحة الجرد بفوديكس
        const FOODICS_COUNTS_URL = 'https://console.foodics.com/inventory/counts';
        function exportForFoodics() {
            exportAllCSV();
            // فاصل بسيط بين التنزيلين: بعض المتصفحات بتلغي الأول لو إجا الثاني فوقه مباشرة
            setTimeout(exportAllXLSX, 350);
            setTimeout(() => { if (!window.open(FOODICS_COUNTS_URL, '_blank')) location.href = FOODICS_COUNTS_URL; }, 800);
        }
        function exportSheetCSV(sheetId) {
            const sheet = countSheets.find(s => s.id === sheetId);
            if (!sheet) return;
            exportSheetObjCSV(sheet);
        }
        function exportSheetObjCSV(sheet) {
            if (!sheet) return;
            const rows = ['Inventory Item Name,Inventory Item SKU,Storage quantity,Ingredients quantity,Inventory Count ID'];
            let missing = [];
            sheet.items.forEach(entry => {
                const idx = findPageIndex(entry);
                let qty = '';
                let ing = '';
                if (idx >= 0) {
                    ing = ingredientsValueFor(idx);
                    // لو صنف باتش وفعّلنا عمود Ingredients: يكفي عمود واحد، لا داعي لتكرار نفس الكمية بوحدتين
                    qty = (exportIngredients && ing !== '') ? '' : parseFloat(getRawResult(idx).toFixed(5));
                } else { missing.push(entry.n); }
                rows.push([csvEscape(entry.n), csvEscape(entry.s), qty, ing, ''].join(','));
            });
            const csv = '\uFEFF' + rows.join('\r\n');
            const d = new Date().toISOString().slice(0, 10);
            downloadFile(csv, `foodics_${sheet.id}_${d}.csv`, 'text/csv;charset=utf-8');
            if (missing.length) showToast(`⚠️ ${sheet.title}: بدون كمية (${missing.join('، ')}) — عبّئها يدوياً`, 'warning');
            else showToast(`✅ CSV ${sheet.title} جاهز للاستيراد`, 'success');
        }

        // ═══════════ شريط الرموز الحسابية للهاتف ═══════════
        let opBarTarget = null;
        let lastZeroTap = 0;
        function insertOp(ch) {
            if (!opBarTarget) return;
            // دبل-0 على خانة مقفلة → فتح القفل (يعمل بأي متصفح: كبستان عاديتان)
            if (opBarTarget.readOnly && ch === '0') {
                const now = Date.now();
                if (now - lastZeroTap < 500) {
                    lastZeroTap = 0;
                    const cm = opBarTarget.id.match(/^cinput(\d+)-(\d+)$/);
                    if (cm) unlockCardCell(parseInt(cm[1]), parseInt(cm[2]));
                    else if (opBarTarget.id.indexOf('batchf-') === 0) unlockFactor(opBarTarget);
                    else unlockInput(opBarTarget);
                    if (navigator.vibrate) navigator.vibrate(20);
                    return;
                }
                lastZeroTap = now;
                return;
            }
            if (opBarTarget.readOnly) return;
            const el = opBarTarget;
            if (ch === '⌫') {
                const s = el.selectionStart, e = el.selectionEnd;
                if (s === e && s > 0) el.setRangeText('', s - 1, e, 'end');
                else el.setRangeText('', s, e, 'end');
            } else {
                el.setRangeText(ch, el.selectionStart, el.selectionEnd, 'end');
            }
            el.dispatchEvent(new Event('input'));
        }
        // ═══════════ لوحة الأدوات القابلة للطي ═══════════
        const TOOLS_LS_KEY = 'toolsOpen_v2';
        function toolsOpen() {
            return localStorage.getItem(TOOLS_LS_KEY) === '1'; // الافتراضي: مطوية، عشان الجدول يبين
        }
        function applyToolsState() {
            const panel = document.getElementById('toolsPanel');
            const btn = document.getElementById('toolsToggle');
            const open = toolsOpen();
            if (panel) panel.classList.toggle('open', open);
            if (btn) btn.classList.toggle('active', open);
        }
        function toggleTools() {
            const open = !toolsOpen();
            try { localStorage.setItem(TOOLS_LS_KEY, open ? '1' : '0'); } catch (e) {}
            applyToolsState();
            if (!open) {
                // تصفير البحث لما نطوي اللوحة — يفتحها المرة الجاية وكل الكبسات ظاهرة من جديد
                const ts = document.getElementById('toolsSearchInput');
                if (ts) { ts.value = ''; filterToolsButtons(); }
            }
            if (open) setTimeout(() => document.getElementById('toolsPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
        }
        document.addEventListener('DOMContentLoaded', applyToolsState);
        // الكبسات الرئيسية: ظاهرة افتراضياً، وبتنخفى لحالها
        const MAIN_LS_KEY = 'mainActionsHidden_v1';
        function applyMainActions() {
            const hidden = localStorage.getItem(MAIN_LS_KEY) === '1';
            document.getElementById('mainActions').classList.toggle('closed', hidden);
            document.getElementById('mainToggle').classList.toggle('active', !hidden);
        }
        function toggleMainActions() {
            const hidden = localStorage.getItem(MAIN_LS_KEY) === '1';
            try { localStorage.setItem(MAIN_LS_KEY, hidden ? '0' : '1'); } catch (e) {}
            applyMainActions();
        }
        document.addEventListener('DOMContentLoaded', applyMainActions);

        // بحث سريع بين كبسات لوحة الأدوات — بيدوّر بنص الكبسة (يلقط "مزامنة" أو "Sync" حسب المكتوب بالكبسة)
        function filterToolsButtons() {
            const input = document.getElementById('toolsSearchInput');
            const q = (input ? input.value : '').trim().toLowerCase();
            document.querySelectorAll('.tools-controls > .btn').forEach(btn => {
                const extra = (btn.dataset.search || '').toLowerCase();
                const match = !q || btn.textContent.toLowerCase().includes(q) || extra.includes(q);
                btn.style.display = match ? '' : 'none';
            });
        }

        // ═══════════ شريحة الصنف النشط: تعرف أين أنت واقف بالضبط ═══════════
        function sectionOf(index) {
            let title = '';
            Object.keys(sectionStarts).map(Number).sort((a, b) => a - b).forEach(st => { if (index >= st) title = sectionStarts[st]; });
            return title;
        }
        let activeRowEl = null;
        function resultUnitOf(index) { return getBatchFactor(index) ? 'باتش' : inventoryData[index].unit; }
        // معلومات الفرق الحية: النص، والصنف اللوني (أخضر موجب / أحمر سالب / رمادي صفر / لا شيء بلا نظام)
        function liveDiffInfo(index) {
            const diffEl = document.getElementById(`diffValue-${index}`);
            const raw = diffEl ? diffEl.textContent.trim() : '-';
            if (!raw || raw === '-') return { has: false, text: '', cls: '' };
            const n = parseFloat(raw.replace(/,/g, ''));
            if (isNaN(n)) return { has: false, text: '', cls: '' };
            const cls = n > 0 ? 'diff-pos' : (n < 0 ? 'diff-neg' : 'diff-flat');
            const sign = n > 0 ? '+' : '';
            return { has: true, text: sign + raw, cls };
        }
        function renderLive(index, el) {
            const resTxt = (document.getElementById(`result-${index}`) || {}).textContent || '0';
            const u = resultUnitOf(index);
            const unit = { PC: 'حبة', G: 'غرام', ML: 'مل', KG: 'كيلو' }[u] || u;
            const expr = el && el.value ? el.value : '';
            const diff = liveDiffInfo(index);
            const opExpr = document.getElementById('opExpr');
            const opRes = document.getElementById('opRes');
            if (opExpr) { opExpr.textContent = expr; opExpr.classList.toggle('empty', !expr); opExpr.classList.toggle('long', expr.length > 9); }
            if (opRes) opRes.textContent = '= ' + resTxt + ' ' + unit;
            const tareTxt = tarePadText(index);
            const opTare = document.getElementById('opTare');
            if (opTare) { opTare.textContent = tareTxt; opTare.classList.toggle('hang', !!tareTxt && tareState[index].state !== 'on'); }
            renderPadTares(index);
            if (opExpr) opExpr.scrollLeft = opExpr.scrollWidth; // آخر رقم انكتب دايماً ظاهر
            const opDiff = document.getElementById('opDiff');
            if (opDiff) {
                const sys = systemData[inventoryData[index].sku.toLowerCase()];
                opDiff.className = 'op-diff ' + (diff.has ? diff.cls : 'diff-flat');
                opDiff.innerHTML = diff.has && sys !== undefined
                    ? `الفرق الكلي: <b dir="ltr">${diff.text}</b> ${unit} <small>(النظام <span dir="ltr">${sys.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>)</small>`
                    : Object.keys(systemData).length ? 'ما إله رصيد بملف النظام' : 'ارفع ملف النظام عشان يطلع الفرق';
            }
            const chip = document.getElementById('activeChip');
            if (chip && chip.classList.contains('show')) {
                const item = inventoryData[index];
                const diffHtml = diff.has ? `<span class="chip-diff ${diff.cls}">الفرق: ${diff.text} ${unit}</span>` : '';
                chip.innerHTML = `<span class="chip-name">${sectionOf(index)} ← ${item.name} (${item.sku})</span><span class="chip-res">${expr ? expr + ' = ' : 'الناتج: '}${resTxt} ${unit}${tareTxt ? ' (' + tareTxt + ')' : ''}</span>${diffHtml}`;
            }
        }
        // نوع الخانة اللي بتنكتب هلق (بيطلع على لوحة الأرقام جنب اسم الصنف)
        function cellKindOf(el, idx) {
            const m = (el.id || '').match(/^c?input(\d+)-/);
            if (!m) return '';
            const k = parseInt(m[1]);
            if (k === CARTON_K) return '📫 كرتونة';
            if (k === 8) return '➖ ناقص';
            const gn = groupNames(idx);
            return PKG_KS.includes(k) ? '📦 ' + gn.pkg.one : '🔢 ' + gn.unit.one;
        }
        function setPadTitle(el, idx) {
            const padName = document.getElementById('opItemName');
            const kind = cellKindOf(el, idx);
            if (padName) padName.textContent = inventoryData[idx].name + (kind ? ' — ' + kind : '');
        }
        function setupActiveChip() {
            const chip = document.getElementById('activeChip');
            const padName = document.getElementById('opItemName');
            const rowInputSel = 'input[id^="input"], input[id^="min-"], input[id^="batchf-"]';
            document.addEventListener('focusin', e => {
                // خانات البطاقات: اللوحة بتعرض الصنف واللي بينكتب زي الجدول بالزبط
                const cm = (e.target.id || '').match(/^cinput\d+-(\d+)$/);
                if (cm) { setPadTitle(e.target, parseInt(cm[1])); renderLive(parseInt(cm[1]), e.target); return; }
                if (!e.target.matches || !e.target.matches(rowInputSel)) return;
                const row = e.target.closest('tr[data-index]');
                if (!row) return;
                const idx = parseInt(row.dataset.index);
                if (chip) chip.classList.add('show');
                setPadTitle(e.target, idx);
                if (activeRowEl && activeRowEl !== row) activeRowEl.classList.remove('active-row');
                row.classList.add('active-row');
                activeRowEl = row;
                renderLive(idx, e.target);
            });
            document.addEventListener('focusout', () => {
                setTimeout(() => {
                    const a = document.activeElement;
                    if (a && a.matches && a.matches(rowInputSel)) return;
                    if (chip) chip.classList.remove('show');
                    if (a && a.matches && a.matches('input[id^="cinput"]')) return;
                    if (padName) padName.textContent = '';
                    const opExpr = document.getElementById('opExpr'); if (opExpr) opExpr.textContent = '';
                    const opRes = document.getElementById('opRes'); if (opRes) opRes.textContent = '';
                    const opTare = document.getElementById('opTare'); if (opTare) opTare.textContent = '';
                    if (activeRowEl) { activeRowEl.classList.remove('active-row'); activeRowEl = null; }
                }, 150);
            });
        }
        document.addEventListener('DOMContentLoaded', setupActiveChip);

        // ═══════════ قفل خلايا الإدخال بعد الاعتماد ═══════════
        function cellHasValue(el) {
            const v = (el.value || '').trim();
            return v !== '' && /[1-9]/.test(v); // غير فارغة وفيها رقم غير الصفر
        }
        function lockExprCell(el) { if (!cellHasValue(el)) return; el.readOnly = true; el.classList.add('cell-locked'); }
        function unlockExprCell(el) { el.readOnly = false; el.classList.remove('cell-locked'); el.focus(); try { el.select(); } catch (e) {} }
        function jumpToSearch() {
            // لا تخطف التركيز إذا كنا بتبويب البطاقات — بحث البطاقات هو الهدف هناك
            const cardsTab = document.getElementById('cardsTab');
            if (cardsTab && cardsTab.style.display !== 'none') return;
            const si = document.getElementById('searchInput');
            if (!si) return;
            si.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => {
                const ct = document.getElementById('cardsTab');
                if (ct && ct.style.display !== 'none') return; // تبدّل التبويب أثناء الانتظار
                si.focus(); si.select();
            }, 250);
        }
        // اعتماد الخلية: قفلها إذا فيها قيمة (غير فارغة وغير صفر) ثم الرجوع للبحث
        function commitCell(el) {
            const fromCard = el && el.id && el.id.indexOf('cinput') === 0;
            if (fromCard) {
                const m = el.id.match(/^cinput(\d+)-(\d+)$/);
                if (m) lockCardCell(parseInt(m[1]), parseInt(m[2]));
            } else if (el) lockInput(el);
            const bar = document.getElementById('opBar');
            if (bar) bar.classList.remove('show');
            opBarTarget = null;
            restoreTempInputModes();
            if (fromCard) { const cs = document.getElementById('cardSearchInput'); if (cs) { cs.focus(); try { cs.select(); } catch (e) {} } }
            else jumpToSearch();
        }
        let dblGuard = 0;
        function setupCellLocking() {
            // دبل كليك يفتح الخلية المقفلة
            document.addEventListener('dblclick', e => {
                if (e.target.matches && e.target.matches('input[id^="input"]')) dblGuard = Date.now();
            });
            // كبسة واحدة على خلية مقفلة → انزل للخانة التالية غير المقفلة بنفس الصف
            document.addEventListener('click', e => {
                const el = e.target;
                if (!el.matches || !el.matches('input[id^="input"]') || !el.readOnly) return;
                setTimeout(() => {
                    if (Date.now() - dblGuard < 400) return; // كان دبل كليك
                    if (!el.readOnly) return;
                    const m = el.id.match(/^input(\d+)-(\d+)$/);
                    if (!m) return;
                    const idx = m[2];
                    const pos = NAV_KS.indexOf(parseInt(m[1]));
                    for (let p = pos + 1; p < NAV_KS.length; p++) {
                        const nxt = document.getElementById(`input${NAV_KS[p]}-${idx}`);
                        if (nxt && !nxt.readOnly) { nxt.focus(); return; }
                    }
                    for (const k of ROW_KS) {
                        const nxt = document.getElementById(`input${k}-${idx}`);
                        if (nxt && !nxt.readOnly) { nxt.focus(); return; }
                    }
                }, 320);
            });
        }
        document.addEventListener('DOMContentLoaded', setupCellLocking);

        // ═══════════ زر الرجوع (أندرويد): لا يخرج من الصفحة بالغلط ═══════════
        let backArmed = 0;
        function setupBackTrap() {
            try { history.pushState({ trap: 1 }, '', location.href); } catch (e) { return; }
            window.addEventListener('popstate', () => {
                // ① لو في شيء مفتوح: أغلقه بدل الخروج
                const bar = document.getElementById('opBar');
                if (bar && bar.classList.contains('show')) {
                    bar.classList.remove('show');
                    if (opBarTarget) opBarTarget.blur();
                    opBarTarget = null;
                    history.pushState({ trap: 1 }, '', location.href);
                    return;
                }
                const paste = document.getElementById('pasteSysBox');
                if (paste && paste.style.display !== 'none') {
                    paste.style.display = 'none';
                    history.pushState({ trap: 1 }, '', location.href);
                    return;
                }
                // أي نافذة منبثقة مفتوحة؟
                let modalClosed = false;
                document.querySelectorAll('.modal-overlay').forEach(m => {
                    if (m.classList.contains('show')) { m.classList.remove('show'); modalClosed = true; }
                });
                if (modalClosed) { history.pushState({ trap: 1 }, '', location.href); return; }
                // في تبويب المشتريات؟ ارجع لتبويب الجرد
                const shop = document.getElementById('shopTab');
                if (shop && shop.style.display !== 'none') {
                    switchMainTab('inv');
                    history.pushState({ trap: 1 }, '', location.href);
                    return;
                }
                // ② ما في شيء مفتوح: ضغطة أولى تحذير، الثانية خلال ثانيتين تخرج فعلاً
                if (Date.now() - backArmed < 2000) { history.back(); return; }
                backArmed = Date.now();
                showToast('البيانات محفوظة تلقائياً — اضغط رجوع مرة ثانية للخروج', 'warning');
                history.pushState({ trap: 1 }, '', location.href);
            });
        }
        document.addEventListener('DOMContentLoaded', setupBackTrap);

        // ═══════════ كشف وضع Desktop site على الهاتف ═══════════
        // بهذا الوضع يرسم كروم الصفحة بعرض ~980px فيصغر كل شيء وتظهر فراغات هائلة
        function detectDesktopMode() {
            const isTouch = window.matchMedia('(pointer: coarse)').matches;
            const phoneScreen = Math.min(screen.width, screen.height) < 500;
            const wideLayout = window.innerWidth > 700;
            if (isTouch && phoneScreen && wideLayout && !sessionStorage.getItem('dmHintShown')) {
                try { sessionStorage.setItem('dmHintShown', '1'); } catch (e) {}
                setTimeout(() => showToast('📱 أنت بوضع Desktop site — أطفئه من قائمة كروم (⋮) ليتناسق العرض ويكبر الخط', 'warning'), 800);
            }
        }
        document.addEventListener('DOMContentLoaded', detectDesktopMode);

        // ═══════════ دبل-تاب يدوي (وضع Desktop site يبتلع dblclick ويكبّر الشاشة) ═══════════
        let lastTapEl = null, lastTapT = 0;
        function setupDoubleTap() {
            document.addEventListener('touchend', e => {
                const el = e.target;
                if (!el.matches || !el.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]')) { lastTapEl = null; return; }
                const now = Date.now();
                if (lastTapEl === el && now - lastTapT < 500 && el.readOnly) {
                    e.preventDefault(); // يمنع تكبير الشاشة
                    dblGuard = now;
                    if (el.id.indexOf('batchf-') === 0) unlockFactor(el); else unlockInput(el);
                    lastTapEl = null; lastTapT = 0;
                    return;
                }
                lastTapEl = el; lastTapT = now;
            }, { passive: false });
        }
        document.addEventListener('DOMContentLoaded', setupDoubleTap);

        // ═══════════ دبل-تاب موحّد عبر Pointer Events — لا يتأثر بـtouch-action ولا بفروق dblclick بين المتصفحات ═══════════
        // هذا المسار أشمل من الاثنين أعلاه؛ نبقيه كطبقة حماية إضافية لا تلغي القديم
        let lastPtrEl = null, lastPtrT = 0;
        function setupPointerDoubleTap() {
            if (!window.PointerEvent) return;
            document.addEventListener('pointerup', e => {
                const el = e.target;
                if (!el.matches || !el.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]')) { lastPtrEl = null; return; }
                if (!el.readOnly) { lastPtrEl = null; return; } // الخانات المفتوحة أصلاً لا تحتاج شيئاً
                const now = Date.now();
                if (lastPtrEl === el && now - lastPtrT < 500) {
                    dblGuard = now;
                    if (el.id.indexOf('batchf-') === 0) unlockFactor(el); else unlockInput(el);
                    lastPtrEl = null; lastPtrT = 0;
                    return;
                }
                lastPtrEl = el; lastPtrT = now;
            });
        }
        document.addEventListener('DOMContentLoaded', setupPointerDoubleTap);

        // كيبورد فيزيائي: كبستان سريعتان على مفتاح "0" فوق خانة مقفلة → فتح
        let lastZeroKey = 0;
        document.addEventListener('keydown', e => {
            if (e.key !== '0') return;
            const el = document.activeElement;
            if (!el || !el.matches || !el.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]')) return;
            if (!el.readOnly) return;
            const now = Date.now();
            if (now - lastZeroKey < 500) {
                lastZeroKey = 0;
                const cm = el.id.match(/^cinput(\d+)-(\d+)$/);
                if (cm) unlockCardCell(parseInt(cm[1]), parseInt(cm[2]));
                else if (el.id.indexOf('batchf-') === 0) unlockFactor(el);
                else unlockInput(el);
            } else lastZeroKey = now;
        });

        // ═══════════ فتح اللوحة يدوياً لخانة محددة (يعمل حتى لو مفتاح اللوحة مطفي) ═══════════
        // الخانة اللي عم تكتب فيها لازم تضل ظاهرة فوق اللوحة (جدول أو بطاقة)، مش مخفية وراها
        let revealTimer = null;
        function revealAbovePad(el) {
            clearTimeout(revealTimer);
            revealTimer = setTimeout(() => {
                const bar = document.getElementById('opBar');
                if (opBarTarget !== el || !bar.classList.contains('show') || bar.classList.contains('anchored')) return;
                const rect = x => x.getBoundingClientRect();
                const pageBy = y => window.scrollBy({ top: y, behavior: 'instant' });
                // مكان اللوحة النهائي (هي لسا عم تطلع بحركة، فمكانها الحالي مش المعتمد)
                const barTop = window.innerHeight - parseFloat(getComputedStyle(bar).bottom) - bar.offsetHeight;
                document.body.style.paddingBottom = (window.innerHeight - barTop + 20) + 'px'; // مساحة عشان الصفحة تقدر تطلع
                const limit = barTop - 12;
                const box = el.closest('.table-container');
                if (box) {
                    const head = box.querySelector('thead');
                    // عنوان القسم لازق تحت الترويسة، فهو كمان بياخد من المساحة
                    const sec = box.querySelector('tr.section-row:not(.hidden) td');
                    const topH = head.offsetHeight + (sec ? sec.offsetHeight : 0);
                    // الصفحة: ترويسة الجدول + صف على الأقل فوق اللوحة
                    const room = rect(box).top + topH + el.offsetHeight + 30 - limit;
                    if (room > 0) pageBy(room);
                    // الجدول: الخانة بنص المسافة بين الترويسة واللوحة
                    const mid = (Math.max(rect(head).top + topH, 0) + limit) / 2;
                    box.scrollTop += rect(el).top + el.offsetHeight / 2 - mid;
                    // وبالعرض: مش ورا الأعمدة الثابتة (الاسم والفرق)
                    const pins = [...el.closest('tr').querySelectorAll('.col-pinned, .col-pinned2')].filter(p => getComputedStyle(p).position === 'sticky');
                    const edge = Math.min(rect(box).right, ...pins.map(p => rect(p).left)) - 8;
                    if (rect(el).right > edge) box.scrollLeft += rect(el).right - edge;
                    else if (rect(el).left < rect(box).left + 8) box.scrollLeft += rect(el).left - rect(box).left - 8;
                }
                if (rect(el).bottom > limit) pageBy(rect(el).bottom - limit);
            }, 130);
        }
        document.addEventListener('DOMContentLoaded', () => {
            const bar = document.getElementById('opBar');
            if (bar) new MutationObserver(() => {
                const open = bar.classList.contains('show') && !bar.classList.contains('anchored');
                document.body.classList.toggle('pad-open', open);
                if (!open) document.body.style.paddingBottom = '';
            }).observe(bar, { attributes: true, attributeFilter: ['class'] });
            // لو اللوحة طولت (معادلة طويلة نزلت سطر) الخانة بتضل فوقها
            if (bar && typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (opBarTarget) revealAbovePad(opBarTarget); }).observe(bar);
        });
        function openPadFor(el) {
            if (!el) return;
            const bar = document.getElementById('opBar');
            if (!bar) return;
            opBarTarget = el;
            const desktop = (typeof useAnchoredPad === 'function') && useAnchoredPad();
            bar.classList.toggle('anchored', desktop);
            bar.classList.toggle('card-compact', el.id.indexOf('cinput') === 0);
            bar.classList.add('show');
            // لو كيبورد الهاتف كان سيفتح (المفتاح مطفي): نمنعه مؤقتاً لهذه الخانة
            if (el.getAttribute('inputmode') !== 'none') {
                el.dataset.tempNone = '1';
                el.setAttribute('inputmode', 'none');
                el.blur();
            }
            try { el.focus(); } catch (e) {}
            // الفك بعد رقصة الكيبورد — لأن blur فوق قد يعيد قفل خانة المعامل تلقائياً
            if (el.readOnly) {
                el.readOnly = false;
                if (el.id.indexOf('batchf-') === 0) el.classList.add('unlocked');
                else { el.classList.remove('cell-locked'); el.style.background = ''; el.style.cursor = ''; }
                try { el.select(); } catch (e) {}
            }
            if (desktop) {
                if (typeof positionOpBarUnder === 'function') positionOpBarUnder(el);
            } else {
                clearAnchorInline(bar);
                revealAbovePad(el);
            }
            const r = el.closest('tr[data-index]');
            if (r && typeof renderLive === 'function') renderLive(parseInt(r.dataset.index), el);
        }
        // زر طرد/حبة: يعتمد الخانة الحالية (مثل إنتر) ثم يقفز لأول خانة فارغة أو صفر بالمجموعة المطلوبة بنفس الصف
        // طرد = الخانات 1-4 (تُضرب بحجم الطرد) ، حبة = الخانات 5-8
        function goToGroupCell(startN) {
            const ks = startN === 1 ? PKG_KS : UNIT_KS;
            const cur = opBarTarget;
            if (!cur) return;
            // داخل بطاقة: تنقّل بين مرايا cinput لنفس الصنف
            if (cur.id.indexOf('cinput') === 0) {
                const m = cur.id.match(/^cinput(\d+)-(\d+)$/);
                if (!m) return;
                const idx = m[2];
                if (!cur.readOnly && typeof cellHasValue === 'function' && cellHasValue(cur)) lockCardCell(parseInt(m[1]), parseInt(idx));
                let t = null;
                for (const k of ks) {
                    const el = document.getElementById(`cinput${k}-${idx}`);
                    if (el && !el.readOnly && !cellHasValue(el)) { t = el; break; }
                }
                if (!t) for (const k of ks) {
                    const el = document.getElementById(`cinput${k}-${idx}`);
                    if (el && !el.readOnly) { t = el; break; }
                }
                if (t) openPadFor(t);
                return;
            }
            const row = cur.closest('tr[data-index]');
            if (!row) return;
            const idx = row.dataset.index;
            if (cur.id.indexOf('input') === 0) lockInput(cur); // مثل إنتر: يقفل إن كانت فيها قيمة
            let target = null;
            for (const k of ks) {
                const el = document.getElementById(`input${k}-${idx}`);
                if (el && !el.readOnly && !cellHasValue(el)) { target = el; break; } // فارغة أو صفر
            }
            if (!target) {
                for (const k of ks) {
                    const el = document.getElementById(`input${k}-${idx}`);
                    if (el && !el.readOnly) { target = el; break; } // وإلا أول غير مقفلة
                }
            }
            if (!target) {
                const live = document.querySelector('#opBar .op-live');
                if (live) { live.classList.remove('flash'); void live.offsetWidth; live.classList.add('flash'); }
                return;
            }
            openPadFor(target);
        }

        function restoreTempInputModes() {
            document.querySelectorAll('input[data-temp-none]').forEach(el => {
                el.setAttribute('inputmode', 'decimal');
                delete el.dataset.tempNone;
            });
        }
        // بعد فتح قفل خانة بالدبل كليك: افتح اللوحة تلقائياً إن كانت مفعّلة
        function maybeOpenPadAfterUnlock(el) {
            if (typeof numpadEnabled === 'function' && numpadEnabled()) setTimeout(() => openPadFor(el), 30);
            else if (typeof updateFab === 'function') setTimeout(updateFab, 30);
        }

        // ═══════════ الزر العائم 🔢: يفتح اللوحة للخانة النشطة بأي حالة ═══════════
        let lastRowInput = null;
        function updateFab() {
            const fab = document.getElementById('padFab');
            const bar = document.getElementById('opBar');
            if (!fab || !bar) return;
            const a = document.activeElement;
            const activeIsRow = a && a.matches && a.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]');
            fab.classList.toggle('show', !!activeIsRow && !bar.classList.contains('show'));
        }
        function setupPadFab() {
            const fab = document.getElementById('padFab');
            const bar = document.getElementById('opBar');
            if (!fab || !bar) return;
            document.addEventListener('focusin', e => {
                if (e.target.matches && e.target.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]')) lastRowInput = e.target;
                updateFab();
            });
            document.addEventListener('focusout', () => setTimeout(updateFab, 160));
            new MutationObserver(updateFab).observe(bar, { attributes: true, attributeFilter: ['class'] });
            const open = ev => { ev.preventDefault(); if (lastRowInput) openPadFor(lastRowInput); };
            fab.addEventListener('mousedown', open);
            fab.addEventListener('touchstart', open, { passive: false });
        }
        document.addEventListener('DOMContentLoaded', setupPadFab);

        // صفوف الأقسام تلتصق تماماً تحت ترويسة الجدول مهما كان ارتفاعها الفعلي
        function updateSectionStickyOffset() {
            const th = document.querySelector('#inventoryTable thead');
            if (!th) return;
            const h = th.offsetHeight || 41;
            document.querySelectorAll('tr.section-row td').forEach(td => { td.style.top = h + 'px'; });
        }
        document.addEventListener('DOMContentLoaded', () => setTimeout(() => { applyColumnLayout(); updateSectionStickyOffset(); }, 100));
        window.addEventListener('resize', updateSectionStickyOffset);


        // ═══════════ ترتيب وتثبيت الأعمدة (غير الإدخالية) ═══════════
        const COL_LS_KEY = 'colLayout_v3';
        const COL_DEFAULT = { order: ['name', 'diff', 'result', 'batch', 'min', 'pkg'], pinned: 'name', hidden: [] };
        const COL_LABELS = { name: 'اسم المادة', result: 'الناتج', batch: 'باتش /1000', diff: 'الفرق', min: 'الحد الأدنى', pkg: 'حجم الطرد' };
        function validColLayout(c) {
            return c && Array.isArray(c.order) && c.order.length === 6 && COL_DEFAULT.order.every(k => c.order.includes(k));
        }
        function loadColLayout() {
            try {
                const c = JSON.parse(localStorage.getItem(COL_LS_KEY));
                if (validColLayout(c)) return c;
                // ترحيل مرة وحدة من v2: نحافظ على ترتيب المستخدم، بس الفرق بيصير مباشرة بعد العمود المثبت وظاهر
                const old = JSON.parse(localStorage.getItem('colLayout_v2'));
                if (validColLayout(old)) {
                    if (old.pinned !== 'diff') old.order = [old.pinned, 'diff', ...old.order.filter(k => k !== old.pinned && k !== 'diff')];
                    old.hidden = (old.hidden || []).filter(k => k !== 'diff');
                    try { localStorage.setItem(COL_LS_KEY, JSON.stringify(old)); } catch (e) {}
                    return old;
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(COL_DEFAULT));
        }
        let colLayout = loadColLayout();
        function saveColLayout() { try { localStorage.setItem(COL_LS_KEY, JSON.stringify(colLayout)); } catch (e) {} }
        function applyColumnLayout() {
            // العمود المثبت دائماً أول واحد
            const order = [colLayout.pinned, ...colLayout.order.filter(k => k !== colLayout.pinned)];
            const applyRow = (tr) => {
                const tagged = {};
                tr.querySelectorAll(':scope > [data-col]').forEach(c => { tagged[c.dataset.col] = c; });
                if (!tagged.name) return;
                // نقطة الإرجاع: أول خلية غير موسومة (خانات الإدخال)
                const cells = [...tr.children];
                const anchor = cells.find(c => !c.dataset.col) || null;
                order.forEach(k => { if (tagged[k]) tr.insertBefore(tagged[k], anchor); });
                Object.values(tagged).forEach(c => { c.classList.remove('col-pinned', 'col-pinned2', 'col-hidden'); });
                if (tagged[colLayout.pinned]) tagged[colLayout.pinned].classList.add('col-pinned');
                if (pin2 && tagged[pin2]) tagged[pin2].classList.add('col-pinned2');
                (colLayout.hidden || []).forEach(k => { if (tagged[k] && k !== colLayout.pinned) tagged[k].classList.add('col-hidden'); });
            };
            // عمود الفرق بيضل ثابت كمان لما يكون مباشرة بعد العمود المثبت
            const pin2 = (order[1] === 'diff' && !(colLayout.hidden || []).includes('diff')) ? 'diff' : null;
            const headRow = document.querySelector('#inventoryTable thead tr');
            if (headRow) applyRow(headRow);
            document.querySelectorAll('#tableBody tr[data-index]').forEach(applyRow);
            updatePin2Offset();
        }
        // العمود الثابت التاني لازم يلزق على يسار الأول بالضبط — بنقيس عرض الأول ونحطه كإزاحة
        function updatePin2Offset() {
            const table = document.getElementById('inventoryTable');
            const th = table && table.querySelector('thead th.col-pinned');
            if (!th) return;
            table.style.setProperty('--pin1-w', th.getBoundingClientRect().width + 'px');
            if (!updatePin2Offset.observed && typeof ResizeObserver !== 'undefined') {
                updatePin2Offset.observed = true;
                new ResizeObserver(() => {
                    const cur = table.querySelector('thead th.col-pinned');
                    if (cur) table.style.setProperty('--pin1-w', cur.getBoundingClientRect().width + 'px');
                }).observe(table);
            }
        }
        // ═══════════ 📭 المواد اللي لسا ما اتعد إطلاقاً ═══════════
        // "لم تُعد" = الخانات الثمانية كلها فارغة تماماً (حتى صفر مقصود يُعتبر عدّ فعلي، فلا يظهر هون)
        function isItemUncounted(idx) {
            for (const k of ALL_KS) {
                const el = document.getElementById(`input${k}-${idx}`);
                if (el && String(el.value || '').trim() !== '') return false;
            }
            return true;
        }
        function getUncountedItems() {
            const list = [];
            inventoryData.forEach((it, i) => { if (isItemUncounted(i)) list.push({ it, i }); });
            return list;
        }
        function openUncountedModal() {
            const list = getUncountedItems();
            document.getElementById('uncountedTitle').textContent = `📭 لسا ما اتعد (${list.length} من ${inventoryData.length})`;
            const box = document.getElementById('uncountedList');
            box.innerHTML = list.length
                ? list.map(({ it, i }) => `<div class="uncounted-row" onclick="jumpToUncountedItem(${i})"><span>${it.name}</span><span class="uncounted-sku">${it.sku}</span></div>`).join('')
                : '<div class="bc-empty">🎉 كل المواد اتعدّت</div>';
            document.getElementById('uncountedModal').classList.add('show');
        }
        function closeUncountedModal() { document.getElementById('uncountedModal').classList.remove('show'); }
        function jumpToUncountedItem(idx) {
            closeUncountedModal();
            const item = inventoryData[idx];
            switchMainTab('inv');
            const si = document.getElementById('searchInput');
            if (si) {
                si.value = item.name;
                si.dispatchEvent(new Event('input'));
            }
            setTimeout(() => {
                const row = document.querySelector(`#tableBody tr[data-index="${idx}"]`);
                if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('highlighted'); }
            }, 100);
        }
        function openColModal() {
            const m = document.getElementById('colModal');
            renderColModal();
            m.classList.add('show');
        }
        function closeColModal() { document.getElementById('colModal').classList.remove('show'); }
        function renderColModal() {
            const list = document.getElementById('colList');
            list.innerHTML = colLayout.order.map((k, i) => `
                <div class="col-row">
                    <label class="col-pin" title="العمود المثبت (يصير أول عمود ومجمّداً)"><input type="radio" name="pinCol" value="${k}" ${colLayout.pinned === k ? 'checked' : ''} onchange="colLayout.pinned=this.value"> 📌</label>
                    <label class="col-show" title="إظهار/إخفاء العمود"><input type="checkbox" ${(colLayout.hidden||[]).includes(k) ? '' : 'checked'} ${colLayout.pinned === k ? 'disabled' : ''} onchange="toggleColHidden('${k}', this.checked)"> 👁</label>
                    <span class="col-name">${COL_LABELS[k]}</span>
                    <span class="col-arrows">
                        <button onclick="moveCol(${i},-1)" ${i === 0 ? 'disabled' : ''}>\u25B2</button>
                        <button onclick="moveCol(${i},1)" ${i === colLayout.order.length - 1 ? 'disabled' : ''}>\u25BC</button>
                    </span>
                </div>`).join('');
        }
        function toggleColHidden(k, visible) {
            if (!Array.isArray(colLayout.hidden)) colLayout.hidden = [];
            if (visible) colLayout.hidden = colLayout.hidden.filter(x => x !== k);
            else if (!colLayout.hidden.includes(k)) colLayout.hidden.push(k);
        }
        function moveCol(i, d) {
            const j = i + d;
            if (j < 0 || j >= colLayout.order.length) return;
            [colLayout.order[i], colLayout.order[j]] = [colLayout.order[j], colLayout.order[i]];
            renderColModal();
        }
        function applyColsAndClose() { saveColLayout(); applyColumnLayout(); closeColModal(); showToast('تم تطبيق ترتيب الأعمدة', 'success'); }
        function resetColLayout() { colLayout = JSON.parse(JSON.stringify(COL_DEFAULT)); saveColLayout(); renderColModal(); applyColumnLayout(); showToast('رجع الترتيب الافتراضي: اسم المادة أولاً ومثبتاً', 'success'); }


        // ═══════════ ماسح الباركود: طرد وحبة، بحث أو إضافة مباشرة ═══════════
        const BARCODE_LS_KEY = 'barcodeMap_' + (window.BRANCH_ID || 'gardens') + '_v1';
        function loadBarcodeMap() {
            try { return JSON.parse(localStorage.getItem(BARCODE_LS_KEY)) || {}; }
            catch (e) { return {}; }
        }
        let barcodeMap = loadBarcodeMap();
        function saveBarcodeMap() { try { localStorage.setItem(BARCODE_LS_KEY, JSON.stringify(barcodeMap)); } catch (e) {} }
        // يدمج باركودات معرَّفة مسبقاً بـ data.js (pkgBarcode/unitBarcode) داخل كل صنف —
        // لا تُكتب فوق أي ربط يدوي محفوظ مسبقاً بنفس الكود، ويُعاد تشغيلها بعد أي تعديل على data.js
        function mergeStaticBarcodesFromData() {
            let added = 0;
            inventoryData.forEach(item => {
                if (item.pkgBarcode && !barcodeMap[item.pkgBarcode]) { barcodeMap[item.pkgBarcode] = { sku: item.sku, type: 'pkg' }; added++; }
                if (item.unitBarcode && !barcodeMap[item.unitBarcode]) { barcodeMap[item.unitBarcode] = { sku: item.sku, type: 'unit' }; added++; }
            });
            if (added) saveBarcodeMap();
        }
        mergeStaticBarcodesFromData();
        function findByBarcode(code) {
            const m = barcodeMap[code];
            if (!m) return null;
            const idx = inventoryData.findIndex(x => x.sku === m.sku);
            if (idx < 0) return null;
            return { index: idx, type: m.type };
        }
        function assignBarcode(code, index, type) {
            barcodeMap[code] = { sku: inventoryData[index].sku, type };
            saveBarcodeMap();
        }

        let scannerMode = null;      // 'search' | 'add'
        let scannerStream = null;
        let scannerDetector = null;
        let scannerLoopId = null;
        let lastScannedCode = null, lastScanTime = 0;

        function openScanner(mode) {
            scannerMode = mode;
            document.getElementById('scanTitle').textContent = mode === 'add' ? '➕ مسح وإضافة مباشرة' : '📷 مسح للبحث';
            document.getElementById('scanModal').classList.add('show');
            resetScanPanels();
            startCamera();
        }
        function closeScanner() {
            document.getElementById('scanModal').classList.remove('show');
            stopCamera();
        }
        function stopCamera() {
            if (scannerLoopId) cancelAnimationFrame(scannerLoopId);
            scannerLoopId = null;
            if (scannerStream) { scannerStream.getTracks().forEach(t => t.stop()); scannerStream = null; }
        }
        async function startCamera() {
            const statusEl = document.getElementById('scanStatus');
            document.getElementById('scanManualBox').style.display = 'none';
            if (!('BarcodeDetector' in window)) {
                statusEl.textContent = '⚠️ متصفحك لا يدعم قراءة الباركود بالكاميرا (جرّب Chrome) — استخدم الإدخال اليدوي تحت';
                document.getElementById('scanManualBox').style.display = '';
                return;
            }
            try {
                scannerDetector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'] });
                scannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                const video = document.getElementById('scanVideo');
                video.srcObject = scannerStream;
                await video.play();
                statusEl.textContent = 'وجّه الكاميرا نحو الباركود...';
                scanLoop();
            } catch (e) {
                statusEl.textContent = '⚠️ تعذر فتح الكاميرا (' + e.message + ') — استخدم الإدخال اليدوي تحت';
                document.getElementById('scanManualBox').style.display = '';
            }
        }
        async function scanLoop() {
            const video = document.getElementById('scanVideo');
            try {
                const codes = await scannerDetector.detect(video);
                if (codes && codes.length) {
                    const code = codes[0].rawValue;
                    const now = Date.now();
                    if (code !== lastScannedCode || now - lastScanTime > 1500) {
                        lastScannedCode = code; lastScanTime = now;
                        handleScannedCode(code);
                    }
                }
            } catch (e) {}
            scannerLoopId = requestAnimationFrame(scanLoop);
        }
        function manualScanSubmit() {
            const el = document.getElementById('scanManualInput');
            const v = el.value.trim();
            if (!v) return;
            el.value = '';
            handleScannedCode(v);
        }
        function handleScannedCode(code) {
            const found = findByBarcode(code);
            if (!found) { showScanNoMatch(code); return; }
            if (scannerMode === 'add') doDirectAdd(found.index, found.type);
            else showScanMatch(found.index, found.type);
        }
        function showScanMatch(index, type) {
            const item = inventoryData[index];
            const panel = document.getElementById('scanMatchPanel');
            panel.style.display = '';
            document.getElementById('scanNoMatchPanel').style.display = 'none';
            document.getElementById('scanMatchName').textContent = item.name + ' (' + item.sku + ')';
            document.getElementById('scanMatchType').textContent = type === 'pkg' ? '📦 باركود الطرد' : '🔢 باركود الحبة';
            document.getElementById('scanCount').value = 1;
            panel.dataset.index = index;
            panel.dataset.type = type;
        }
        function groupFirstAvailable(index, type) {
            const ks = type === 'pkg' ? PKG_KS : UNIT_KS;
            let target = null;
            for (const k of ks) {
                const el = document.getElementById(`input${k}-${index}`);
                if (el && !el.readOnly && !cellHasValue(el)) { target = el; break; }
            }
            if (!target) {
                for (const k of ks) {
                    const el = document.getElementById(`input${k}-${index}`);
                    if (el && !el.readOnly) { target = el; break; }
                }
            }
            return target;
        }
        function scanJumpToItem() {
            const panel = document.getElementById('scanMatchPanel');
            const index = parseInt(panel.dataset.index), type = panel.dataset.type;
            const target = groupFirstAvailable(index, type);
            closeScanner();
            if (target) {
                try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
                setTimeout(() => openPadFor(target), 300);
            }
        }
        function scanAddCount() {
            const panel = document.getElementById('scanMatchPanel');
            const index = parseInt(panel.dataset.index), type = panel.dataset.type;
            const count = parseFloat(document.getElementById('scanCount').value) || 0;
            addToGroup(index, type, count);
            showToast('✅ أُضيف ' + count + ' لـ ' + inventoryData[index].name, 'success');
            resetScanPanels();
        }
        function doDirectAdd(index, type) {
            addToGroup(index, type, 1);
            showToast('✅ +1: ' + inventoryData[index].name, 'success');
            if (navigator.vibrate) navigator.vibrate([15, 40, 15]);
        }
        function addToGroup(index, type, amount) {
            const target = groupFirstAvailable(index, type);
            if (!target) return;
            const cur = target.value.trim();
            target.value = cur ? (cur + '+' + amount) : String(amount);
            onExprInput(target, index);
        }
        function showScanNoMatch(code) {
            document.getElementById('scanMatchPanel').style.display = 'none';
            const p = document.getElementById('scanNoMatchPanel');
            p.style.display = '';
            document.getElementById('scanNoMatchCode').textContent = code;
            document.getElementById('scanAssignResults').innerHTML = '';
            document.getElementById('scanAssignSearch').value = '';
            p.dataset.code = code;
        }
        function scanAssignSearchInput() {
            const q = normalizeSearch(document.getElementById('scanAssignSearch').value.trim());
            const results = document.getElementById('scanAssignResults');
            if (!q) { results.innerHTML = ''; return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                .slice(0, 6);
            results.innerHTML = matches.length
                ? matches.map(({ it, i }) => `<div class="scan-result-row"><span>${it.name} (${it.sku})</span><span class="scan-result-btns"><button onclick="confirmAssign(${i},'pkg')">📦 طرد</button><button onclick="confirmAssign(${i},'unit')">🔢 حبة</button></span></div>`).join('')
                : '<div class="scan-no-res">لا نتائج</div>';
        }
        function confirmAssign(index, type) {
            const code = document.getElementById('scanNoMatchPanel').dataset.code;
            assignBarcode(code, index, type);
            showToast('🔗 تم ربط الباركود بـ ' + inventoryData[index].name + ' (' + (type === 'pkg' ? 'طرد' : 'حبة') + ')', 'success');
            resetScanPanels();
        }
        function resetScanPanels() {
            document.getElementById('scanMatchPanel').style.display = 'none';
            document.getElementById('scanNoMatchPanel').style.display = 'none';
            document.getElementById('scanStatus').textContent = 'جاري تشغيل الكاميرا...';
        }


        // ═══════════ إدارة الباركودات يدوياً — تخزين مستقل + بحث مفلتر + تصدير/استيراد خاص ═══════════
        let bcSelectedIndex = null;
        function openBarcodeManager() {
            document.getElementById('bcModal').classList.add('show');
            bcClearSelection();
            renderBcList();
        }
        function closeBarcodeManager() { document.getElementById('bcModal').classList.remove('show'); }
        function bcSearchInput() {
            const q = normalizeSearch(document.getElementById('bcSearchInput').value.trim());
            const results = document.getElementById('bcSearchResults');
            if (!q) { results.innerHTML = ''; return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                .slice(0, 8);
            results.innerHTML = matches.length
                ? matches.map(({ it, i }) => `<div class="bc-search-row" onclick="bcSelectItem(${i})"><span>${it.name}</span><span style="color:#90a4ae">${it.sku}</span></div>`).join('')
                : '<div class="bc-empty">لا نتائج</div>';
        }
        function bcSelectItem(index) {
            bcSelectedIndex = index;
            document.getElementById('bcAddSection').style.display = 'none';
            const sel = document.getElementById('bcSelected');
            sel.style.display = 'flex';
            document.getElementById('bcSelectedName').textContent = inventoryData[index].name + ' (' + inventoryData[index].sku + ')';
            document.getElementById('bcFormRow').style.display = 'flex';
            document.getElementById('bcCodeInput').value = '';
            document.getElementById('bcCodeInput').focus();
        }
        function bcClearSelection() {
            bcSelectedIndex = null;
            document.getElementById('bcAddSection').style.display = '';
            document.getElementById('bcSelected').style.display = 'none';
            document.getElementById('bcFormRow').style.display = 'none';
            document.getElementById('bcSearchInput').value = '';
            document.getElementById('bcSearchResults').innerHTML = '';
        }
        // يبحث عن كود محفوظ مسبقاً لنفس الصنف ونفس النوع (طرد/حبة)
        function findExistingCodeForItem(sku, type) {
            return Object.keys(barcodeMap).find(c => barcodeMap[c].sku === sku && barcodeMap[c].type === type) || null;
        }
        function bcSaveMapping() {
            if (bcSelectedIndex === null) { showToast('اختر الصنف أولاً', 'error'); return; }
            const code = document.getElementById('bcCodeInput').value.trim();
            if (!code) { showToast('اكتب الباركود أولاً', 'error'); return; }
            const type = document.getElementById('bcTypeSelect').value;
            const item = inventoryData[bcSelectedIndex];
            const typeLabel = type === 'pkg' ? 'طرد' : 'حبة';

            const existingCode = findExistingCodeForItem(item.sku, type);
            if (existingCode && existingCode !== code) {
                if (!confirm('الصنف "' + item.name + '" له باركود ' + typeLabel + ' محفوظ مسبقاً: ' + existingCode + '\n\nهل تريد استبداله بالكود الجديد ' + code + '؟')) return;
                delete barcodeMap[existingCode];
            }
            const collision = barcodeMap[code];
            if (collision && collision.sku !== item.sku) {
                const otherIdx = inventoryData.findIndex(x => x.sku === collision.sku);
                const otherName = otherIdx >= 0 ? inventoryData[otherIdx].name : collision.sku;
                if (!confirm('هذا الباركود (' + code + ') مستخدم حالياً لصنف آخر: "' + otherName + '"\n\nهل تريد نقله ليصير خاصاً بـ "' + item.name + '"؟')) return;
            }
            assignBarcode(code, bcSelectedIndex, type);
            showToast('✅ حُفظ: ' + item.name + ' (' + typeLabel + ')', 'success');
            document.getElementById('bcCodeInput').value = '';
            document.getElementById('bcCodeInput').focus();
            renderBcList();
        }
        function renderBcList() {
            const list = document.getElementById('bcList');
            const codes = Object.keys(barcodeMap);
            document.getElementById('bcCount').textContent = codes.length;
            if (!codes.length) { list.innerHTML = '<div class="bc-empty">لا توجد باركودات محفوظة بعد</div>'; return; }
            list.innerHTML = codes.map(code => {
                const m = barcodeMap[code];
                const idx = inventoryData.findIndex(x => x.sku === m.sku);
                const name = idx >= 0 ? inventoryData[idx].name : '(صنف محذوف: ' + m.sku + ')';
                return `<div class="bc-row"><span class="bc-code">${code}</span><span class="bc-item"><span class="bc-type-badge ${m.type}">${m.type === 'pkg' ? '📦' : '🔢'}</span>${name}</span><button class="bc-del" onclick="bcDeleteMapping('${code}')">🗑</button></div>`;
            }).join('');
        }
        function bcDeleteMapping(code) {
            delete barcodeMap[code];
            saveBarcodeMap();
            renderBcList();
            showToast('تم حذف الباركود', 'success');
        }
        function bcExport() {
            const payload = { __app: 'barcode_backup', __branch: (window.BRANCH_ID || 'gardens'), __when: new Date().toISOString(), map: barcodeMap };
            const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
            const blob = new Blob(['\uFEFF' + JSON.stringify(payload, null, 2)], { type: 'text/plain;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'barcodes_' + (window.BRANCH_ID || 'gardens') + '_' + stamp + '.txt';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            showToast('تم تنزيل ملف الباركودات', 'success');
        }
        function bcImportFile(inputEl) {
            const file = inputEl.files[0];
            inputEl.value = '';
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    const txt = decodeSysBuffer(e.target.result);
                    if (txt === '__XLSX__') throw new Error('هذا ليس ملف باركودات صالحاً');
                    const parsed = JSON.parse(String(txt).replace(/^\uFEFF/, ''));
                    // يقبل ملف تصدير الباركود المخصص، أو ملف النسخة الاحتياطية الكامل (يستخرج منه فقط مفتاح الباركود)
                    let incoming = null;
                    if (parsed && parsed.map && typeof parsed.map === 'object') incoming = parsed.map;
                    else if (parsed && parsed.keys && parsed.keys[BARCODE_LS_KEY]) incoming = JSON.parse(parsed.keys[BARCODE_LS_KEY]);
                    else if (parsed && typeof parsed === 'object') incoming = parsed;
                    if (!incoming || !Object.keys(incoming).length) throw new Error('لا توجد باركودات صالحة بالملف');
                    const n = Object.keys(incoming).length;
                    if (!confirm('سيُضاف/يُحدَّث ' + n + ' باركود لقائمتك الحالية. متابعة؟')) return;
                    Object.assign(barcodeMap, incoming);
                    saveBarcodeMap();
                    renderBcList();
                    showToast('تم استيراد ' + n + ' باركود', 'success');
                } catch (err) { showToast('فشل الاستيراد: ' + err.message, 'error'); }
            };
            reader.onerror = () => showToast('تعذر قراءة الملف', 'error');
            reader.readAsArrayBuffer(file);
        }


        // ═══════════ 🎤 البحث الصوتي (Web Speech API — كروم) ═══════════
        let recActive = null;
        const VOICE_LANGS = ['ar-JO', 'ar-SA', 'ar'];
        // لما المتصفح نفسه ما بيقدر يسمع: مايك الكيبورد بيشتغل بكل التلفونات، فمنجهّز الخانة إله
        function voiceFallback(target, why) {
            showToast(why + ' — اكبس مايك الكيبورد 🎤 واحكي', 'warning');
            target.focus();
        }
        function startVoiceSearch(langIdx = 0) {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            const btns = document.querySelectorAll('.mic-btn');
            const cardsVisible = document.getElementById('cardsTab').style.display !== 'none';
            const target = document.getElementById(cardsVisible ? 'cardSearchInput' : 'searchInput');
            if (recActive) { try { recActive.stop(); } catch (e) {} return; }
            if (!SR || !window.isSecureContext) { voiceFallback(target, 'هالمتصفح ما بيدعم البحث الصوتي'); return; }
            const rec = new SR();
            rec.lang = VOICE_LANGS[langIdx];
            // النتائج المؤقتة ضرورية على الموبايل: في أجهزة بتسكّر التسجيل بدون ما تبعت نتيجة "نهائية"
            rec.interimResults = true;
            rec.continuous = false;
            rec.maxAlternatives = 1;
            let heard = '', failed = false;
            const finish = () => {
                if (recActive !== rec) return;
                recActive = null;
                clearTimeout(idle);
                btns.forEach(b => b.classList.remove('listening'));
                if (!heard && !failed) showToast('ما سمعت شي — قرّب التلفون وجرّب مرة ثانية', 'warning');
            };
            const idle = setTimeout(() => { if (!heard && recActive === rec) { try { rec.abort(); } catch (e) {} finish(); } }, 12000);
            rec.onresult = ev => {
                // بدون علامات ترقيم: بعض الأجهزة بتضيف نقطة بالآخر فما بيطلع ولا صنف
                const text = ev.results[ev.results.length - 1][0].transcript.replace(/[.,،؛؟?!]/g, ' ').replace(/\s+/g, ' ').trim();
                if (!text) return;
                heard = text;
                target.value = text;
                target.dispatchEvent(new Event('input'));
            };
            rec.onend = finish;
            rec.onerror = ev => {
                if (ev.error === 'no-speech' || ev.error === 'aborted') return; // onend بيكمّل
                failed = true;
                finish();
                if (ev.error === 'language-not-supported' && VOICE_LANGS[langIdx + 1]) startVoiceSearch(langIdx + 1);
                else if (ev.error === 'not-allowed') voiceFallback(target, 'المايك محجوب — اسمح به من القفل جنب العنوان');
                else if (ev.error === 'audio-capture') voiceFallback(target, 'المايك مشغول أو مش موجود');
                else if (ev.error === 'network') voiceFallback(target, 'خدمة الصوت مش واصلة');
                else voiceFallback(target, 'البحث الصوتي مش شغّال بهالمتصفح');
            };
            recActive = rec;
            btns.forEach(b => b.classList.add('listening'));
            try { rec.start(); showToast('🎤 تكلم الآن...', 'success'); }
            catch (e) { failed = true; finish(); voiceFallback(target, 'البحث الصوتي ما اشتغل'); }
        }
        // منع قائمة الضغط الطويل (تحميل الصفحة/تحديد) على أزرار المايك
        document.addEventListener('contextmenu', e => {
            if (e.target.closest && e.target.closest('.mic-btn')) e.preventDefault();
        });

        // ═══════════ 🗂️ تبويب البطاقات — مرايا متزامنة مع محرك الجدول نفسه ═══════════
        let cardIdx = null;
        // كبسة وحدة: تمسح البحث وتحط المؤشر فيه مباشرة (جاهز لصنف جديد)
        function cardSearchClear() {
            const ci = document.getElementById('cardSearchInput');
            if (!ci) return;
            ci.value = '';
            ci.readOnly = false;
            cardSearchLive();
            const bar = document.getElementById('opBar');
            if (bar) bar.classList.remove('show');
            opBarTarget = null;
            if (typeof restoreTempInputModes === 'function') restoreTempInputModes();
            ci.focus();
        }
        function cardSearchEnter(e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const results = document.querySelectorAll('#cardSearchResults .csr-row');
            if (!results.length) return;
            const m = results[0].getAttribute('onclick').match(/openItemCard\((\d+)\)/);
            if (m) openItemCard(parseInt(m[1]), true); // true = اقفز لأول خلية فاضية بعد الفتح
        }
        function cardSearchLive() {
            if (cardViewMode === 'grid') { buildGridView(document.getElementById('cardSearchInput').value); return; }
            const q = normalizeSearch(document.getElementById('cardSearchInput').value.trim());
            const res = document.getElementById('cardSearchResults');
            document.getElementById('itemCard').style.display = 'none';
            cardIdx = null;
            if (!q) { res.innerHTML = ''; return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                .slice(0, 8);
            res.innerHTML = matches.length
                ? matches.map(({ it, i }) => `<div class="csr-row" onclick="openItemCard(${i})"><span>${it.name}</span><span class="csr-sku">${it.sku}</span></div>`).join('')
                : '<div class="bc-empty">لا نتائج</div>';
        }
        // يبني صفاً من مرايا cinput لخلايا الجدول [from..to] لصنف idx — تُستخدم بالبطاقة المفردة وبالشبكة
        function buildMirrorRow(row, idx, ks) {
            row.innerHTML = '';
            for (const k of ks) {
                const src = document.getElementById(`input${k}-${idx}`);
                const mi = document.createElement('input');
                mi.type = 'text'; mi.autocomplete = 'off';
                mi.inputMode = (typeof numpadEnabled === 'function' && numpadEnabled()) ? 'none' : 'decimal';
                mi.id = `cinput${k}-${idx}`;
                mi.placeholder = k === 8 ? '-0' : '0';
                mi.value = src ? src.value : '';
                if (src && src.readOnly) { mi.readOnly = true; mi.classList.add('cell-locked'); }
                mi.addEventListener('input', () => syncCardCell(k, idx));
                mi.addEventListener('keydown', e => { if (e.key === 'Enter') lockCardCell(k, idx); });
                mi.addEventListener('dblclick', () => unlockCardCell(k, idx));
                row.appendChild(mi);
            }
            [...row.children].forEach(fitMirror);
            if (fitRowObserver) fitRowObserver.observe(row);
        }

        // ═══════════ 🔲 عرض الشبكة (بطاقتين بالصف — للمراجعة السريعة) ═══════════
        let cardViewMode = 'single';
        function clearGridView() {
            const gv = document.getElementById('gridView');
            if (gv) { gv.innerHTML = ''; gv.style.display = 'none'; }
        }
        function toggleCardViewMode() {
            cardViewMode = cardViewMode === 'single' ? 'grid' : 'single';
            const btn = document.getElementById('cardViewToggle');
            if (cardViewMode === 'grid') {
                // نظّف البطاقة المفردة أولاً لتفادي تكرار معرّفات cinput بين الوضعين
                document.getElementById('itemCard').style.display = 'none';
                document.getElementById('icardPkgRow').innerHTML = '';
                document.getElementById('icardUnitRow').innerHTML = '';
                document.getElementById('cardSearchResults').innerHTML = '';
                const gv = document.getElementById('gridView');
                gv.style.display = '';
                if (btn) btn.textContent = '🗂️ بطاقة مفردة';
                buildGridView(document.getElementById('cardSearchInput').value);
            } else {
                clearGridView();
                if (btn) btn.textContent = '🔲 عرض شبكي';
            }
        }
        function buildGridView(term) {
            const gv = document.getElementById('gridView');
            if (!gv) return;
            term = normalizeSearch(term || '');
            gv.innerHTML = '';
            const frag = document.createDocumentFragment();
            const shown = [];
            inventoryData.forEach((item, i) => {
                if (term && !itemMatchesSearch(item, term)) return;
                shown.push(i);
                const card = document.createElement('div');
                card.className = 'gcard';
                card.innerHTML = `
                    <div class="gcard-head" data-idx="${i}">
                        <span class="gcard-name">${item.name}</span>
                        <span class="gcard-tags" id="gridTags-${i}" dir="ltr"></span>
                        <span class="gcard-sku">${item.sku}</span>
                    </div>
                    <div class="gcard-inputs" id="gcardInputs-${i}"></div>
                    <div class="gcard-foot">
                        <span class="gcard-result" id="gridResult-${i}">0</span>
                        <span class="gcard-diff" id="gridDiff-${i}">—</span>
                    </div>`;
                frag.appendChild(card);
            });
            gv.appendChild(frag);
            shown.forEach(i => {
                const holder = document.getElementById('gcardInputs-' + i);
                if (holder) buildMirrorRow(holder, i, PKG_KS);
                refreshCardResults(i);
            });
            gv.querySelectorAll('.gcard-head').forEach(h => {
                h.addEventListener('click', () => openItemCard(parseInt(h.dataset.idx)));
            });
        }
        function openItemCard(idx, focusFirstEmpty) {
            if (cardViewMode === 'grid') {
                cardViewMode = 'single';
                clearGridView();
                const btn = document.getElementById('cardViewToggle');
                if (btn) btn.textContent = '🔲 عرض شبكي';
            }
            cardIdx = idx;
            const item = inventoryData[idx];
            document.getElementById('cardSearchResults').innerHTML = '';
            document.getElementById('itemCard').style.display = '';
            document.getElementById('icardName').textContent = item.name;
            document.getElementById('icardSku').textContent = item.sku;
            // المعامل الفعلي بالصف (ممكن يختلف عن الافتراضي لجرد محفوظ قديم)، مش قيمة data.js
            const curPkg = (document.getElementById(`package-${idx}`) || {}).value || item.packageSize;
            const curOp = (document.getElementById(`secondOp-${idx}`) || {}).value || item.secondOp;
            const curSec = (document.getElementById(`secondVal-${idx}`) || {}).value || item.secondVal;
            document.getElementById('icardPkgInfo').textContent = '× ' + curPkg + ' ' + item.unit;
            document.getElementById('icardUnitInfo').textContent = curOp === '/' ? '÷ ' + curSec : '× ' + curSec;
            const gn = groupNames(idx);
            const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
            setTxt('icardPkgTitle', 'ال' + gn.pkg.many); setTxt('icardUnitTitle', 'ال' + gn.unit.many);
            setTxt('icardAddPkgBtn', '➕ ' + gn.pkg.one); setTxt('icardAddUnitBtn', '➕ ' + gn.unit.one);
            document.getElementById('icardUnit').textContent = item.unit;
            const pkgRow = document.getElementById('icardPkgRow');
            const unitRow = document.getElementById('icardUnitRow');
            buildMirrorRow(pkgRow, idx, PKG_KS);
            buildMirrorRow(unitRow, idx, UNIT_KS);
            buildMirrorRow(document.getElementById('icardCartonRow'), idx, [CARTON_K]);
            const csz = document.getElementById('icardCartonSize');
            if (csz) csz.value = cartonSizeOf(idx);
            closeTareForm();
            tareEditMode = false;
            refreshCardResults(idx);
            renderCardExtras(idx);
            if (focusFirstEmpty) {
                let target = null;
                for (const k of ROW_KS) {
                    const el = document.getElementById(`cinput${k}-${idx}`);
                    if (el && !el.readOnly && !el.value) { target = el; break; }
                }
                if (!target) { // كل الخلايا معبأة أو مقفلة: أول خلية غير مقفلة على الأقل
                    for (const k of ROW_KS) {
                        const el = document.getElementById(`cinput${k}-${idx}`);
                        if (el && !el.readOnly) { target = el; break; }
                    }
                }
                if (target) openPadFor(target);
            }
        }
        function syncCardCartonSize(el) {
            if (cardIdx === null || cardIdx === undefined) return;
            const src = document.getElementById(`cartonsize-${cardIdx}`);
            if (!src) return;
            src.value = el.value;
            onCartonSizeInput(cardIdx);
            refreshCardResults(cardIdx);
        }
        function syncCardCell(k, idx) {
            const mi = document.getElementById(`cinput${k}-${idx}`);
            const src = document.getElementById(`input${k}-${idx}`);
            if (!mi || !src) return;
            src.value = mi.value;
            onExprInput(src, idx); // نفس محرك الحساب حرفياً
            refreshCardResults(idx);
            fitMirror(mi);
            if (document.activeElement === mi || opBarTarget === mi) renderLive(idx, mi);
        }
        function lockCardCell(k, idx) {
            const mi = document.getElementById(`cinput${k}-${idx}`);
            const src = document.getElementById(`input${k}-${idx}`);
            if (src) lockInput(src);
            if (mi && src && src.readOnly) { mi.readOnly = true; mi.classList.add('cell-locked'); mi.blur(); }
            const cs = document.getElementById('cardSearchInput');
            if (cs) { cs.focus(); try { cs.select(); } catch (e) {} }
        }
        function unlockCardCell(k, idx) {
            const mi = document.getElementById(`cinput${k}-${idx}`);
            const src = document.getElementById(`input${k}-${idx}`);
            if (src) { src.readOnly = false; src.classList.remove('cell-locked'); src.style.background = ''; }
            if (mi) { mi.readOnly = false; mi.classList.remove('cell-locked'); mi.focus(); }
            if (navigator.vibrate) navigator.vibrate(15);
        }
        // ═══════════ ➕ إضافة سريعة بالبطاقة (طرد/حبة) + 🧮 تجميع الخانات ═══════════
        // بتكتب بنفس خانات الجدول ومن خلال نفس محرك الحساب (onExprInput) — الحسبة نفسها ما بتتغير
        // الإضافة: أول خانة فاضية بالمجموعة، وإذا تعبّوا بتنضاف للخانة الأخيرة بقوس: (2)+(5*4)
        // الحبات: الخانات 5-7 (الخانة 8 بتضل للنقص زي ما هي)
        const ADD_GROUPS = { pkg: { ks: PKG_KS, label: 'طرود', one: 'طرد' }, unit: { ks: ADD_UNIT_KS, label: 'حبات', one: 'حبة' } };
        let addQtyGroup = null;
        const addUndo = {};
        function exprIsValid(v) {
            v = String(v || '').trim();
            if (!v || !/^[\d\s+\-*/().]+$/.test(v)) return false;
            try { const r = Function('"use strict"; return (' + v + ')')(); return typeof r === 'number' && isFinite(r); } catch (e) { return false; }
        }
        function topLevelTerms(expr) {
            const out = []; let depth = 0, cur = '';
            for (const ch of expr) {
                if (ch === '(') depth++;
                if (ch === ')') depth--;
                if (ch === '+' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
                cur += ch;
            }
            out.push(cur.trim());
            return out;
        }
        function wrapsWhole(t) {
            if (t[0] !== '(' || t[t.length - 1] !== ')') return false;
            let depth = 0;
            for (let i = 0; i < t.length; i++) {
                if (t[i] === '(') depth++;
                if (t[i] === ')') depth--;
                if (depth === 0 && i < t.length - 1) return false;
            }
            return true;
        }
        // "(2)+(5*4)" بتضل زي ما هي، وأي شي تاني بينحط بقوس
        function asParenList(v) {
            v = String(v).trim();
            const terms = topLevelTerms(v);
            return terms.every(t => t && wrapsWhole(t)) ? v : `(${v})`;
        }
        const srcCell = (idx, k) => document.getElementById(`input${k}-${idx}`);
        function setCellLocked(el, locked) {
            locked = locked && cellHasValue(el);
            el.readOnly = locked;
            el.classList.toggle('cell-locked', locked);
            if (!locked) { el.style.background = ''; el.style.cursor = ''; }
        }
        function groupNames(idx) {
            const it = inventoryData[idx] || {};
            return {
                pkg: { one: it.pkgName || 'طرد', many: it.pkgPlural || 'طرود' },
                unit: { one: it.unitName || 'حبة', many: it.unitPlural || 'حبات' }
            };
        }
        function multInfo(idx, group) {
            const item = inventoryData[idx];
            const gn = groupNames(idx);
            const word = { PC: 'حبة', G: 'كيلو', ML: 'لتر', KG: 'كيلو' }[item.unit] || item.unit;
            if (group === 'pkg') {
                const ps = parseFloat((document.getElementById(`package-${idx}`) || {}).value) || item.packageSize || 1;
                return { op: '*', val: ps, txt: `ال${gn.pkg.one} = ${ps.toLocaleString('en-US')} ${word}`, word };
            }
            if (getBatchFactor(idx)) return { op: '*', val: 1, txt: 'الحبة × 1', word };
            const sop = (document.getElementById(`secondOp-${idx}`) || {}).value || item.secondOp;
            const sv = parseFloat((document.getElementById(`secondVal-${idx}`) || {}).value) || item.secondVal || 1;
            return { op: sop, val: sv, txt: item.unitName && sop === '*' ? `ال${gn.unit.one} = ${sv.toLocaleString('en-US')} ${word}` : `الحبة ${sop === '/' ? '÷' : '×'} ${sv.toLocaleString('en-US')}`, word };
        }
        function openAddQty(group) {
            if (VIEW_ONLY || cardIdx === null || cardIdx === undefined || !ADD_GROUPS[group]) return;
            addQtyGroup = group;
            const item = inventoryData[cardIdx];
            document.getElementById('addQtyTitle').textContent = `➕ إضافة ${groupNames(cardIdx)[group].many} — ${item.name}`;
            document.getElementById('addQtyMult').textContent = multInfo(cardIdx, group).txt;
            const inp = document.getElementById('addQtyInput');
            inp.value = '';
            updateAddQtyPreview();
            document.getElementById('addQtyModal').classList.add('show');
            setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60);
        }
        function closeAddQty() { document.getElementById('addQtyModal').classList.remove('show'); addQtyGroup = null; }
        function addQtyKey(ch) {
            const inp = document.getElementById('addQtyInput');
            if (ch === 'back') inp.value = inp.value.slice(0, -1);
            else inp.value += ch;
            updateAddQtyPreview();
            try { inp.focus(); } catch (e) {}
        }
        function updateAddQtyPreview() {
            const inp = document.getElementById('addQtyInput');
            const clean = sanitizeExprValue(inp.value);
            if (clean !== inp.value) inp.value = clean;
            const pv = document.getElementById('addQtyPreview');
            if (!clean.trim()) { pv.textContent = ''; pv.className = 'addqty-preview'; return; }
            if (!exprIsValid(clean)) { pv.textContent = 'الصيغة مش كاملة'; pv.className = 'addqty-preview bad'; return; }
            const n = evaluateExpression(clean), m = multInfo(cardIdx, addQtyGroup);
            const fmtN = x => x.toLocaleString('en-US', { maximumFractionDigits: 3 });
            const res = m.op === '/' ? n / m.val : n * m.val;
            pv.innerHTML = `<div dir="rtl">= ${fmtN(n)} ${groupNames(cardIdx)[addQtyGroup].one}</div>` +
                `<div class="pv-ltr" dir="ltr">${fmtN(n)} ${m.op === '/' ? '÷' : '×'} ${fmtN(m.val)} = ${fmtN(res)} ${m.word}</div>`;
            pv.className = 'addqty-preview';
        }
        function confirmAddQty() {
            if (VIEW_ONLY || !addQtyGroup) return;
            const idx = cardIdx, grp = addQtyGroup, g = ADD_GROUPS[grp];
            const v = sanitizeExprValue(document.getElementById('addQtyInput').value).trim();
            if (!exprIsValid(v) || evaluateExpression(v) === 0) { showToast('اكتب كمية صحيحة (مثلاً 5 أو 5*4)', 'error'); return; }
            let pos = 0;
            while (pos < g.ks.length - 1 && String(srcCell(idx, g.ks[pos]).value).trim() !== '') pos++;
            const k = g.ks[pos];
            const el = srcCell(idx, k);
            const prev = el.value, wasLocked = el.readOnly;
            el.value = String(prev).trim() ? `${asParenList(prev)}+(${v})` : v;
            onExprInput(el, idx);
            setCellLocked(el, true);
            (addUndo[idx] = addUndo[idx] || []).push({ k, prev, wasLocked });
            closeAddQty();
            refreshCardCells(idx);
            showToast(`✅ انضاف (${v}) لل${groupNames(idx)[grp].many}`, 'success');
        }
        function undoLastAdd() {
            const idx = cardIdx, st = addUndo[idx];
            if (VIEW_ONLY || !st || !st.length) return;
            const { k, prev, wasLocked } = st.pop();
            const el = srcCell(idx, k);
            el.value = prev;
            onExprInput(el, idx);
            setCellLocked(el, wasLocked && String(prev).trim() !== '');
            refreshCardCells(idx);
            showToast('↩️ رجعت آخر إضافة', 'success');
        }
        function refreshCardCells(idx) {
            const card = document.getElementById('itemCard');
            if (cardIdx === idx && card && card.style.display !== 'none') {
                buildMirrorRow(document.getElementById('icardPkgRow'), idx, PKG_KS);
                buildMirrorRow(document.getElementById('icardUnitRow'), idx, UNIT_KS);
                buildMirrorRow(document.getElementById('icardCartonRow'), idx, [CARTON_K]);
            }
            refreshCardResults(idx);
        }
        function updateCardSums(idx) {
            const fmtN = x => x.toLocaleString('en-US', { maximumFractionDigits: 3 });
            const line = (ks, label) => {
                const vals = [];
                for (const k of ks) { const v = String(srcCell(idx, k).value).trim(); if (v) vals.push(v); }
                if (!vals.length) return '';
                const total = vals.reduce((t, v) => t + evaluateExpression(v), 0);
                return `${vals.join('  +  ')}  =  ${fmtN(total)} ${label}`;
            };
            const ps = document.getElementById('icardPkgSum'), us = document.getElementById('icardUnitSum');
            const gn = groupNames(idx);
            if (ps) ps.textContent = line(PKG_KS, gn.pkg.one);
            if (us) us.textContent = line(UNIT_KS, gn.unit.one);
            const ub = document.getElementById('icardUndoBtn');
            if (ub) ub.style.display = (addUndo[idx] && addUndo[idx].length) ? '' : 'none';
        }
        // 🧮 تجميع: الطرود كلها بأول خانة طرد، والحبات كلها بأول خانة حبة — كل قيمة بقوس، والناتج ما بيتغير
        function mergePlan(idx, ks) {
            const from = ks[0], to = ks[ks.length - 1];
            const vals = [];
            for (const k of ks) { const v = String(srcCell(idx, k).value).trim(); if (v) vals.push({ k, v }); }
            if (!vals.length || (vals.length === 1 && vals[0].k === from)) return null;
            return { from, to, ks, vals, expr: vals.map(x => asParenList(x.v)).join('+') };
        }
        function confirmMerge(idx) {
            if (VIEW_ONLY) return;
            const item = inventoryData[idx];
            const plans = [mergePlan(idx, PKG_KS), mergePlan(idx, UNIT_KS)].filter(Boolean);
            if (!plans.length) { showToast('ما في شي تجمعه بهالصنف', 'error'); return; }
            if (plans.some(p => p.vals.some(x => !exprIsValid(x.v)))) { showToast('في خانة فيها صيغة مش كاملة — صلّحها أول', 'error'); return; }
            const resEl = document.getElementById(`result-${idx}`);
            const before = resEl ? resEl.textContent : '';
            const msg = `تجميع خانات «${item.name}»؟\n\n` + plans.map(p => `${p.from === 1 ? '📦 الطرود' : '🔢 الحبات'} → الخانة الأولى:\n${p.expr}`).join('\n\n') + `\n\nالناتج بيضل ${before}`;
            if (!confirm(msg)) return;
            const snapshot = [];
            for (const k of ALL_KS) { const el = srcCell(idx, k); snapshot.push({ k, v: el.value, l: el.readOnly }); }
            plans.forEach(p => {
                for (const k of p.ks) { const el = srcCell(idx, k); el.value = ''; setCellLocked(el, false); }
                const first = srcCell(idx, p.from);
                first.value = p.expr;
                setCellLocked(first, true);
            });
            onExprInput(srcCell(idx, 1), idx);
            // أمان: لو الناتج تغيّر لأي سبب، بنرجّع كل شي زي ما كان
            if (resEl && resEl.textContent !== before) {
                snapshot.forEach(x => { const el = srcCell(idx, x.k); el.value = x.v; setCellLocked(el, x.l); });
                onExprInput(srcCell(idx, 1), idx);
                showToast('ما زبط التجميع — رجعت الخانات زي ما كانت', 'error');
                return;
            }
            delete addUndo[idx];
            refreshCardCells(idx);
            showToast('🧮 تجمّعت الخانات — الناتج ما تغيّر', 'success');
        }
        function confirmMergeCard() { if (cardIdx !== null && cardIdx !== undefined) confirmMerge(cardIdx); }

        function refreshCardResults(idx) {
            if (idx === cardIdx) { updateCardSums(idx); renderTareMsg(idx); }
            const resEl = document.getElementById(`result-${idx}`);
            const diffEl = document.getElementById(`diffValue-${idx}`);
            const totalTxt = resEl ? resEl.textContent : '0';
            const raw = diffEl ? diffEl.textContent : '-';
            const v = (raw === '-' || raw === '') ? null : (parseFloat(String(raw).replace(/,/g, '')) || 0);
            // البطاقة المفردة (لو مفتوحة)
            const ict = document.getElementById('icardTotal');
            if (ict) ict.textContent = totalTxt;
            const d = document.getElementById('icardDiff');
            if (d) {
                d.classList.remove('diff-pos', 'diff-neg');
                d.textContent = v === null ? 'الفرق: —' : 'الفرق: ' + raw;
                if (v) d.classList.add(v > 0 ? 'diff-pos' : 'diff-neg'); // الفرق 0 بدون لون
            }
            const pd = document.getElementById('icardPrevDiff');
            if (pd) {
                const prevTotal = getPrevSnapshotTotalForCard(idx);
                if (prevTotal === null) {
                    pd.textContent = '';
                    pd.className = 'icard-prev-diff';
                } else {
                    const curTotal = parseFloat(String(totalTxt).replace(/,/g, '')) || 0;
                    const pdiff = curTotal - prevTotal;
                    const fmt = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
                    const sign = pdiff > 0 ? '+' : '';
                    pd.textContent = `الجرد السابق: ${fmt(prevTotal)} (${sign}${fmt(pdiff)})`;
                    pd.className = 'icard-prev-diff ' + (pdiff > 0 ? 'prev-diff-pos' : pdiff < 0 ? 'prev-diff-neg' : 'prev-diff-zero');
                }
            }
            // بطاقة الشبكة المقابلة (لو معروضة)
            const gr = document.getElementById('gridResult-' + idx);
            if (gr) gr.textContent = totalTxt;
            const gd = document.getElementById('gridDiff-' + idx);
            if (gd) {
                gd.classList.remove('diff-pos', 'diff-neg');
                gd.textContent = v === null ? '—' : raw;
                if (v !== null && v !== 0) gd.classList.add(v > 0 ? 'diff-pos' : 'diff-neg');
            }
            const gt = document.getElementById('gridTags-' + idx);
            if (gt) gt.textContent = [commentOf(idx) ? '💬' : '', tareTagText(idx)].filter(Boolean).join(' ');
        }
        // دبل-تاب لمسي على مرايا البطاقة (فتح القفل بالهاتف)
        let lastCardTapEl = null, lastCardTapT = 0;
        document.addEventListener('touchend', e => {
            const el = e.target;
            if (!el.matches || !el.matches('input[id^="cinput"]')) { lastCardTapEl = null; return; }
            const now = Date.now();
            if (lastCardTapEl === el && now - lastCardTapT < 500 && el.readOnly) {
                e.preventDefault();
                const m = el.id.match(/^cinput(\d+)-(\d+)$/);
                if (m) unlockCardCell(parseInt(m[1]), parseInt(m[2]));
                lastCardTapEl = null;
                return;
            }
            lastCardTapEl = el; lastCardTapT = now;
        }, { passive: false });

        // ═══════════ ⚖️ وزن العلبة الفاضية + 💬 تعليق لكل صنف ═══════════
        // الأوزان والتعليقات دايمة (بتضل بعد جرد جديد): itemExtras = { 'sku||name': { tares:[{id,name,g}], comment, t, tt, ct } }
        // t = وقت آخر تعديل، tt للأوزان و ct للتعليق لحالهم — عشان دمج جهازين ما يضيّع تعديل ولا واحد فيهم
        // الطرح نفسه خاص بالجرد الحالي: tareUse[i] = [{id,name,g,c}] وبينحفظ مع أرقام الصنف (c = كم علبة)
        const EXTRAS_LS_KEY = 'itemExtras_' + (window.BRANCH_ID || 'gardens') + '_v1';
        const TARE_UNIT = { G: 1, ML: 1, KG: 0.001 }; // الغرام بوحدة الصنف — الحبة والباتش ما إلهم وزن علبة
        const TARE_UNIT_AR = { G: 'غرام', ML: 'مل', KG: 'كيلو' };
        const TARE_MAX_G = 50000;
        const tareUse = inventoryData.map(() => []);
        const tareState = inventoryData.map(() => ({ state: '', cut: 0, gross: 0, net: 0, mult: 1 }));
        const fmtG = n => n.toLocaleString('en-US', { maximumFractionDigits: 3 });

        function cleanTares(list) {
            return (Array.isArray(list) ? list : []).filter(x => x && x.id && isFinite(x.g) && Number(x.g) > 0)
                .map(x => ({ id: String(x.id), name: String(x.name || 'علبة'), g: Number(x.g) }));
        }
        function cleanTareUse(list) {
            return (Array.isArray(list) ? list : []).filter(x => x && x.id && isFinite(x.g) && Number(x.g) > 0)
                .map(x => ({ id: String(x.id), name: String(x.name || 'علبة'), g: Number(x.g), c: Math.max(1, Math.round(Number(x.c)) || 1) }));
        }
        function cleanExtras(obj) {
            const out = {};
            if (!obj || typeof obj !== 'object') return out;
            Object.keys(obj).forEach(k => {
                const e = obj[k];
                if (!e || typeof e !== 'object') return;
                const t = Number(e.t) || 0, r = { t };
                if (Array.isArray(e.tares)) { r.tares = cleanTares(e.tares); r.tt = Number(e.tt) || t; }
                if (typeof e.comment === 'string') { r.comment = e.comment; r.ct = Number(e.ct) || t; }
                if (isFinite(e.carton) && Number(e.carton) > 0) { r.carton = Number(e.carton); r.cct = Number(e.cct) || t; }
                out[k] = r;
            });
            return out;
        }
        function loadExtras() {
            try { return cleanExtras(JSON.parse(localStorage.getItem(EXTRAS_LS_KEY))); } catch (e) { return {}; }
        }
        let itemExtras = loadExtras();
        function saveExtras() {
            try { localStorage.setItem(EXTRAS_LS_KEY, JSON.stringify(itemExtras)); return true; }
            catch (e) {
                console.error('Extras save failed', e);
                showSaveState(false);
                showToast('⛔ ما انحفظ! ذاكرة المتصفح ممتلئة أو محجوبة', 'error');
                return false;
            }
        }
        function editExtras(idx, change) {
            itemExtras = loadExtras(); // تبويب تاني ممكن يكون عدّل قبلنا
            const item = inventoryData[idx], old = lookupByItem(itemExtras, item) || {};
            // لو ساعة الجهاز متأخرة: التعديل الجديد لازم يضل أحدث من اللي قبله
            const t = Math.max(Date.now(), (old.t || 0) + 1);
            const e = Object.assign({}, old, change, { t });
            if ('tares' in change) e.tt = t;
            if ('comment' in change) e.ct = t;
            if ('carton' in change) e.cct = t;
            itemExtras[keyForItem(item)] = e;
            const ok = saveExtras();
            updateCommentBtn(idx);
            scheduleExtrasSync();
            return ok;
        }
        // 📫 حجم الكرتونة: إعداد دايم للصنف (زي الأوزان)، مش خاص بالجرد الحالي
        function savedCartonSize(item) {
            let e = null;
            try { e = lookupByItem(itemExtras, item); } catch (err) { return 0; } // قبل ما تنقرى الإضافات
            const v = e ? Number(e.carton) : NaN;
            return (isFinite(v) && v > 0) ? v : 0;
        }
        function onCartonSizeInput(idx) {
            calculateRow(idx);
            if (VIEW_ONLY) return;
            const el = document.getElementById(`cartonsize-${idx}`);
            const v = el ? parseFloat(el.value) : NaN;
            if (isFinite(v) && v > 0 && v !== savedCartonSize(inventoryData[idx])) editExtras(idx, { carton: v });
        }
        function applySavedCartonSizes() {
            inventoryData.forEach((item, i) => {
                const v = savedCartonSize(item), el = document.getElementById(`cartonsize-${i}`);
                if (v && el && parseFloat(el.value) !== v && document.activeElement !== el) { el.value = v; calculateRow(i); }
            });
            const csz = document.getElementById('icardCartonSize');
            if (csz && cardIdx !== null && document.activeElement !== csz) csz.value = cartonSizeOf(cardIdx);
        }
        function commentOf(idx) { const e = lookupByItem(itemExtras, inventoryData[idx]); return e && e.comment ? e.comment.trim() : ''; }
        // قائمة محفوظة (حتى لو فاضية) بتغلب الأوزان الجاهزة بـ data.js
        function taresOf(idx) {
            const item = inventoryData[idx];
            if (!TARE_UNIT[item.unit]) return [];
            const e = lookupByItem(itemExtras, item);
            if (e && e.tares) return e.tares;
            const d = typeof tareDefaults !== 'undefined' ? lookupByItem(tareDefaults, item) : null;
            return cleanTares((d || []).map((x, i) => ({ id: 'd' + (i + 1), name: x.name, g: x.g })));
        }

        // ─── الحساب ───
        // خانات الحبات ممكن تكون مضروبة أو مقسومة بالجدول (÷0.4): وزن العلبة لازم ينضرب معها
        function tareUnitMult(unitSum, op, val, bf) {
            if (bf || !unitSum || !val) return 1;
            return op === '*' ? val : 1 / val;
        }
        // ما في وزن، أو الوزن أقل من العلبة: ما بنطرح شي (معلّقة) — الناتج ما بيطلع سالب بسبب العلبة
        function applyTare(item, uses, gross, mult) {
            const per = TARE_UNIT[item.unit] || 0;
            const cut = (uses || []).reduce((t, u) => t + u.g * u.c, 0) * per * mult;
            const r = { state: '', cut, gross, net: gross, mult };
            if (!cut) return r;
            if (gross + 1e-6 < cut) { r.state = gross > 1e-6 ? 'less' : 'empty'; return r; }
            r.state = 'on';
            r.net = Math.abs(gross - cut) < 1e-6 ? 0 : gross - cut;
            return r;
        }
        function tareTagText(idx) {
            const s = tareState[idx];
            return !s.state ? '' : s.state === 'on' ? '−' + fmtG(s.cut) : '⚠️ معلّقة';
        }
        function tarePadText(idx) {
            const s = tareState[idx];
            return !s.state ? '' : s.state === 'on' ? 'بعد طرح العلبة ' + fmtG(s.cut) : 'العلبة معلّقة، ما انطرحت';
        }
        function updateTareTag(idx) {
            const el = document.getElementById('ttag-' + idx);
            if (!el) return;
            const s = tareState[idx], txt = tareTagText(idx);
            el.hidden = !txt;
            el.textContent = txt;
            el.classList.toggle('hang', !!s.state && s.state !== 'on');
            el.title = s.state === 'on' ? 'مطروح وزن العلبة الفاضية' : txt ? 'الوزن فاضي أو أقل من وزن العلبة — ما انطرح شي' : '';
        }
        function updateCommentBtn(idx) {
            const b = document.getElementById('cbtn-' + idx);
            if (b) b.hidden = !commentOf(idx);
        }

        // ─── المزامنة: بتسافر جوا payload.extras ───
        let extrasPending = false, extrasSyncTimer = null;
        function scheduleExtrasSync() {
            extrasPending = true;
            clearTimeout(extrasSyncTimer);
            extrasSyncTimer = setTimeout(() => syncWithCloud(true, true), 4000);
        }
        window.addEventListener('online', () => { if (extrasPending) scheduleExtrasSync(); });
        const payloadObj = p => { try { return (typeof p === 'string' ? JSON.parse(p) : p) || {}; } catch (e) { return {}; } };
        function withExtras(payload) {
            return Object.keys(itemExtras).length ? Object.assign({}, payloadObj(payload), { extras: itemExtras }) : payload;
        }
        function withoutExtras(payload) {
            const p = Object.assign({}, payloadObj(payload));
            delete p.extras;
            return p;
        }
        function mergeCloudExtras(payload) {
            const cloud = cleanExtras(payloadObj(payload).extras);
            itemExtras = loadExtras();
            let changed = false;
            Object.keys(cloud).forEach(k => {
                const c = cloud[k], l = itemExtras[k] || { t: 0 }, m = Object.assign({}, l);
                if (c.tares && (!l.tares || c.tt > l.tt)) { m.tares = c.tares; m.tt = c.tt; }
                if (c.comment !== undefined && (l.comment === undefined || c.ct > l.ct)) { m.comment = c.comment; m.ct = c.ct; }
                if (c.carton && (!l.carton || c.cct > l.cct)) { m.carton = c.carton; m.cct = c.cct; }
                m.t = Math.max(l.t, c.t);
                if (!itemExtras[k] || !sameContent(l, m)) { itemExtras[k] = m; changed = true; }
            });
            if (changed) { saveExtras(); refreshExtrasUI(); }
        }
        function refreshExtrasUI() {
            inventoryData.forEach((_, i) => updateCommentBtn(i));
            applySavedCartonSizes();
            if (cardIdx !== null) renderCardExtras(cardIdx);
        }
        // البطاقة المفتوحة بترجع تقرأ من الجدول (بعد سحب من السحابة، أو جرد جديد، أو تعديل من الجدول)
        function refreshOpenCard() {
            const card = document.getElementById('itemCard');
            if (cardIdx === null || !card || card.style.display === 'none') return;
            refreshCardCells(cardIdx);
            renderCardExtras(cardIdx);
        }

        // ─── أسفل البطاقة ───
        let tareEditMode = false; // «⚙️ تعديل الأوزان» مفتوحة
        let tareFormId = null;    // id العلبة اللي عم تتعدّل، أو null = علبة جديدة
        const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
        function mkBtn(cls, txt, title, fn) {
            const b = mk('button', cls, txt);
            b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
            b.addEventListener('click', fn);
            return b;
        }
        function renderCardExtras(idx) {
            const box = document.getElementById('icardTare'), cmt = document.getElementById('icardComment');
            if (!box || !cmt) return;
            const defs = taresOf(idx), uses = tareUse[idx];
            // علبة مطروحة وتعريفها مش موجود هون (انحذف من جهاز تاني): لازم تبين عشان تقدر تلغيها
            const rows = defs.concat(uses.filter(u => !defs.some(d => d.id === u.id)));
            box.hidden = !TARE_UNIT[inventoryData[idx].unit] || (VIEW_ONLY && !rows.length);
            const list = document.getElementById('tareRows');
            list.textContent = '';
            rows.forEach(d => list.appendChild(tareRow(idx, d, uses.find(u => u.id === d.id), defs.includes(d))));
            // كل صنف بالوزن إله علبة وحدة على الأقل: لو وزنها مش معروف، سطر جاهز لتعبئته
            if (!rows.length && !VIEW_ONLY) {
                const row = mk('div', 'tare-row todo'), label = mk('div', 'tare-name');
                label.appendChild(mk('b', '', 'علبة'));
                label.appendChild(document.createTextNode(' '));
                label.appendChild(mk('small', '', 'وزنها مش محدد'));
                row.appendChild(label);
                row.appendChild(mkBtn('tare-b sub', '✏️ حدد الوزن', 'حدد وزن العلبة الفاضية', () => openTareForm()));
                list.appendChild(row);
            }
            const eb = document.getElementById('tareEditBtn');
            eb.hidden = !defs.length;
            eb.textContent = tareEditMode ? '✔ خلصت' : '⚙️ تعديل الأوزان';
            renderTareMsg(idx);
            document.getElementById('icardCommentBox').hidden = VIEW_ONLY && !commentOf(idx);
            if (document.activeElement !== cmt) { // ما بنغيّر النص تحت إيد اللي عم يكتب
                const e = lookupByItem(itemExtras, inventoryData[idx]);
                cmt.value = (e && e.comment) || '';
            }
            fitComment();
        }
        function tareRow(idx, d, use, isDef) {
            const row = mk('div', 'tare-row' + (use ? ' on' : ''));
            const label = mk('div', 'tare-name');
            label.appendChild(mk('b', '', d.name));
            label.appendChild(document.createTextNode(' '));
            label.appendChild(mk('small', '', fmtG(use ? use.g : d.g) + ' غرام' + (use && isDef && use.g !== d.g ? ` (صار ${fmtG(d.g)})` : '')));
            if (use) {
                label.appendChild(document.createTextNode(' '));
                label.appendChild(mk('small', 'tare-cnt')).dataset.c = use.c; // بيتعبّى بـ renderTareMsg
            }
            row.appendChild(label);
            if (VIEW_ONLY) return row;
            if (tareEditMode && isDef) {
                row.appendChild(mkBtn('tare-b', '✏️', 'تعديل ' + d.name, () => openTareForm(d.id)));
                row.appendChild(mkBtn('tare-b del', '🗑️', 'حذف ' + d.name, () => deleteTare(idx, d.id)));
            } else if (use) {
                row.appendChild(mkBtn('tare-b', '−', 'علبة أقل', () => setTareCount(idx, d, use.c - 1)));
                row.appendChild(mkBtn('tare-b', '+', 'علبة مفتوحة كمان', () => setTareCount(idx, d, use.c + 1)));
                row.appendChild(mkBtn('tare-b del', '✕', 'إلغاء الطرح', () => setTareCount(idx, d, 0)));
            } else row.appendChild(mkBtn('tare-b sub', '➖ اطرح', 'اطرح وزن ' + d.name, () => setTareCount(idx, d, 1)));
            return row;
        }
        // سطر الحسبة: الوزن 1,350 − علبة 350 = 1,000 غرام
        function renderTareMsg(idx) {
            const box = document.getElementById('tareMsg');
            if (!box) return;
            renderTareTop(idx);
            const s = tareState[idx], item = inventoryData[idx];
            const hang = !!s.state && s.state !== 'on';
            document.getElementById('tareRows').classList.toggle('hang', hang);
            document.querySelectorAll('#tareRows .tare-cnt').forEach(e => { e.textContent = (hang ? 'معلّقة ×' : 'مطروحة ×') + e.dataset.c; });
            box.textContent = '';
            box.hidden = !s.state;
            if (!s.state) return;
            const per = TARE_UNIT[item.unit];
            const line = (cls, txt) => box.appendChild(mk('div', cls, txt));
            if (s.state === 'empty') line('tare-warn', '⏳ معلّقة: ما في وزن مكتوب، فما انطرح شي. اكتب الوزن، أو اكبس ✕ للإلغاء');
            else if (s.state === 'less') line('tare-warn', `⚠️ معلّقة: الوزن ${fmtG(s.gross)} أقل من وزن العلبة ${fmtG(s.cut)} — ما انطرح شي`);
            else {
                const sum = mk('div', 'tare-sum');
                sum.appendChild(document.createTextNode(`الوزن ${fmtG(s.gross)}`));
                tareUse[idx].forEach(u => {
                    sum.appendChild(document.createTextNode(' − '));
                    sum.appendChild(mk('bdi', '', u.name)); // الاسم ممكن يكون إنجليزي
                    sum.appendChild(document.createTextNode(` ${fmtG(u.g * per)}${u.c > 1 ? ' × ' + u.c : ''}${s.mult !== 1 ? ' × ' + fmtG(s.mult) : ''}`));
                });
                sum.appendChild(document.createTextNode(` = ${fmtG(s.net)} ${TARE_UNIT_AR[item.unit]}`));
                box.appendChild(sum);
            }
            // أخطاء شائعة: علبة مطروحة والوزن كله علب مسكّرة، أو الوزن مكتوب بالغرام بدل الكيلو
            const unitSum = sumKs(idx, ADD_UNIT_KS), pkg = parseFloat(document.getElementById(`package-${idx}`).value) || 1;
            if (s.state === 'on' && !unitSum && pkg !== 1) line('tare-warn', `⚠️ ما في وزن علبة مفتوحة بخانات ال${groupNames(idx).unit.many} — إذا كلهم مسكّرين اكبس ✕`);
            if (unitSum >= 100) line('tare-warn', `⚠️ الوزن بينكتب بالكيلو: ${fmtG(unitSum)} كيلو؟ (1350 غرام = 1.35)`);
        }
        const usesText = idx => tareUse[idx].map(u => `${u.name} ${fmtG(u.g)}${u.c > 1 ? ' ×' + u.c : ''}`).join(' + ');
        // سطر واضح تحت الخانات مباشرة: شو انطرح، و✕ بتلغيه
        function renderTareTop(idx) {
            const top = document.getElementById('icardTareTop');
            if (!top) return;
            const s = tareState[idx];
            top.textContent = '';
            top.hidden = !s.state;
            if (!s.state) return;
            const on = s.state === 'on';
            top.classList.toggle('hang', !on);
            top.appendChild(mk('span', '', (on ? '➖ انطرح: ' : '⏳ معلّقة، ما انطرحت: ') + usesText(idx) + ' غرام'));
            if (!VIEW_ONLY) top.appendChild(mkBtn('', '✕', 'إلغاء طرح العلبة', () => cancelTares(idx)));
        }
        function cancelTares(idx) {
            if (VIEW_ONLY) return;
            tareUse[idx] = [];
            calculateRow(idx);
            refreshCardResults(idx);
            if (idx === cardIdx) renderCardExtras(idx);
        }
        // ─── كبسات العلب على لوحة الأرقام: كبسة بتطرح، وكبسة ثانية بتلغي ───
        function renderPadTares(idx) {
            const box = document.getElementById('opTares');
            if (!box) return;
            const ok = !VIEW_ONLY && !!TARE_UNIT[inventoryData[idx].unit], defs = ok ? taresOf(idx) : [], uses = tareUse[idx];
            const rows = defs.concat(uses.filter(u => !defs.some(d => d.id === u.id)));
            const sig = JSON.stringify([idx, ok, rows, uses, tareState[idx].state]);
            if (box.dataset.sig === sig) return; // ما بنبدّل الكبسة تحت الإصبع مع كل رقم
            box.dataset.sig = sig;
            box.textContent = '';
            box.hidden = !ok;
            if (!ok) return;
            rows.forEach(d => {
                const use = uses.find(u => u.id === d.id), hang = use && tareState[idx].state !== 'on';
                const w = fmtG(use ? use.g : d.g) + (use && use.c > 1 ? ' ×' + use.c : '');
                const b = mk('button', 'op-tare-btn' + (use ? hang ? ' hang' : ' on' : ''), use ? `✕ ${d.name} ${w} ${hang ? 'معلّقة' : 'انطرحت'}` : `➖ ${d.name} ${w}`);
                b.type = 'button';
                const act = ev => { ev.preventDefault(); setTareCount(idx, d, use ? 0 : 1); if (opBarTarget) renderLive(idx, opBarTarget); };
                b.addEventListener('mousedown', ev => ev.preventDefault()); // المؤشر بيضل بالخانة
                b.addEventListener('touchstart', act, { passive: false });
                b.addEventListener('click', act);
                box.appendChild(b);
            });
            // التعديل بيفتح نموذج الوزن بأسفل البطاقة (click مش touchstart، عشان الآيفون يفتح الكيبورد)
            const e = mk('button', 'op-tare-btn edit', rows.length ? '✏️' : '⚖️ حدد وزن العلبة');
            e.type = 'button'; e.title = 'تعديل وزن العلبة';
            e.addEventListener('mousedown', ev => ev.preventDefault());
            e.addEventListener('click', () => editTareFromPad(idx));
            box.appendChild(e);
        }
        function editTareFromPad(idx) {
            if (VIEW_ONLY) return;
            document.getElementById('opBar').classList.remove('show');
            if (opBarTarget) opBarTarget.blur();
            opBarTarget = null;
            restoreTempInputModes();
            const card = document.getElementById('itemCard'), tab = document.getElementById('cardsTab');
            if (tab.style.display === 'none' || cardViewMode === 'grid' || cardIdx !== idx || card.style.display === 'none') { openItemCard(idx); switchMainTab('cards'); }
            const defs = taresOf(idx);
            if (defs.length > 1) { // أكثر من علبة: اختار أي وحدة
                tareEditMode = true;
                renderCardExtras(idx);
                document.getElementById('icardTare').scrollIntoView({ block: 'center' });
            } else openTareForm(defs.length ? defs[0].id : undefined);
        }
        function setTareCount(idx, d, c) {
            if (VIEW_ONLY) return;
            const def = taresOf(idx).find(x => x.id === d.id) || d; // كل كبسة بتاخد آخر وزن محفوظ
            const pos = tareUse[idx].findIndex(u => u.id === d.id);
            const use = { id: def.id, name: def.name, g: def.g, c: Math.min(c, 20) };
            if (c <= 0) { if (pos >= 0) tareUse[idx].splice(pos, 1); }
            else if (pos >= 0) tareUse[idx][pos] = use;
            else tareUse[idx].push(use);
            calculateRow(idx);
            refreshCardResults(idx);
            renderCardExtras(idx);
            if (navigator.vibrate) navigator.vibrate(12);
        }
        function toggleTareEdit() {
            tareEditMode = !tareEditMode;
            closeTareForm();
            if (cardIdx !== null) renderCardExtras(cardIdx);
        }
        // أقل من 5 = كيلو (0.350)، وغير هيك غرام. غلط = null
        function parseTareG(txt) {
            let v = String(txt || '').trim().replace(/[٠-٩٫]/g, ch => AR_DIGITS[ch]).replace(/[،٬]/g, ',');
            v = /^[1-9]\d{0,2},\d{3}$/.test(v) ? v.replace(',', '') : v.replace(',', '.'); // 1,100 = ألف ومية، 0,35 = فاصلة عشرية
            if (!/^(\d+\.?\d*|\.\d+)$/.test(v)) return null;
            const n = parseFloat(v), kg = n < 5, g = Math.round((kg ? n * 1000 : n) * 10) / 10;
            return g > 0 && g <= TARE_MAX_G ? { g, kg } : null;
        }
        function openTareForm(id) {
            if (VIEW_ONLY || cardIdx === null) return;
            const d = id ? taresOf(cardIdx).find(x => x.id === id) : null;
            tareFormId = d ? d.id : null;
            document.getElementById('tareNameInput').value = d ? d.name : '';
            document.getElementById('tareGInput').value = d ? d.g : '';
            document.getElementById('tareForm').hidden = false;
            document.getElementById('tareAddBtn').hidden = true;
            updateTarePreview();
            const g = document.getElementById('tareGInput');
            document.getElementById('tareForm').scrollIntoView({ block: 'center' }); // الحفظ يبين فوق الشريط السفلي
            g.focus({ preventScroll: true });
            try { g.select(); } catch (e) {}
        }
        function closeTareForm() {
            tareFormId = null;
            const f = document.getElementById('tareForm');
            if (f) { f.hidden = true; document.getElementById('tareAddBtn').hidden = false; }
        }
        function updateTarePreview() {
            const raw = document.getElementById('tareGInput').value, p = parseTareG(raw);
            const pv = document.getElementById('tarePreview');
            pv.classList.toggle('bad', !!raw.trim() && !p);
            pv.textContent = p ? `= ${fmtG(p.g)} غرام` + (p.kg ? ' (أقل من 5 بنقرأها كيلو)' : '') : raw.trim() ? 'اكتب رقم بس، مثلاً 350' : '';
            return p;
        }
        function saveTareForm() {
            if (VIEW_ONLY || cardIdx === null) return;
            const idx = cardIdx, p = updateTarePreview();
            if (!p) { showToast('اكتب وزن العلبة بالغرام، مثلاً 350', 'error'); document.getElementById('tareGInput').focus(); return; }
            const name = document.getElementById('tareNameInput').value.replace(/\s+/g, ' ').trim().slice(0, 30) || 'علبة';
            const id = tareFormId || 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            const list = taresOf(idx).map(x => Object.assign({}, x)), cur = list.find(x => x.id === id);
            if (cur) { cur.name = name; cur.g = p.g; } else list.push({ id, name, g: p.g });
            const saved = editExtras(idx, { tares: list });
            const use = tareUse[idx].find(u => u.id === id);
            if (use) { use.name = name; use.g = p.g; calculateRow(idx); } // مطروحة هلق: بتاخد الوزن الجديد
            closeTareForm();
            refreshCardResults(idx);
            renderCardExtras(idx);
            if (saved) showToast(`✅ انحفظ: ${name} ${fmtG(p.g)} غرام`, 'success');
        }
        function deleteTare(idx, id) {
            if (VIEW_ONLY) return;
            const d = taresOf(idx).find(x => x.id === id);
            if (!d) return;
            const used = tareUse[idx].some(u => u.id === id);
            if (!confirm(`نحذف «${d.name} ${fmtG(d.g)} غرام» من ${inventoryData[idx].name}؟` + (used ? '\nهي مطروحة هلق، والطرح بينلغى معها.' : ''))) return;
            editExtras(idx, { tares: taresOf(idx).filter(x => x.id !== id) });
            if (used) { tareUse[idx] = tareUse[idx].filter(u => u.id !== id); calculateRow(idx); }
            closeTareForm();
            if (!taresOf(idx).length) tareEditMode = false;
            refreshCardResults(idx);
            renderCardExtras(idx);
        }
        function onCommentInput(el) {
            if (VIEW_ONLY || cardIdx === null) return;
            if (editExtras(cardIdx, { comment: el.value })) showSaveState(true);
            fitComment();
        }
        function fitComment() {
            const el = document.getElementById('icardComment');
            if (!el || !el.scrollHeight) return;
            el.style.height = 'auto';
            el.style.height = Math.min(el.scrollHeight + 4, 180) + 'px';
        }

        // ═══════════ 🌙 الوضع الليلي ═══════════
        const DARK_LS = 'darkMode_v1';
        function toggleDarkMode() {
            const on = document.body.classList.toggle('dark');
            const b = document.getElementById('darkModeBtn');
            if (b) b.textContent = on ? '\u2600\uFE0F الوضع النهاري' : '\uD83C\uDF19 الوضع الليلي';
            try { localStorage.setItem(DARK_LS, on ? '1' : '0'); } catch (e) {}
        }
        function applyDarkMode() {
            if (localStorage.getItem(DARK_LS) === '1') {
                document.body.classList.add('dark');
                const b = document.getElementById('darkModeBtn');
                if (b) b.textContent = '\u2600\uFE0F الوضع النهاري';
            }
        }

        // ═══════════ إقلاع الميزات الجديدة ═══════════
        document.addEventListener('DOMContentLoaded', () => {
            renderCsvBar();
            applyIngredientsBtn();
            applyDarkMode();
            // تركيز البحث تلقائياً عند الفتح
            setTimeout(() => { const si = document.getElementById('searchInput'); if (si && document.querySelector('.container') && document.querySelector('.container').style.display !== 'none') si.focus(); }, 400);
        });

        const NUMPAD_LS_KEY = 'numpadEnabled_v1';
        function numpadEnabled() {
            const saved = localStorage.getItem(NUMPAD_LS_KEY);
            if (saved !== null) return saved === '1';
            return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
        }
        function applyInputMode() {
            // عند تفعيل اللوحة: inputmode="none" يمنع كيبورد الهاتف (أندرويد/آيفون) ويبقي مؤشر الكتابة
            const mode = numpadEnabled() ? 'none' : 'decimal';
            for (let i = 0; i < inventoryData.length; i++)
                for (const n of ALL_KS) {
                    const el = document.getElementById(`input${n}-${i}`);
                    if (el) el.setAttribute('inputmode', mode);
                }
            document.querySelectorAll('input[id^="cinput"]').forEach(el => el.setAttribute('inputmode', mode));
        }
        function toggleNumpad() {
            const on = !numpadEnabled();
            try { localStorage.setItem(NUMPAD_LS_KEY, on ? '1' : '0'); } catch (e) {}
            updateNumpadToggleUI();
            applyInputMode();
            if (!on) { document.getElementById('opBar').classList.remove('show'); opBarTarget = null; }
            showToast(on ? '🔢 لوحة الأرقام مفعّلة — اضغط داخل أي خانة' : 'لوحة الأرقام متوقفة', 'success');
        }
        function updateNumpadToggleUI() {
            const b = document.getElementById('numpadToggle');
            if (b) b.classList.toggle('active', numpadEnabled());
        }
        // بوضع الكمبيوتر (فأرة): اللوحة تظهر ملتصقة تحت الخلية نفسها بدل أسفل الشاشة
        function isDesktopPointer() {
            try { return window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(pointer: coarse)').matches; }
            catch (e) { return false; }
        }
        // أندرويد بوضع Desktop site: لمس + شاشة هاتف + عرض رسم عريض — التثبيت بأسفل "الشاشة" هنا
        // يعني أسفل صفحة افتراضية طولها ~2200px بعيداً عن الزوم، فنلصق اللوحة بالخلية بدلاً منه
        function isDesktopSitePhone() {
            try {
                return window.matchMedia('(pointer: coarse)').matches
                    && Math.min(screen.width, screen.height) < 500
                    && window.innerWidth > 700;
            } catch (e) { return false; }
        }
        function useAnchoredPad() { return isDesktopPointer() || isDesktopSitePhone(); }
        function positionOpBarUnder(el) {
            const bar = document.getElementById('opBar');
            if (!bar || !el) return;
            const r = el.getBoundingClientRect();
            const margin = 8;
            // الشاشة المرئية الفعلية: مع الزوم بوضع Desktop site هي أصغر بكثير من الصفحة الافتراضية،
            // وvisualViewport يعطينا موضعها وأبعادها الحقيقية داخل الصفحة
            const vv = window.visualViewport;
            const vpW = vv ? vv.width : window.innerWidth;
            const vpH = vv ? vv.height : window.innerHeight;
            const vpL = vv ? vv.offsetLeft : 0;
            const vpT = vv ? vv.offsetTop : 0;
            // عرض اللوحة: px سقفاً + لا يتجاوز الشاشة المرئية (حتى وأنت مزوّم تراها كاملة)
            const bw = Math.min(560, vpW - margin * 2);
            bar.style.width = bw + 'px';
            const bh = bar.offsetHeight || 300;
            let left = r.left + r.width / 2 - bw / 2;
            left = Math.max(vpL + margin, Math.min(vpL + vpW - bw - margin, left));
            const maxBottom = vpT + vpH - margin;
            let top = r.bottom + 8;
            if (top + bh > maxBottom) top = Math.max(vpT + margin, Math.min(r.top - bh - 8, maxBottom - bh));
            bar.style.left = left + 'px';
            bar.style.top = top + 'px';
        }
        function repositionOpBarIfAnchored() {
            const bar = document.getElementById('opBar');
            if (bar && bar.classList.contains('anchored') && bar.classList.contains('show') && opBarTarget) positionOpBarUnder(opBarTarget);
        }
        window.addEventListener('resize', repositionOpBarIfAnchored);
        window.addEventListener('scroll', repositionOpBarIfAnchored, true);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', repositionOpBarIfAnchored);
            window.visualViewport.addEventListener('scroll', repositionOpBarIfAnchored);
        }
        function clearAnchorInline(bar) { bar.style.left = ''; bar.style.top = ''; bar.style.width = ''; }

        function setupOpBar() {
            const bar = document.getElementById('opBar');
            if (!bar) return;
            updateNumpadToggleUI();

            document.addEventListener('focusin', e => {
                if (e.target.matches && e.target.matches('input[id^="input"], input[id^="cinput"]') && !e.target.readOnly && numpadEnabled()) {
                    opBarTarget = e.target;
                    const desktop = useAnchoredPad();
                    bar.classList.toggle('anchored', desktop);
                    bar.classList.toggle('card-compact', e.target.id.indexOf('cinput') === 0);
                    bar.classList.add('show');
                    if (desktop) {
                        positionOpBarUnder(e.target); // تحت الخلية مباشرة (يشمل حالة البحث + إنتر لأنها تستدعي focus() أيضاً)
                    } else {
                        clearAnchorInline(bar);
                        // أنزل الصف ليجلس فوق اللوحة مباشرة بدل ما يكون العين فوق والأصابع تحت
                        revealAbovePad(e.target);
                    }
                }
            });
            document.addEventListener('focusout', e => {
                setTimeout(() => {
                    const a = document.activeElement;
                    if (!a || !(a.matches && a.matches('input[id^="input"], input[id^="batchf-"], input[id^="cinput"]'))) {
                        bar.classList.remove('show');
                        opBarTarget = null;
                        restoreTempInputModes();
                    } else { opBarTarget = a; }
                }, 120);
            });
            bar.querySelectorAll('button').forEach(b => {
                b.addEventListener('mousedown', ev => ev.preventDefault());
                b.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
                const handler = () => {
                    if (b.dataset.op === 'done') { commitCell(opBarTarget); }
                    else if (b.dataset.op === 'goPkg' || b.dataset.op === 'goUnit') { goToGroupCell(b.dataset.op === 'goPkg' ? 1 : 5); }
                    else if (b.dataset.op === 'search') {
                        // الخانة فارغة؟ لا تغلقها ولا تنتقل — ابقَ مكانك
                        if (opBarTarget && !opBarTarget.value.trim()) {
                            const live = bar.querySelector('.op-live');
                            if (live) { live.classList.remove('flash'); void live.offsetWidth; live.classList.add('flash'); }
                            return;
                        }
                        commitCell(opBarTarget); // فيها رقم: قفلها مثل إنتر وارجع للبحث
                    }
                    else insertOp(b.dataset.op);
                };
                b.addEventListener('click', handler);
                b.addEventListener('touchstart', handler);
            });
        }
        document.addEventListener('DOMContentLoaded', setupOpBar);

        document.addEventListener('DOMContentLoaded', createTable);
        // مزامنة تلقائية صامتة مع كل فتح/تحديث للصفحة — بتحدّث البيانات لو في أحدث، وبتحافظ على نشاط قاعدة بيانات Supabase (تتوقف تلقائياً بعد 7 أيام بدون أي حركة)
        document.addEventListener('DOMContentLoaded', () => { setTimeout(() => syncWithCloud(true), 800); });

// ═══ تبويب المشتريات ═══

    /* ═══════════ تبويب المشتريات — معزول بالكامل عن صفحة الجرد ═══════════ */
    function switchMainTab(which) {
        const inv = document.querySelector('.container');
        const shop = document.getElementById('shopTab');
        const cards = document.getElementById('cardsTab');
        const history = document.getElementById('historyTab');
        const transfer = document.getElementById('transferTab');
        if (transfer) transfer.style.display = which === 'transfer' ? '' : 'none';
        if (inv) inv.style.display = which === 'inv' ? '' : 'none';
        if (shop) shop.style.display = which === 'shop' ? '' : 'none';
        if (cards) cards.style.display = which === 'cards' ? '' : 'none';
        if (history) history.style.display = which === 'history' ? '' : 'none';
        const mi = document.getElementById('mtab-inv'), ms = document.getElementById('mtab-shop');
        if (mi) mi.classList.toggle('active', which === 'inv');
        if (ms) ms.classList.toggle('active', which === 'shop');
        ['bn-cards', 'bn-inv', 'bn-shop', 'bn-history', 'bn-transfer'].forEach(id => {
            const b = document.getElementById(id);
            if (b) b.classList.toggle('active', id === 'bn-' + which);
        });
        try { localStorage.setItem((window.BRANCH_ID==='marj'?'activeTab_marj_v1':'activeTab_v1'), which); } catch (e) {}
        if (which === 'shop' && window.refreshShopTab) window.refreshShopTab();
        if (which === 'cards') refreshOpenCard(); // ممكن الصنف تعدّل من الجدول
        if (which === 'cards') { const ci = document.getElementById('cardSearchInput'); if (ci) setTimeout(() => { if (document.getElementById('itemCard').style.display === 'none') ci.focus(); }, 60); }
        if (which === 'history') renderHistoryTab();
        if (which === 'transfer' && window.renderTransferTab) window.renderTransferTab(true);
    }
    // بحث الشريط السفلي: دايماً على البطاقات، والمؤشر بخانة البحث والنص مظلل كله
    function navSearch() {
        const bar = document.getElementById('opBar');
        if (bar) bar.classList.remove('show');
        opBarTarget = null;
        restoreTempInputModes();
        switchMainTab('cards');
        window.scrollTo(0, 0);
        const ci = document.getElementById('cardSearchInput');
        ci.readOnly = false;
        ci.focus(); // مباشرة جوا الكبسة — وإلا الآيفون ما بيفتح الكيبورد
        ci.select();
    }
    function toggleMoreMenu() {
        const m = document.getElementById('moreMenu');
        if (m) m.classList.toggle('show');
        const bm = document.getElementById('bn-more');
        if (bm && m) bm.classList.toggle('open', m.classList.contains('show'));
    }
    document.addEventListener('click', e => {
        const m = document.getElementById('moreMenu');
        if (m && m.classList.contains('show') && !m.contains(e.target) && !(e.target.closest && e.target.closest('#bn-more'))) { m.classList.remove('show'); const bm = document.getElementById('bn-more'); if (bm) bm.classList.remove('open'); }
    });

    (function () {
        // فرع إله قائمة مشتريات خاصة (shopCatalog بملف data.js، زي المركزي): أصنافه وحدوده لحاله، وإعداداته محفوظة لحالها
        const OWN = typeof shopCatalog !== "undefined" ? shopCatalog : null;
        const LS_KEY = "kitchen_inv_v3" + (OWN ? "_" + window.BRANCH_ID : "");
        function loadPrefs() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; } }
        function savePrefs() {
            try { localStorage.setItem(LS_KEY, JSON.stringify({ target: TARGET, perBatch, minLevels, platesPerDay: PLATES, perPlate, trackCentral })); } catch (e) {}
        }

        /* أصنافي فقط: sku، الاسم، وحدة فوديكس، كمية احتياطية من آخر تقرير */
        const CATALOG = OWN ? OWN.map(x => [x.sku, x.name, x.unit, null]) : [
            ["sk-0037", "جزر", "G", 4960], ["sk-0040", "معالق", "PC", 8278], ["sk-0041", "شوك", "PC", 660],
            ["sk-0042", "طبق كشري", "PC", -568], ["sk-0062", "بندق", "G", 600], ["sk-0063", "جوز هند", "G", 2225],
            ["sk-0064", "لوز", "G", 660], ["sk-0065", "كاجو", "G", 755], ["sk-0066", "فستق حلبي", "G", 463],
            ["sk-0067", "صنوبر", "G", 585], ["sk-0071", "لحمة مفرومة", "G", -500], ["sk-0073", "بصل خام", "G", -4070],
            ["sk-0075", "كرفس", "G", 13420], ["sk-0091", "صحن ام علي", "PC", 11], ["sk-0092", "صحن باشميل", "PC", -45],
            ["sk-0097", "علبة الشطة والدقة", "PC", 15100], ["sk-0099", "علبة صوص الكشري كمالة", "PC", 5060],
            ["sk-0128", "علبة شوربة", "PC", 85], ["sk-0177", "علبة مهلبية", "PC", 99]
        ];

        const OM_ALI_DEFAULTS = { "بندق": 270, "جوز هند": 225, "لوز": 160, "كاجو": 160 };
        /* أم علي بالصحون: غرامات كل صحن (حسب مدير المطعم) × صحون اليوم × 30 يوم = استهلاك الشهر */
        const OM_ALI_PER_PLATE = { "بندق": 5, "جوز هند": 10, "لوز": 8, "كاجو": 7 };
        const MONTH_DAYS = 30;
        const OM_ALI_SKUS = { "sk-0062": "بندق", "sk-0063": "جوز هند", "sk-0064": "لوز", "sk-0065": "كاجو" };

        const DEFAULT_MINS = OWN ? Object.fromEntries(OWN.map(x => [x.sku, x.min])) : {
            "sk-0037": 7000, "sk-0040": 5000, "sk-0041": 500, "sk-0042": 7500, "sk-0066": 500,
            "sk-0067": 750, "sk-0071": 20000, "sk-0073": 10000, "sk-0075": 7000, "sk-0091": 1000,
            "sk-0092": 1000, "sk-0097": 6000, "sk-0099": 1500, "sk-0128": 100, "sk-0177": 150
        };
        const RESTOCK = OWN ? Object.fromEntries(OWN.map(x => [x.sku, { type: "cartons", pack: x.pack }])) : {
            "sk-0066": { type: "fixed", amount: 500, label: "جم" },
            "sk-0067": { type: "fixed", amount: 1000, label: "جم" },
            "sk-0073": { type: "topup", target: 20000 },
            "sk-0075": { type: "topup", target: 10000 },
            "sk-0071": { type: "topup", target: 52000, pack: 800, packLabel: "كيس" },
            "sk-0092": { type: "topup", target: 2500 },
            "sk-0091": { type: "topup", target: 3000 },
            "sk-0099": { type: "fixed", amount: 5, label: "كراتين" },
            "sk-0040": { type: "fixed", amount: 1, label: "كرتونة" },
            "sk-0097": { type: "fixed", amount: 6, label: "كراتين" }
        };

        const prefs = loadPrefs();
        let TARGET = prefs.target || 30;
        const perBatch = Object.assign({}, OM_ALI_DEFAULTS, prefs.perBatch || {});
        let PLATES = prefs.platesPerDay || 12;
        const perPlate = Object.assign({}, OM_ALI_PER_PLATE, prefs.perPlate || {});
        const monthNeed = key => PLATES * MONTH_DAYS * (perPlate[key] ?? 0);
        const minLevels = Object.assign({}, DEFAULT_MINS, prefs.minLevels || {});

        // صحون المركزي (centralStockItems بملف data.js): قسم لحاله آخر الصفحة، وبرّا القائمة لحد ما تتشغّل.
        // حدودها بمفتاح خاص، عشان ما تختلط مع حدود نفس الصنف بفرع ثاني على نفس الجهاز
        const CENTRAL = typeof centralStockItems !== "undefined" ? centralStockItems : [];
        const CENTRAL_SKUS = CENTRAL.map(x => x.sku.toLowerCase());
        CENTRAL.forEach(x => {
            RESTOCK[x.sku] = { type: "cartons", pack: x.pack };
            if (minLevels["central:" + x.sku] === undefined) minLevels["central:" + x.sku] = x.min;
        });
        let trackCentral = !!prefs.trackCentral;
        const isPaused = sku => !trackCentral && CENTRAL_SKUS.includes(sku.toLowerCase());

        const CATS = [
            { id: "nuts", kw: ["بندق", "جوز هند", "لوز", "كاجو", "فستق", "صنوبر", "مكسرات", "زبيب", "عين جمل"] },
            { id: "meat", kw: ["لحم", "لحمة", "فراخ", "دجاج", "كبدة", "سجق", "مفروم"] },
            { id: "dish", kw: ["طبق", "صحن", "اطباق", "أطباق"] },
            { id: "pack", kw: ["علبة", "علب", "معالق", "معلقة", "ملعقة", "شوك", "شوكة", "سكاكين", "كيس", "اكياس", "أكياس", "بلاستيك", "كوب", "اكواب", "أكواب", "غطاء", "اغطية", "أغطية", "شنطة"] },
            { id: "veg", kw: ["جزر", "بصل", "كرفس", "طماطم", "بندورة", "خيار", "بطاطس", "بطاطا", "ثوم", "فلفل", "كزبرة", "بقدونس", "نعناع", "ليمون", "خس", "كرنب", "ملفوف", "باذنجان", "كوسا"] }
        ];
        function categorize(name) { for (const c of CATS) { if (c.kw.some(k => name.includes(k))) return c.id; } return "other"; }

        function normalizeQty(qty, rawUnit) {
            const u = (rawUnit || "").trim().toUpperCase();
            if (u === "KG") return { qty: qty * 1000, unit: "جم" };
            if (u === "G") return { qty, unit: "جم" };
            if (u === "L") return { qty: qty * 1000, unit: "مل" };
            if (u === "ML") return { qty, unit: "مل" };
            if (u === "PC" || u === "PCS") return { qty, unit: "قطعة" };
            return { qty, unit: rawUnit || "وحدة" };
        }

        const fmt = n => Math.round(n).toLocaleString("en-US");
        const kgTxt = q => q >= 1000 ? ` (${(q / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} كجم)` : "";
        let ITEMS = [];
        let hasLive = false;
        let noStock = [];
        let shopListText = "";

        /* ═══ مصدر البيانات: systemData من تبويب الجرد ═══ */
        function buildItems() {
            const sys = (typeof systemData !== "undefined" && systemData) ? systemData : {};
            let fromSys = 0;
            ITEMS = CATALOG.map(([sku, name, unit, fallback]) => {
                let q = fallback, live = false;
                if (sys[sku] !== undefined) { q = sys[sku]; live = true; fromSys++; }
                const norm = normalizeQty(q, unit);
                return { name, sku, unit: norm.unit, qty: norm.qty, live };
            });
            hasLive = fromSys > 0;
            // بلا رصيد بالملف وبلا رقم احتياطي: ما منخمّن كمية
            noStock = ITEMS.filter(it => it.qty === null).map(it => it.name);
            ITEMS = ITEMS.filter(it => it.qty !== null);
            const note = document.getElementById("shopFileNote");
            const pill = document.getElementById("shopSrcPill");
            if (fromSys > 0) {
                note.textContent = "✓ الكميات مقروءة من ملف النظام المرفوع في تبويب الجرد (" + fromSys + " من " + CATALOG.length + " صنف)";
                note.className = "file-note ok";
                if (pill) pill.textContent = "📡 متصل · " + fromSys + " صنف";
            } else {
                note.textContent = "لم يُرفع ملف نظام بعد — ارفعه من تبويب «📋 الجرد» (📤 ارفع ملف النظام)" + (OWN ? "" : " · المعروض الآن آخر تقرير مدمج");
                note.className = "file-note err";
                if (pill) pill.textContent = "⏳ بانتظار ملف";
            }
        }

        // باقي مواد الجدول: أي صنف إله «حد أدنى» بجدول الجرد ورصيده بالنظام نزل عنه
        function belowFromTable() {
            const known = new Set(CATALOG.map(c => c[0]));
            const out = [];
            inventoryData.forEach((item, i) => {
                const sku = item.sku.toLowerCase(), q = systemData[sku];
                if (known.has(sku) || isPaused(sku) || !(minValues[i] > 0) || q === undefined || q >= minValues[i]) return;
                const unit = resultUnitOf(i), n = normalizeQty(q, unit), min = normalizeQty(minValues[i], unit).qty;
                const it = { name: item.name, sku, unit: n.unit, qty: n.qty, live: true };
                out.push({ ...it, min, cat: categorize(item.name), urgency: min - n.qty, plan: buyPlan(it, min) });
            });
            return out;
        }
        function renderCentralNote() {
            document.getElementById("centralNote").innerHTML = `<span><b>${trackCentral ? "✅ شغّالين" : "⏸️ جاهزين، مش شغّالين"}</b><small>${trackCentral ? "اللي بينزل عن حده بيطلع بأول الصفحة" : "حدودهم جاهزة، بس ما بيطلعوا بقائمة «لازم تشتري»"}</small></span><button type="button" onclick="toggleCentralTracking()">${trackCentral ? "وقّفهم" : "شغّلهم"}</button>`;
        }
        window.toggleCentralTracking = function () { trackCentral = !trackCentral; savePrefs(); window.refreshShopTab(); };
        window.sendShopList = function () { if (shopListText) sendWhatsApp(shopListText, "", "قائمة المشتريات"); };
        window.copyShopList = function (btn) {
            if (!shopListText) return;
            const done = () => { btn.textContent = "✅ انسخت"; setTimeout(() => { btn.textContent = "📋 نسخ القائمة"; }, 1500); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shopListText).then(done).catch(() => { fallbackCopy(shopListText); done(); });
            else { fallbackCopy(shopListText); done(); }
        };

        const itemKey = it => (CENTRAL_SKUS.includes(it.sku) ? "central:" : "") + (it.sku || it.name);
        const omKey = it => OM_ALI_SKUS[(it.sku || "").toLowerCase()] || Object.keys(OM_ALI_DEFAULTS).find(k => it.name.includes(k));

        function buyPlan(it, min) {
            const q = Math.max(0, it.qty);
            const r = RESTOCK[it.sku];
            if (r && r.type === "cartons") {
                const n = Math.ceil((min - q) / r.pack);
                return { qtyTxt: `+ ${fmt(n)} كرتونة`, sub: `الكرتونة ${fmt(r.pack)} — بيصير المجموع ${fmt(q + n * r.pack)}` };
            }
            if (r && r.type === "fixed") return { qtyTxt: `+ ${fmt(r.amount)} ${r.label}`, sub: "كمية ثابتة بكل عملية شراء" };
            if (r && r.type === "topup") {
                if (r.pack) {
                    const totalPacks = Math.round(r.target / r.pack);
                    const buyPacks = Math.max(0, totalPacks - Math.floor(q / r.pack));
                    return { qtyTxt: `+ ${fmt(buyPacks)} ${r.packLabel}`, sub: `ليصل الإجمالي ${fmt(totalPacks)} ${r.packLabel} (${fmt(r.target / 1000)} كجم) — الكيس ${fmt(r.pack)} جم` };
                }
                const need = Math.max(0, r.target - q);
                return { qtyTxt: `+ ${fmt(need)} ${it.unit}`, sub: `ليصل المجموع إلى ${fmt(r.target)} ${it.unit}` };
            }
            return { qtyTxt: `+ ${fmt(Math.ceil(min - q))} ${it.unit}`, sub: `ليرجع فوق الحد (${fmt(min)})` };
        }

        function makeLockable(inp) {
            // فاضية أو صفر: مفتوحة على طول. فيها رقم: دبل كليك للتعديل
            const lock = () => { const on = VIEW_ONLY || cellHasValue(inp); inp.readOnly = on; inp.classList.toggle("locked", on); inp.title = on ? "انقر مرتين للتعديل" : ""; };
            lock();
            const unlock = () => { inp.readOnly = false; inp.classList.remove("locked"); inp.focus(); inp.select && inp.select(); };
            inp.addEventListener("dblclick", unlock);
            let lastTap = 0;
            inp.addEventListener("touchend", e => { const now = Date.now(); if (now - lastTap < 350) { e.preventDefault(); unlock(); } lastTap = now; });
            inp.addEventListener("blur", lock);
        }

        function render() {
            document.getElementById("targetB").value = PLATES;
            const groups = { nuts: [], veg: [], meat: [], dish: [], pack: [], other: [], central: [] };
            ITEMS.forEach(it => groups[CENTRAL_SKUS.includes(it.sku) ? "central" : categorize(it.name)].push(it));

            const omRows = [];
            groups.nuts.forEach(it => {
                const key = omKey(it);
                if (!key) return;
                const per = perPlate[key] ?? 0;
                const qty = Math.max(0, it.qty);
                const month = monthNeed(key);
                omRows.push({ ...it, key, per, month, days: per > 0 ? Math.floor(qty / (per * PLATES)) : Infinity, need: Math.max(0, month - qty) });
            });
            document.querySelectorAll("#shopTab .buybox.om, #shopTab .om-calc").forEach(n => n.classList.toggle("hidden", !!OWN));
            const minD = omRows.length ? Math.min(...omRows.map(r => r.days)) : 0;
            const bott = omRows.find(r => r.days === minD);

            const toBuy = omRows.filter(r => r.need > 0).sort((a, b) => b.need - a.need);
            const ul = document.getElementById("omShopList");
            const foot = document.getElementById("omShopFoot");
            // كم يوم بتكفي أم علي: حسب الصنف الأقل (العائق) — صحون اليوم × غرامات الصحن
            const dEl = document.getElementById("omDays");
            if (dEl) {
                if (!omRows.length || minD === Infinity) { dEl.innerHTML = ""; }
                else {
                    const plates = Math.min(...omRows.filter(r => r.per > 0).map(r => Math.floor(Math.max(0, r.qty) / r.per)));
                    const dc = minD <= 0 ? "d-buy" : minD < 7 ? "d-warn" : "d-ok";
                    dEl.className = "om-days " + dc;
                    dEl.innerHTML = `🍮 أم علي بتكفي <b>${fmt(minD)}</b> يوم <small>(${fmt(plates)} صحن على ${fmt(PLATES)} صحن باليوم — حسب ${bott.name}، الأقل)</small>`;
                }
            }
            if (!omRows.length) { ul.innerHTML = `<div class="allok">ما لقيت مكسرات أم علي في البيانات</div>`; foot.textContent = ""; }
            else if (toBuy.length === 0) {
                ul.innerHTML = `<div class="allok">✓ ما تحتاج تشتري شيء — المخزون بيغطي شهر (${fmt(PLATES)} صحن باليوم)</div>`;
                foot.textContent = `المخزون الحالي بيكفي ${fmt(minD)} يوم`;
            } else {
                ul.innerHTML = toBuy.map(r => `<li><b>${r.name}<span class="have">الشهر بدو ${fmt(r.month)} جم${kgTxt(r.month)} · عندك ${fmt(Math.max(0, r.qty))} جم — بيكفي ${fmt(r.days)} يوم</span></b><span class="qb">+ ${fmt(Math.ceil(r.need))} جم</span></li>`).join("");
                foot.textContent = `شراء شهر = ${fmt(PLATES)} صحن × ${MONTH_DAYS} يوم = ${fmt(PLATES * MONTH_DAYS)} صحن ناقص اللي عندك · المخزون بيكفي ${fmt(minD)} يوم بس — العائق: ${bott.name}`;
            }

            renderOmCalc();

            // ─── أول مربع: كل صنف تحت الحد الأدنى (مع مكسرات أم علي اللي ما بتغطي الشهر)، مقسوم حسب التصنيف ───
            const below = [];
            omRows.forEach(r => {
                if (r.need > 0) below.push({ ...r, cat: "nuts", urgency: r.need, plan: { qtyTxt: `+ ${fmt(Math.ceil(r.need))} جم`, sub: `أم علي: الشهر بدو ${fmt(r.month)} جم — بيكفي ${fmt(r.days)} يوم` } });
            });
            ITEMS.forEach(it => {
                if (omKey(it) || isPaused(it.sku)) return;
                const min = minLevels[itemKey(it)] ?? 0;
                if (min > 0 && it.qty < min) below.push({ ...it, min, cat: categorize(it.name), urgency: min - it.qty, plan: buyPlan(it, min) });
            });
            const CAT_LABELS = [["nuts", "🥜 مكسرات"], ["veg", "🥕 خضروات"], ["meat", "🥩 لحوم"], ["dish", "🍽️ أطباق وصحون"], ["pack", "📦 تعبئة وبلاستيك"], ["other", "🧺 أخرى"]];
            below.push(...belowFromTable());
            const nc = document.getElementById("needCount");
            if (nc) nc.textContent = below.length ? below.length + " صنف" : "";
            const bySection = CAT_LABELS.map(([cid, lbl]) => [lbl, below.filter(r => r.cat === cid).sort((x, y) => y.urgency - x.urgency)]).filter(s => s[1].length);
            shopListText = !below.length ? "" : [`*مشتريات — ${window.BRANCH_NAME || ""}*`, new Date().toLocaleDateString("ar-EG-u-nu-latn", { dateStyle: "medium" }),
                ...bySection.flatMap(([lbl, arr]) => ["", `*${lbl}*`, ...arr.map(r => `\u200F• ${r.name}: ${r.plan.qtyTxt.replace(/^\+\s*/, "")}`)])].join("\n");
            document.getElementById("needBtns").classList.toggle("hidden", !below.length);
            renderCentralNote();
            document.getElementById("otherShopList").innerHTML = (!hasLive ? `<div class="old-data">⚠️ ما في ملف نظام مرفوع — ${OWN ? "ارفعه من تبويب الجرد عشان تطلع المشتريات" : "الأرقام تحت من تقرير قديم، ارفع الملف قبل ما تشتري"}</div>`
                : noStock.length ? `<div class="old-data">⚠️ ما إلهم رصيد بالملف: ${noStock.join("، ")}</div>` : "") + (!ITEMS.length ? "" : below.length === 0
                ? `<div class="allok">✓ لا يوجد — كل الأصناف فوق حدها الأدنى</div>`
                : bySection.map(([lbl, arr]) => {
                    return `<div class="need-cat"><div class="cat-head">${lbl}<span class="c">${arr.length}</span></div><ul>` +
                        arr.map(r => `<li><b>${r.name}<span class="have">عندك ${fmt(r.qty)} ${r.unit}${r.min ? ` · الحد ${fmt(r.min)}` : ""}${r.qty < 0 ? ' · رصيد سالب — جرد!' : ''}${hasLive && !r.live ? ' · مش بالملف، رقم قديم' : ''}</span><span class="have">${r.plan.sub}</span></b><span class="qb">${r.plan.qtyTxt}</span></li>`).join("") +
                        `</ul></div>`;
                }).join(""));

            const needOf = it => {
                const k = omKey(it);
                if (k) return Math.max(0, monthNeed(k) - Math.max(0, it.qty));
                const min = minLevels[itemKey(it)] ?? 0;
                return min > 0 ? Math.max(0, min - it.qty) : (it.qty < 0 ? 1 : 0);
            };
            const sortByNeed = arr => arr.sort((a, b) => {
                const oa = omKey(a) ? 1 : 0, ob = omKey(b) ? 1 : 0;
                if (oa !== ob) return ob - oa;
                return needOf(b) - needOf(a) || a.qty - b.qty;
            });

            sortByNeed(groups.nuts);
            document.getElementById("sec-nuts").classList.toggle("hidden", !groups.nuts.length);
            document.getElementById("cnt-nuts").textContent = groups.nuts.length + " صنف";
            document.getElementById("nutsList").innerHTML = groups.nuts.map(it => {
                const key = omKey(it);
                if (!key) return simpleRow(it);
                const per = perPlate[key] ?? 0;
                const qty = Math.max(0, it.qty);
                const month = monthNeed(key);
                const days = per > 0 ? Math.floor(qty / (per * PLATES)) : Infinity;
                const need = Math.max(0, month - qty);
                let cls = "ok", label = "تمام ✓";
                if (days <= 0) { cls = "buy"; label = "اشترِ فورًا"; }
                else if (days < MONTH_DAYS) { cls = "warn"; label = "قرّب يخلص"; }
                const pct = Math.min(100, (days / (MONTH_DAYS * 1.5)) * 100);
                const isBn = bott && key === bott.key;
                const line = need > 0
                    ? `<div class="buyline">🛒 اشترِ ${fmt(Math.ceil(need))} جم — الشهر بدو ${fmt(month)} جم${kgTxt(month)}</div>`
                    : `<div class="okline">✓ بيغطي الشهر (${fmt(month)} جم)</div>`;
                return `<div class="item ${isBn ? 'bottleneck' : ''}">${isBn ? '<span class="crown">العائق الأساسي</span>' : ''}<div class="row1"><div><div class="iname">${it.name}</div><div class="iqty">متوفر <b>${fmt(qty)}</b> جم${kgTxt(qty)}${it.qty < 0 ? ' — رصيد سالب!' : ''}</div></div><span class="badge b-${cls}">${label}</span></div><div class="calc-row"><label for="pb_${key}">لكل صحن:</label><input type="number" id="pb_${key}" data-key="${key}" value="${per}" min="0" step="1"><span>جم <span class="lock-hint">🔒 نقرتين للتعديل</span></span><span class="batches"><b>${days === Infinity ? '—' : fmt(days)}</b><small>يوم</small></span></div><div class="gauge g-${cls}"><i style="width:${pct}%"></i></div>${line}</div>`;
            }).join("");

            document.querySelectorAll('#nutsList input[data-key]').forEach(inp => {
                makeLockable(inp);
                inp.addEventListener("change", e => { perPlate[e.target.dataset.key] = Math.max(0, parseFloat(e.target.value) || 0); savePrefs(); render(); });
            });

            fill("veg", sortByNeed(groups.veg));
            fill("meat", sortByNeed(groups.meat));
            fill("dish", sortByNeed(groups.dish));
            fill("pack", sortByNeed(groups.pack));
            fill("other", sortByNeed(groups.other));
            fill("central", groups.central);

            const chipsDef = [["sec-nuts", "🥜 مكسرات", groups.nuts.length], ["sec-veg", "🥕 خضروات", groups.veg.length], ["sec-meat", "🥩 لحوم", groups.meat.length], ["sec-dish", "🍽️ أطباق", groups.dish.length], ["sec-pack", "📦 تعبئة", groups.pack.length], ["sec-other", "🧺 أخرى", groups.other.length], ["sec-central", "🏬 المركزي", groups.central.length]];
            document.getElementById("chips").innerHTML = chipsDef.filter(c => c[2] > 0).map(([id, t, c]) => `<a class="chip" href="#${id}">${t} <span class="c">${c}</span></a>`).join("");

            const negs = ITEMS.filter(i => i.qty < 0 && !isPaused(i.sku));
            const nw = document.getElementById("negWarn");
            if (negs.length) { nw.classList.remove("hidden"); document.getElementById("negTxt").textContent = negs.map(n => `${n.name} (${fmt(n.qty)})`).join("، "); }
            else nw.classList.add("hidden");
        }

        /* حاسبة أم علي: الكمية الحالية + اللي رح تشتريه هلق (بالكيلو) = كم يوم بتكفي، حسب الصنف الأقل */
        const OM_CALC_KEYS = ["كاجو", "بندق", "لوز", "جوز هند"];
        const omBuyKg = {};
        const omHave = key => { const it = ITEMS.find(x => omKey(x) === key); return it ? Math.max(0, it.qty) : 0; };
        function renderOmCalc() {
            const note = document.getElementById("omNote");
            if (!note) return;
            const total = OM_CALC_KEYS.reduce((s, k) => s + (perPlate[k] ?? 0), 0);
            note.innerHTML = `📝 كل صحن أم علي بيستهلك: ${OM_CALC_KEYS.map(k => `${k} <b>${fmt(perPlate[k] ?? 0)}</b> غ`).join(" · ")} — المجموع <b>${fmt(total)}</b> غ مكسرات للصحن`;
            document.getElementById("omCalcRows").innerHTML = `<div class="oc-row oc-head"><span>الصنف</span><span>عندك</span><span>رح تشتري (كغ)</span><span>بيكفي</span></div>` +
                OM_CALC_KEYS.map((k, i) => `<div class="oc-row"><span class="oc-name">${k}</span><span>${fmt(omHave(k))} غ</span><span><input type="number" inputmode="decimal" id="omBuy_${i}" data-k="${k}" min="0" step="0.25" placeholder="0" value="${omBuyKg[k] || ""}"></span><span id="omCalcD_${i}">—</span></div>`).join("");
            document.querySelectorAll("#omCalcRows input[data-k]").forEach(inp => inp.addEventListener("input", e => { omBuyKg[e.target.dataset.k] = Math.max(0, parseFloat(e.target.value) || 0); updateOmCalc(); }));
            updateOmCalc();
        }
        function updateOmCalc() {
            const rows = OM_CALC_KEYS.map((k, i) => {
                const per = perPlate[k] ?? 0, tot = omHave(k) + (omBuyKg[k] || 0) * 1000;
                const plates = per > 0 ? Math.floor(tot / per) : Infinity;
                const days = per > 0 ? Math.floor(plates / PLATES) : Infinity;
                const el = document.getElementById("omCalcD_" + i);
                if (el) el.innerHTML = days === Infinity ? "—" : `<b>${fmt(days)}</b> يوم<small>${fmt(tot)} غ</small>`;
                return { k, plates, days };
            }).filter(r => r.days !== Infinity);
            const res = document.getElementById("omCalcResult");
            if (!rows.length) { res.innerHTML = ""; return; }
            const min = rows.reduce((a, b) => b.days < a.days ? b : a);
            const bought = OM_CALC_KEYS.some(k => omBuyKg[k] > 0);
            res.className = "oc-result " + (min.days <= 0 ? "d-buy" : min.days < 7 ? "d-warn" : "d-ok");
            res.innerHTML = `🍮 ${bought ? "بعد الشراء" : "بدون شراء"} أم علي بتكفي <b>${fmt(min.days)}</b> يوم <small>${fmt(min.plates)} صحن على ${fmt(PLATES)} باليوم — حسب ${min.k}، الأقل</small>`;
        }

        function simpleRow(it) {
            const key = itemKey(it);
            const min = minLevels[key] ?? 0;
            const neg = it.qty < 0;
            const below = min > 0 && it.qty < min;
            const badge = neg ? `<span class="badge b-buy">جرد خاطئ</span>` : below ? `<span class="badge b-warn">تحت الحد</span>` : `<span class="badge b-ok">متوفر</span>`;
            const plan = below ? buyPlan(it, min) : null;
            const needTxt = plan ? `<span class="need">🛒 ${plan.qtyTxt}</span>` : "";
            return `<div class="srow"><div class="top"><div><div class="iname">${it.name}</div><div class="iqty">${it.sku || ""}${it.live ? "" : " · رقم قديم"}</div></div><div class="left"><div><span class="q ${neg ? 'neg' : ''}">${fmt(it.qty)}</span> <span class="u">${it.unit}</span>${it.unit === "جم" ? `<span class="u">${kgTxt(it.qty)}</span>` : ""}</div>${badge}</div></div><div class="minrow"><label for="min_${key}">الحد الأدنى:</label><input type="number" id="min_${key}" data-minkey="${key}" value="${min || ""}" placeholder="0" min="0"><span>${it.unit}</span>${needTxt}</div></div>`;
        }
        function fill(id, arr) {
            const sec = document.getElementById("sec-" + id);
            const list = document.getElementById(id + "List");
            const cnt = document.getElementById("cnt-" + id);
            if (!arr.length) { sec.classList.add("hidden"); return; }
            sec.classList.remove("hidden");
            cnt.textContent = arr.length + " صنف";
            list.innerHTML = arr.map(simpleRow).join("");
            list.querySelectorAll("input[data-minkey]").forEach(inp => {
                makeLockable(inp);
                inp.addEventListener("change", e => { minLevels[e.target.dataset.minkey] = Math.max(0, parseFloat(e.target.value) || 0); savePrefs(); render(); });
            });
        }

        document.getElementById("targetB").addEventListener("change", e => {
            PLATES = Math.max(1, parseFloat(e.target.value) || 12);
            savePrefs(); render();
        });

        window.refreshShopTab = function () { buildItems(); render(); };
        buildItems(); render();

        /* استرجاع آخر تبويب مفتوح */
        try { if (localStorage.getItem((window.BRANCH_ID==='marj'?'activeTab_marj_v1':'activeTab_v1')) === 'shop') switchMainTab('shop'); } catch (e) {}
    })();
    
    /* تنقل الفروع + لينك تقرير مستويات المخزون بفوديكس (مفلتر على الفرع إذا معروف) */
    (function () {
        const FOODICS_LEVELS = {
            gardens: 'https://console.foodics.com/reports/inventory-levels?filter%5Bbranches%5D%5B0%5D=9c0a203d-abfc-4294-b187-ca87f6a6f109',
            central: 'https://console.foodics.com/reports/inventory-levels?filter%5Bbranches%5D%5B0%5D=9c0a203d-ae38-47af-b92d-e82b529db298'
        };
        const b = window.BRANCH_ID || 'gardens';
        document.querySelectorAll('#branchNav a[data-branch]').forEach(a => {
            if (a.dataset.branch === b) a.classList.add('current');
            else a.addEventListener('click', e => { e.preventDefault(); confirmBranchNav(a); });
        });
        const l = document.getElementById('foodicsLevelsLink');
        if (l && FOODICS_LEVELS[b]) l.href = FOODICS_LEVELS[b];
    })();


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
