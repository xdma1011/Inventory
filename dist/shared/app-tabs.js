// الوضع الليلي والتنقل بين التبويبات — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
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
            setTimeout(() => { const si = document.getElementById('searchInput'); if (si && document.querySelector('.container') && document.querySelector('.container').style.display !== 'none' && isDesktopPointer()) si.focus(); }, 400); // على الموبايل كان يفتح الكيبورد لحاله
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
                    else if (b.dataset.op === 'next') padNextItem();
                    else if (b.classList.contains('op-nav')) goToGroupCell({ goPkg: 1, goUnit: 5, goCarton: CARTON_K }[b.dataset.op]);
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

