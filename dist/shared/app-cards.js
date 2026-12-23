// تبويب البطاقات — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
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
            if (!document.getElementById('cardSearchInput').value.trim()) return; // القائمة الكاملة معروضة: إنتر بلا بحث ما بيفتح شي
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
            showCardListBar(!q);
            if (!q) { renderCardList(); return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                
                .slice(0, 30);
            res.innerHTML = matches.length
                ? matches.map(({ i }) => cardListRow(i)).join('')
                : '<div class="bc-empty">لا نتائج</div>';
        }
        // ═══════════ ☰ قائمة الأصناف: كل الصنف بترتيب الشيت مع حالته، والتنقل بين البطاقات بلا بحث ═══════════
        let cardFilter = 'all'; // all = الكل، left = لسا ما انعد، diff = فيه فرق
        function passesCardFilter(i, f) {
            if (f === 'left') return isItemUncounted(i);
            if (f === 'diff') { const d = liveDiffInfo(i); return d.has && d.cls !== 'diff-flat'; }
            return true;
        }
        function showCardListBar(on) { document.getElementById('cardListBar').style.display = on ? '' : 'none'; }
        function cardListRow(i) {
            const it = inventoryData[i], done = !isItemUncounted(i), d = liveDiffInfo(i);
            const total = document.getElementById(`result-${i}`).textContent;
            return `<div class="csr-row" role="button" onclick="openItemCard(${i})"><span class="csr-state ${done ? 'done' : ''}" aria-label="${done ? 'انعد' : 'ما انعد'}">${done ? '✓' : ''}</span>` +
                `<span class="csr-main">${it.name}<small class="csr-sku">${it.sku}</small></span>` +
                (done ? `<span class="csr-num"><b dir="ltr">${total}</b>${d.has ? `<small class="${d.cls}" dir="ltr">${d.text}</small>` : ''}</span>` : '') + '</div>';
        }
        function renderCardList() {
            const all = inventoryData.map((_, i) => i), left = all.filter(isItemUncounted).length, n = all.length;
            document.getElementById('clFill').style.width = (n ? (n - left) / n * 100 : 0) + '%';
            document.getElementById('clText').textContent = `انعد ${n - left} من ${n}`;
            const label = { all: 'الكل', left: 'لسا ما انعد', diff: 'فيه فرق' };
            document.querySelectorAll('#cardListBar [data-f]').forEach(b => {
                const f = b.dataset.f, on = f === cardFilter;
                b.textContent = `${label[f]} ${all.filter(i => passesCardFilter(i, f)).length}`;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            const res = document.getElementById('cardSearchResults');
            if (cardViewMode === 'grid') { res.innerHTML = ''; return; }
            const shown = all.filter(i => passesCardFilter(i, cardFilter));
            res.innerHTML = shown.length
                ? shown.map(i => (cardFilter === 'all' && sectionStarts[i] ? `<div class="csr-sec">${sectionStarts[i]}</div>` : '') + cardListRow(i)).join('')
                : `<div class="bc-empty">${cardFilter === 'left' ? '🎉 كل الأصناف انعدّت' : 'ما في أصناف فيها فرق'}</div>`;
        }
        // بعد أي تحديث (رفع ملف، مزامنة...): القائمة بتتجدد بس لما تكون هي المعروضة
        function refreshCardList() {
            if (document.getElementById('cardsTab').style.display === 'none' || document.getElementById('itemCard').style.display !== 'none') return;
            if (cardViewMode === 'single' && !document.getElementById('cardSearchInput').value.trim()) renderCardList();
        }
        function setCardFilter(f) {
            cardFilter = f;
            if (cardViewMode === 'grid') toggleCardViewMode(); else renderCardList();
        }
        function backToCardList() {
            const last = cardIdx;
            closePad();
            document.getElementById('cardSearchInput').value = '';
            cardSearchLive();
            const row = document.querySelector(`#cardSearchResults .csr-row[onclick="openItemCard(${last})"]`);
            if (row) { row.scrollIntoView({ block: 'center' }); row.classList.add('last'); }
        }
        function closePad() {
            document.getElementById('opBar').classList.remove('show');
            if (opBarTarget) opBarTarget.blur();
            opBarTarget = null;
            restoreTempInputModes();
        }
        // التالي بيمشي حسب الفلتر المختار. السابق بيرجع بترتيب الشيت، عشان تقدر ترجع لصنف لسا عادّه
        function cardNeighbor(idx, dir) {
            const n = inventoryData.length, f = dir < 0 && cardFilter === 'left' ? 'all' : cardFilter;
            for (let i = idx + dir; i >= 0 && i < n; i += dir) if (passesCardFilter(i, f)) return i;
            if (f === 'left') for (let i = 0; i < idx; i++) if (passesCardFilter(i, f)) return i; // اللي تخطّاهم بالأول
            return null;
        }
        function goCard(dir, withPad) {
            const next = cardIdx === null ? null : cardNeighbor(cardIdx, dir);
            if (next === null) {
                closePad();
                showToast(dir < 0 ? 'هاد أول صنف' : cardFilter === 'left' ? '🎉 ما ضل أصناف بدها عد' : 'هاد آخر صنف', 'success');
                return;
            }
            if (!withPad) closePad();
            openItemCard(next, !!withPad);
            const a = document.activeElement;
            if (withPad && !(a && a.id && a.id.startsWith('cinput'))) closePad(); // كل خاناته مقفلة
        }
        // «الصنف التالي» على اللوحة: بيعتمد الخانة وبيفتح أول خانة فاضية بالصنف اللي بعده
        function padNextItem() {
            const m = opBarTarget && opBarTarget.id.match(/^cinput(\d+)-(\d+)$/);
            if (!m) return;
            const src = document.getElementById(`input${m[1]}-${m[2]}`);
            if (cellHasValue(src)) lockInput(src);
            goCard(1, true);
        }
        // كبسة وحدة على خانة مقفلة: بنحكيله كيف تنفتح بدل ما يبين إنها معلّقة
        document.addEventListener('click', e => {
            const el = e.target;
            if (VIEW_ONLY || !el.matches || !el.matches('input[id^="cinput"]') || !el.readOnly) return;
            setTimeout(() => { if (el.isConnected && el.readOnly) showToast('🔒 مقفلة — اكبس عليها مرتين لتعدّلها', 'warning'); }, 550);
        });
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
                if (btn) btn.textContent = '☰ قائمة';
                buildGridView(document.getElementById('cardSearchInput').value);
            } else {
                clearGridView();
                if (btn) btn.textContent = '🔲 شبكة';
                cardSearchLive();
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
                if (btn) btn.textContent = '🔲 شبكة';
            }
            cardIdx = idx;
            const item = inventoryData[idx];
            document.getElementById('cardSearchResults').innerHTML = '';
            showCardListBar(false);
            document.getElementById('itemCard').style.display = '';
            window.scrollTo(0, 0); // ممكن نكون نازلين بالقائمة
            document.getElementById('icardPos').textContent = `${idx + 1} / ${inventoryData.length}`;
            const noteEl = document.getElementById('icardNote');
            noteEl.hidden = !item.note;
            noteEl.textContent = item.note ? '📌 ' + item.note : '';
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
                if (!vals.length || (vals.length === 1 && /^[\d.]+$/.test(vals[0]))) return ''; // رقم واحد: مكتوب بالخانة أصلاً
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
                d.innerHTML = `<small>الفرق</small><b dir="ltr">${v === null ? '—' : (v > 0 ? '+' : '') + raw}</b>`;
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
                    pd.innerHTML = `الجرد السابق: <bdi dir="ltr">${fmt(prevTotal)}</bdi> (<bdi dir="ltr">${sign}${fmt(pdiff)}</bdi>)`;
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
            if (cardIdx === null || !card || card.style.display === 'none') { cardSearchLive(); return; }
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

