// الفروقات: الجدول والصورة ورسائل الواتساب والأرقام غير المنطقية — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
        // ═══════════ 🖼️ صورة الفروقات (الاسم + الفرق) للتدقيق — قراءة فقط، ما بتغيّر أي قيمة ═══════════
        // الترتيب: الصحون والماتركس والمياه، بعدها أصناف diffPhotoPriority، وبعدها الباقي — وكل مجموعة من الأكبر للأصغر بالقيمة المطلقة
        // بتجمع الفروقات مرتبة — مشتركة بين الصورة ورسالة الواتساب
        function collectDiffRows(quiet) { // quiet = لجدول الشاشة: بلا تنبيهات، وبيرجع حتى لو ما في ولا فرق
            if (!Object.keys(systemData || {}).length) { if (!quiet) showToast('ارفع بيانات النظام أول عشان تنحسب الفروقات', 'error'); return null; }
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
                const row = { idx: i, qty, sys, name: it.name, diff, unit: UNIT_AR[resultUnitOf(i)] || resultUnitOf(i) };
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
            if (!quiet && !top.length && !rest.length && !dishes.length) { showToast('✅ ما في ولا فرق — كل الأصناف متطابقة', 'success'); return null; }
            const diffCount = top.length + rest.length + dishes.filter(r => Math.abs(r.diff) >= 0.005).length;
            return { top, rest, zero, noSys, pairs, dishes, diffCount, zeroRows };
        }
        // ═══════════ 📋 جدول الفروقات على الشاشة — نفس أقسام وترتيب رسالة السوبر فايزر ═══════════
        const INV_VIEW_LS_KEY = 'invView_v1';
        let invView = FORCE_VIEW_PARAM ? 'sup' : 'board'; // رابط المراجعة: خانات السوبر فايزر أول، والفروقات بعد ما ينجلب جرده
        const boardOpen = {}; // أي قسم فتحه أو سكّره المستخدم بيضل على حاله مع كل تحديث
        function setInvView(v) {
            invView = v === 'table' || v === 'neg' || (v === 'sup' && (FORCE_VIEW_PARAM || !VIEW_ONLY)) || (v === 'buy' && FORCE_VIEW_PARAM) ? v : 'board';
            if (!FORCE_VIEW_PARAM) try { localStorage.setItem(INV_VIEW_LS_KEY, invView); } catch (e) {}
            applyInvView();
        }
        function applyInvView() {
            document.querySelector('.container').dataset.view = invView;
            [['segBoard', 'board'], ['segTable', 'table'], ['segNeg', 'neg'], ['segSup', 'sup'], ['segBuy', 'buy']].forEach(([id, v]) => {
                const b = document.getElementById(id);
                b.classList.toggle('active', invView === v);
                b.setAttribute('aria-pressed', String(invView === v));
            });
            if (invView === 'table') { updateSectionStickyOffset(); updatePin2Offset(); } // القياسات ما بتزبط والجدول مخفي
            else renderDiffBoard();
        }
        // كل تعديل بيمر من updateDiffSummary، فبنجمّع التحديثات بدل ما نعيد الرسم مع كل صنف
        let viewsTimer = null;
        function scheduleViewsRefresh() {
            clearTimeout(viewsTimer);
            viewsTimer = setTimeout(() => { renderCountStatus(); renderDiffBoard(); refreshCardList(); }, 120);
        }
        function openCardFromBoard(idx) { if (FORCE_VIEW_PARAM) return; switchMainTab('cards'); openItemCard(idx); }
        function renderDiffBoard() {
            const box = document.getElementById('diffBoard');
            if (!box) return;
            updateMissingCount();
            if (invView === 'table' || document.querySelector('.container').style.display === 'none') return;
            if (invView === 'neg') { renderMissingEntries(box); return; }
            if (invView === 'sup') { renderSupList(); return; }
            if (invView === 'buy') { renderSupBuy(); return; }
            const d = collectDiffRows(true);
            if (!d) {
                box.innerHTML = `<div class="db-empty"><b>ما في ملف نظام مرفوع</b><p>${VIEW_ONLY ? 'لما ينرفع الملف بتطلع الفروقات هون.' : 'اكبس «📤 ارفع ملف النظام» وبتطلع الفروقات هون.'}</p></div>`;
                return;
            }
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            const hit = r => !q || itemMatchesSearch(inventoryData[r.idx], q);
            const same = r => Math.abs(r.diff) < 0.005;
            const byAbs = (x, y) => Math.abs(y.diff) - Math.abs(x.diff);
            const num = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
            const tone = v => Math.abs(v) < 0.005 ? 'zero' : v > 0 ? 'pos' : 'neg';
            const line = r => `<button type="button" class="db-row" onclick="openCardFromBoard(${r.idx})">
                <span class="db-name">${r.name}${isItemTouched(r.idx) ? '' : '<small>ما انعد</small>'}${supUse[r.idx] ? `<em>🍳 منها <bdi dir="ltr">${num(supTotals[r.idx])}</bdi> للسوبر فايزر</em>` : ''}</span>
                <span class="db-n" dir="ltr">${num(r.qty)}</span><span class="db-n" dir="ltr">${num(r.sys)}</span>
                <span class="db-d ${tone(r.diff)}"><b dir="ltr">${same(r) ? '✓' : diffNum(r)}</b>${same(r) ? '' : `<small>${r.unit}</small>`}</span></button>`;
            const section = (key, title, rows, openByDefault) => {
                rows = rows.filter(hit);
                if (!rows.length) return '';
                const open = q ? true : key in boardOpen ? boardOpen[key] : openByDefault;
                return `<details class="db-sec" data-key="${key}" ${open ? 'open' : ''}><summary>${title}<span class="db-count">${rows.length}</span></summary>
                    <div class="db-head"><span>الصنف</span><span>الجرد</span><span>النظام</span><span>الفرق</span></div>${rows.map(line).join('')}</details>`;
            };
            const pairs = q || !d.pairs.length ? '' : `<details class="db-sec" data-key="pairs" ${boardOpen.pairs === false ? '' : 'open'}><summary>${PAIRS_TITLE}</summary>${d.pairs.map(pr =>
                `<div class="db-pair"><b>${pr.title}</b><span class="db-d ${tone(pr.net.diff)}"><b dir="ltr">${diffNum(pr.net)}</b><small>${pr.net.unit}</small></span><p>${pr.parts.map(x => `${x.name} <bdi dir="ltr">${diffNum(x)}</bdi>`).join(' · ')}</p></div>`).join('')}</details>`;
            const secs = section('dishOk', '✅ صحون مطابقة', d.dishes.filter(same), false)
                + section('dishDiff', '❌ صحون فيها فرق', d.dishes.filter(r => !same(r)).sort(byAbs), true)
                + section('itemOk', '✅ مواد مطابقة', d.zeroRows, false)
                + section('itemDiff', '❌ مواد فيها فرق', d.top.concat(d.rest).sort(byAbs), true) + pairs;
            box.innerHTML = `<div class="db-stats">
                    <div><b>${d.diffCount}</b><span>فيه فرق</span></div>
                    <div><b>${d.zero}</b><span>مطابق</span></div>
                    <button type="button" onclick="openUncountedModal()"><b>${getUncountedItems().length}</b><span>لسا ما انعد</span></button>
                    <button type="button" onclick="openOddModal()"><b>${collectOddRows().rows.length}</b><span>غير منطقي</span></button>
                </div>${secs || `<div class="db-empty"><b>${q ? 'ما في نتائج' : 'ما في ولا فرق'}</b></div>`}
                <p class="db-foot">الفرق = الجرد − النظام${d.noSys ? ` · ${d.noSys} صنف ما إله رصيد بالنظام` : ''}${FORCE_VIEW_PARAM ? '' : ' · اكبس على أي صنف لتفتح بطاقته'}</p>`;
            bindBoardSections(box, q);
        }
        // ═══════════ ⚠️ «غير مدخل»: رصيد النظام بالسالب = فاتورة أو تحويل أو إنتاج ناسيينه ═══════════
        function renderMissingEntries(box) {
            const d = collectNegatives();
            if (!d) {
                box.innerHTML = `<div class="db-empty"><b>ما في ملف نظام مرفوع</b><p>${VIEW_ONLY ? 'لما ينرفع الملف بتطلع السوالب هون.' : 'اكبس «📤 ارفع ملف النظام» وبتطلع السوالب هون.'}</p></div>`;
                return;
            }
            const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            const num = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
            const line = r => hiddenSystem ? `<div class="db-row db-only"><span class="db-name">${esc(r.name)}</span></div>` : lineFull(r);
            const lineFull = r => { // انعد: الناقص = الموجود − النظام. ما انعد: على الأقل قد السالب
                const tag = !FORCE_VIEW_PARAM ? 'button' : 'div';
                return `<${tag} class="db-row"${tag === 'button' ? ` type="button" onclick="openCardFromBoard(${r.idx})"` : ''}>
                <span class="db-name">${esc(r.name)}${r.qty === null ? '<small>ما انعد</small>' : ''}</span>
                <span class="db-n neg" dir="ltr">${num(r.q)}</span><span class="db-n" dir="ltr">${r.qty === null ? '—' : num(r.qty)}</span>
                <span class="db-d neg"><b dir="ltr">${num(Math.max(0, r.qty || 0) - r.q)}</b><small>${esc(r.unit)}${r.qty === null ? ' أو أكثر' : ''}</small></span></${tag}>`;
            };
            const section = (key, title, hint, rows) => {
                rows = rows.filter(r => !q || itemMatchesSearch(inventoryData[r.idx], q));
                if (!rows.length) return '';
                return `<details class="db-sec" data-key="${key}" ${q || boardOpen[key] !== false ? 'open' : ''}><summary>${title}<span class="db-count">${rows.length}</span></summary>
                    <p class="db-hint">${hint}</p>${hiddenSystem ? '' : '<div class="db-head"><span>الصنف</span><span>النظام</span><span>الجرد</span><span>ناقص إدخال</span></div>'}${rows.map(line).join('')}</details>`;
            };
            const secs = section('negBuy', '📄 مواد', 'غالباً فاتورة شراء أو تحويل ما اندخل.', d.rows.filter(r => !r.prod))
                + section('negProd', '🏭 إنتاج', 'غالباً إنتاج ما انكتب على فودكس.', d.rows.filter(r => r.prod));
            box.innerHTML = (secs || `<div class="db-empty"><b>${q ? 'ما في نتائج' : '✅ ما في ولا صنف بالسالب'}</b></div>`)
                + (d.rows.length && hiddenSystem ? '<p class="db-foot">هاي الأصناف رصيدها بفودكس تحت الصفر. راجع الفواتير والتحويلات والإنتاج وأدخل الناقص.</p>' : d.rows.length ? '<p class="db-foot">هاي الأصناف رصيدها بفودكس تحت الصفر. الناقص رقم تقديري: راجع الفواتير والتحويلات والإنتاج، وبعد الإدخال ارفع ملف جديد.</p>' : '');
            bindBoardSections(box, q);
        }
        function updateMissingCount() {
            const d = collectNegatives(), n = d ? d.rows.length : 0, el = document.getElementById('segNegCount');
            el.textContent = n;
            el.hidden = !n;
        }
        function bindBoardSections(box, q) {
            box.querySelectorAll('summary').forEach(sm => sm.addEventListener('click', () => {
                const sec = sm.parentElement;
                if (!q) boardOpen[sec.dataset.key] = !sec.open; // الكبسة قبل ما يتبدّل القسم
            }));
        }
        document.addEventListener('DOMContentLoaded', () => {
            try { if (!FORCE_VIEW_PARAM && ['table', 'neg'].includes(localStorage.getItem(INV_VIEW_LS_KEY))) invView = localStorage.getItem(INV_VIEW_LS_KEY); } catch (e) {}
            document.getElementById('searchInput').addEventListener('input', renderDiffBoard);
        });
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
        // أصناف صفحة الجرد اللي رصيدها سالب بملف النظام — مشتركة بين تبويب «غير مدخل» ورسالة الواتساب. null = ما في ملف
        // اللي مش بصفحة الجرد ما بيهمنا، ولا الأغطية
        const isLid = name => /^(غطاء|[اأ]غطية)(\s|$)/.test(name.trim());
        function collectNegatives() {
            const sys = hiddenSystem || systemData || {}; // قبل ما ينجلب جرد السوبر فايزر: أسماء السوالب بس، بلا أرقام
            if (!Object.keys(sys).length) return null;
            const UNIT_AR = { G: 'غرام', ML: 'مل', PC: 'حبة', KG: 'كيلو', BATCH: 'باتش' };
            const rows = [];
            inventoryData.forEach((it, idx) => {
                const sk = it.sku.toLowerCase(), q = sys[sk];
                if (!(q < -0.0049) || isLid(it.name) || rows.some(r => r.sk === sk)) return;
                const u = String((sysMeta[sk] || {}).unit || resultUnitOf(idx) || '').toUpperCase();
                const qty = isItemTouched(idx) ? parseFloat(document.getElementById(`result-${idx}`).textContent.replace(/,/g, '')) || 0 : null;
                rows.push({ sk, idx, q, qty, name: it.name, unit: UNIT_AR[u] || u.toLowerCase(), prod: /^s?p-/i.test(sk) });
            });
            return { rows: rows.sort((a, b) => a.q - b.q) };
        }
        function sendNegativesWhatsApp() {
            const d = collectNegatives();
            if (!d) { showToast('ارفع ملف المستويات (بيانات النظام) أول', 'error'); return; }
            const neg = d.rows;
            if (!neg.length) { showToast('✅ ما في ولا صنف بالسالب من أصناف الجرد', 'success'); return; }
            const RLM = '\u200F';
            const groups = [['📄 مواد — غالباً فاتورة أو تحويل مش مدخل', neg.filter(x => !x.prod)], ['🏭 إنتاج — غالباً إنتاج مش منتج على فوديكس', neg.filter(x => x.prod)]];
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
            // الترتيب: صحون مطابقة، صحون فيها فرق، مواد مطابقة، مواد فيها فرق (من الأكبر للأصغر بغض النظر عن الإشارة)
            const same = r => Math.abs(r.diff) < 0.005;
            const byAbs = (x, y) => Math.abs(y.diff) - Math.abs(x.diff);
            const section = (title, rows, line) => {
                if (!rows.length) return;
                lines.push('', `*${title} (${rows.length})*`);
                rows.forEach(r => lines.push(RLM + line(r)));
            };
            const okLine = r => `${r.name} ✅`;
            const diffLine = r => `${r.name}: ${waNum(r.diff)} ${r.unit}`;
            section('✅ صحون مطابقة', d.dishes.filter(same), okLine);
            section('❌ صحون فيها فرق', d.dishes.filter(r => !same(r)).sort(byAbs), diffLine);
            section('✅ مواد مطابقة', d.zeroRows, okLine);
            section('❌ مواد فيها فرق', d.top.concat(d.rest).sort(byAbs), diffLine);
            if (d.pairs.length) {
                lines.push('', `*${PAIRS_TITLE}*`);
                d.pairs.forEach(pr => {
                    lines.push(`${RLM}*${pr.title}: صافي ${waNum(pr.net.diff)} ${pr.net.unit}*`);
                    lines.push(`${RLM}    (${pr.parts.map(x => `${x.name} ${waNum(x.diff)}`).join(' + ')})`);
                });
            }
            const foot = [`${d.diffCount} صنف فيه فرق`, `${d.zero} صنف بدون فرق`];
            if (d.noSys) foot.push(`${d.noSys} صنف ما إله رصيد بالنظام`);
            lines.push('', foot.join(' · '));
            lines.push(...oddWhatsAppLines()); // الأرقام غير المنطقية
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
            return !!supUse[i] || INPUT_NAMES.some(n => {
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
            // الصنف الموجود بأكثر من شيت (مثل المياه والبصل) يطلع مرة واحدة، وإلا بيتكرر بملف فوديكس
            const seen = new Set();
            countSheets.forEach(sh => sh.items.forEach(it => {
                const sku = it.s.toLowerCase();
                if (!seen.has(sku)) { seen.add(sku); items.push(it); }
            }));
            return { id: '_all', title: 'كل الشيتات', icon: '\uD83D\uDCE6', items };
        }
        function exportAllCSV() { exportSheetObjCSV(mergedSheet()); }
        function exportAllXLSX() { exportSheetObjXLSX(mergedSheet()); }
        // كبسة «الجرد لفودكس»: الملفين (CSV + Excel) وبعدها صفحة الجرد بفوديكس
        const FOODICS_COUNTS_URL = 'https://console.foodics.com/inventory/counts';
        // مرج الحمام: حساب فوديكس تبعه داخل على Firefox، فعلى الأندرويد روابط فوديكس بتفتح هناك. Firefox مش منزّل = المتصفح العادي.
        function foodicsHref(url) {
            const ua = navigator.userAgent;
            if (window.BRANCH_ID !== 'marj' || !/Android/i.test(ua) || /Firefox/i.test(ua)) return url;
            return url.replace('https://', 'intent://') + '#Intent;scheme=https;package=org.mozilla.firefox;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
        }
        function exportForFoodics() {
            exportAllCSV();
            // فاصل بسيط بين التنزيلين: بعض المتصفحات بتلغي الأول لو إجا الثاني فوقه مباشرة
            setTimeout(exportAllXLSX, 350);
            const href = foodicsHref(FOODICS_COUNTS_URL);
            setTimeout(() => {
                // رابط تطبيق (intent) من نفس الصفحة: بتبويب جديد ممكن يضل تبويب فاضي
                if (href !== FOODICS_COUNTS_URL || !window.open(href, '_blank')) location.href = href;
            }, 800);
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
            downloadFile(csv, countFileName(sheet, 'csv'), 'text/csv;charset=utf-8');
            if (missing.length) showToast(`⚠️ ${sheet.title}: بدون كمية (${missing.join('، ')}) — عبّئها يدوياً`, 'warning');
            else showToast(`✅ CSV ${sheet.title} جاهز للاستيراد`, 'success');
        }

