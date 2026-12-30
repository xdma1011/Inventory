// لوحة الأرقام وقفل الخانات والأدوات والأعمدة — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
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
            document.querySelectorAll('#toolsPanel .tools-group .btn').forEach(btn => {
                if (btn.id === 'diffShareBtn') return; // ظهورها حسب دعم الجهاز للمشاركة
                const extra = (btn.dataset.search || '').toLowerCase();
                const match = !q || btn.textContent.toLowerCase().includes(q) || extra.includes(q);
                btn.style.display = match ? '' : 'none';
            });
            document.querySelectorAll('#toolsPanel .tools-group').forEach(g => {
                g.hidden = !!q && ![...g.querySelectorAll('.btn')].some(b => b.style.display !== 'none');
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
            const m = (el.id || '').match(/^c?input(\d+)-/), k = m ? parseInt(m[1]) : 0;
            const grp = k === CARTON_K ? 'carton' : PKG_KS.includes(k) ? 'pkg' : UNIT_KS.includes(k) ? 'unit' : '';
            document.querySelectorAll('#opBar .op-nav').forEach(b => b.classList.toggle('active', b.dataset.kind === grp));
            const gn = groupNames(idx);
            document.getElementById('opPkgLbl').textContent = gn.pkg.one;
            document.getElementById('opUnitLbl').textContent = gn.unit.one;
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
                // بطاقة مفتوحة؟ ارجع لقائمة الأصناف
                if (document.getElementById('cardsTab').style.display !== 'none' && document.getElementById('itemCard').style.display !== 'none') {
                    backToCardList();
                    history.pushState({ trap: 1 }, '', location.href);
                    return;
                }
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
            const ks = startN === 1 ? PKG_KS : startN === CARTON_K ? [CARTON_K] : UNIT_KS;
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
                if (t) { openPadFor(t); return; }
                const live = document.querySelector('#opBar .op-live');
                live.classList.remove('flash'); void live.offsetWidth; live.classList.add('flash');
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
            if (supUse[idx]) return false;
            for (const k of ALL_KS) {
                const el = document.getElementById(`input${k}-${idx}`);
                if (el && String(el.value || '').trim() !== '') return false;
            }
            return true;
        }
        function getUncountedItems() {
            const list = [];
            inventoryData.forEach((it, i) => { if (!removed[i] && isItemUncounted(i)) list.push({ it, i }); });
            return list;
        }
        function openUncountedModal() {
            const list = getUncountedItems();
            document.getElementById('uncountedTitle').textContent = `📭 لسا ما اتعد (${list.length} من ${activeCount()})`;
            const box = document.getElementById('uncountedList');
            box.innerHTML = list.length
                ? list.map(({ it, i }) => `<div class="uncounted-row" onclick="jumpToUncountedItem(${i})"><span>${it.name}</span><span class="uncounted-sku">${it.sku}</span></div>`).join('')
                : '<div class="bc-empty">🎉 كل المواد اتعدّت</div>';
            document.getElementById('uncountedModal').classList.add('show');
        }
        function closeUncountedModal() { document.getElementById('uncountedModal').classList.remove('show'); }
        function jumpToUncountedItem(idx) {
            closeUncountedModal();
            openCardFromBoard(idx);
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


