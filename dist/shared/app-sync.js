// المزامنة والنقل بين الأجهزة وأرشيف الجرودات — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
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
            if (!navigator.onLine) return 'ما في إنترنت على الجهاز — شغّله وجرّب مرة ثانية.' + safe;
            if (/fetch|network|load failed/i.test(msg))
                return 'سيرفر المزامنة (Supabase) مش راد.\nإذا الإنترنت عندك شغّال، فغالباً المشروع موقوف أو محذوف: ادخل supabase.com/dashboard وشغّله (Restore).' + safe;
            return 'سيرفر المزامنة رفض الطلب:\n' + msg + safe;
        }
        // quiet = مزامنة بعد تعديل تعليق أو وزن علبة: بدون رسالة «في نسخة أحدث»
        // askOnly = من كبسة «🔄 تحديث»: إذا السحابة أحدث وقال «إلغاء»، ما بيتغيّر شي بأي طرف
        // بترجّع: 'pushed' (نسخة هالجهاز وصلت)، 'pulled'، 'skipped' (السحابة أحدث وما لمسناها)، 'failed'
        let syncRunning = false;
        // آخر نسخة بنعرف إنها بالسحابة من هالجهاز: at = وقت رفعها، stamp = بصمة المحتوى (pushKey). بتخلي الرفع التلقائي خفيف (autoPush)
        let cloudMark = { at: null, stamp: null };
        let historyDirty = false; // الأرشيف تغيّر وبده رفع كامل
        async function syncWithCloud(auto, quiet, askOnly) {
            if (VIEW_ONLY) { if (!auto) showToast('الصفحة بوضع عرض فقط — المزامنة مقفولة', 'warning'); return; } // وضع عرض فقط — ممنوع أي رفع أو سحب مزامنة إطلاقاً
            const btn = document.getElementById('syncBtn');
            if (!supabaseClient) { if (!auto) showToast('ما في اتصال بالسحابة — تأكد من النت وافتح الصفحة من جديد', 'error'); return 'failed'; }
            while (syncRunning) await new Promise(r => setTimeout(r, 200)); // وحدة وحدة، عشان ما تكتب مزامنة فوق الثانية
            syncRunning = true;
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
                        if (!quiet) showToast('⚠️ في نسخة أحدث بالسحابة لهالفرع — اكبس «🔄 تحديث» لو بدك تحمّلها', 'warning');
                    } else {
                        const cloudWhen = new Date(cloudStamp).toLocaleString('ar-EG-u-nu-latn');
                        const pullDown = confirm(`في نسخة أحدث محفوظة بالسحابة (${cloudWhen}).\nموافق = نحمّلها بدل الجرد الحالي على هالجهاز.\nإلغاء = ${askOnly ? 'ما بيتغيّر شي.' : 'نرفع نسخة هالجهاز فوقها بالسحابة.'}`);
                        if (pullDown) {
                            localStorage.setItem(window.LS_KEY, JSON.stringify(withoutExtras(cloudRow.payload)));
                            loadSavedData();
                            refreshOpenCard();
                            finalPayload = cloudRow.payload;
                            pulled = true;
                        } else if (askOnly) {
                            skipPush = true;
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
                const pushedAt = skipPush || pulled ? (cloudRow ? cloudRow.updated_at : new Date().toISOString()) : new Date().toISOString();
                const { error: upErr } = await supabaseClient
                    .from(SUPABASE_TABLE)
                    .upsert({
                        branch_id: window.BRANCH_ID || 'gardens',
                        payload: skipPush || pulled ? withExtras(cloudRow.payload) : cloudPayload(finalPayload),
                        history: mergedHistory,
                        updated_at: pushedAt
                    });
                if (upErr) throw upErr;
                historyDirty = false;
                cloudMark = skipPush ? { at: null, stamp: null } : { at: pushedAt, stamp: pushKey(payloadObj(finalPayload)) };
                if (!skipPush && !pulled) pingViewers();
                markSyncState(true);
                if (pulled) setDone(payloadObj(cloudRow.payload).done);

                loadPreviousSnapshot();
                inventoryData.forEach((_, i) => calculateRow(i));
                renderHistoryTab();
                if (!auto) showToast(askOnly && skipPush ? 'ما تغيّر شي' : pulled ? 'تم التحديث من السحابة ✓' : 'تم التحديث ✓ شغلك وصل للسحابة', 'success');
                else if (pulled) showToast('في تحديث أحدث — تم تحميله من السحابة ✓', 'success');
                return skipPush ? 'skipped' : pulled ? 'pulled' : 'pushed';
            } catch (e) {
                console.error('Sync failed', e);
                if (Object.keys(itemExtras).length) extrasPending = true; // بتنرفع أول ما يرجع النت
                markSyncState(false);
                if (!auto) alert(syncErrorText(e));
                return 'failed';
            } finally {
                syncRunning = false;
                if (btn && !auto) { btn.disabled = false; btn.textContent = '🔄 مزامنة'; }
            }
        }

        // يجيب آخر نسخة موجودة بالسحابة (آخر مزامنة) ويستبدل فيها الجرد الحالي على هالجهاز بالكامل —
        // بغض النظر عن التاريخ (Override صريح)، بعد تأكيد المستخدم لأنه إجراء غير قابل للتراجع
        function clearCountInputs() {
            inventoryData.forEach((_, i) => {
                INPUT_NAMES.forEach(n => {
                    const el = document.getElementById(`${n}-${i}`);
                    if (el) { el.value = ''; el.title = ''; el.readOnly = VIEW_ONLY; el.classList.remove('cell-locked'); }
                });
                tareUse[i] = [];
                supUse[i] = null;
                removed[i] = false;
            });
        }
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
                clearCountInputs();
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
                setDone(cp.done);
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
                    try { sessionStorage.setItem('toastNext', 'تم الاستيراد ✓'); } catch (err) {} // بتطلع بعد إعادة التحميل، عشان تنقرأ
                    location.reload();
                } catch (err) { showToast('فشل الاستيراد: ' + err.message, 'error'); }
            };
            reader.onerror = () => showToast('تعذر قراءة الملف', 'error');
            reader.readAsArrayBuffer(file);
        }
        function openLsModal() { document.getElementById('lsModal').classList.add('show'); document.getElementById('lsPasteInput').value = ''; }
        function closeLsModal() { document.getElementById('lsModal').classList.remove('show'); }
        // بيفضّي أرقام الجرد بس. إعدادات الأصناف بتضل: أوزان العلب، الكرتونة، التعليقات، الحد الأدنى، ومعامل الباتش
        function resetInventoryState() {
            supUse.fill(null);
            removed.fill(false); // كل المواد المشيولة بترجع
            supMeta = { sid: Date.now().toString(36), at: null }; // جرد جديد: خانات السوبر فايزر بتبلش من الصفر
            inventoryData.forEach((_, i) => {
                tareUse[i] = []; // الطرح لهالجرد بس — الأوزان والتعليقات نفسها بتضل محفوظة
                document.getElementById(`package-${i}`).value = inventoryData[i].packageSize;
                document.getElementById(`multiplier-${i}`).value = inventoryData[i].packageSize;
                document.getElementById(`secondOp-${i}`).value = inventoryData[i].secondOp;
                document.getElementById(`secondVal-${i}`).value = inventoryData[i].secondVal;
                INPUT_NAMES.forEach(n => { const el = document.getElementById(`${n}-${i}`); el.value = ''; el.readOnly = false; el.classList.remove('cell-locked'); });
                const csr = document.getElementById(`cartonsize-${i}`), cs = csr ? parseFloat(csr.value) : NaN;
                if (csr && (!(cs > 0) || (inventoryData[i].oldCartonSizes || []).includes(cs))) csr.value = cartonDefaultSize(inventoryData[i]);
                calculateRow(i);
            });
            inventoryData.forEach((_, i) => {
                updateBatchDisplay(i);
                unlockEmptyCells(i);
            });
            localStorage.removeItem(window.LS_KEY);
            setDone(null);
            refreshOpenCard();
            supRow = null;
            supTareForm = null;
            fillSupInputs();
            refreshSupBox();
        }
        // بعد المسح: بينحفظ وبيترفع فوراً — وإلا «تحديث» أو تسكير الصفحة قبل الحفظ بيرجّع القديم من السحابة
        function commitReset() { saveData(true); autoPush(true); }
        function clearAllData() {
            if (VIEW_ONLY) return;
            resetInventoryState();
            clearSystemData();
            commitReset();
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
            if (viewerHistory) return pruneHistory(viewerHistory); // السوبر فايزر: أرشيف السحابة
            try { return pruneHistory(JSON.parse(localStorage.getItem(HISTORY_LS_KEY)) || []); }
            catch (e) { return []; }
        }
        function saveInventoryHistory(list) {
            historyDirty = true;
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
                if (supUse[i]) entry.sup = supUse[i];
                if (removed[i]) entry.out = 1;
                if (supUse[i] || INPUT_NAMES.some(n => entry[n] !== '')) hasAnyValue = true;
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
            if (!entry || entry.out) return null; // مشيولة من هداك الجرد = ما انعدت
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
            return total + supTotal(item, cleanSup(entry.sup), packageSize, (isFinite(cartonSz) && cartonSz > 0) ? cartonSz : cartonDefaultSize(item), secondOp, secondVal, bf);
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
            commitReset();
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
            const sum = (cat, f) => inventoryData.reduce((t, it, i) => it.category === cat && !removed[i] ? t + f(i) : t, 0);
            return { matrix: fmt(sum('matrix', getRawResult), 2), water: fmt(sum('water', getRawResult), 2), boxes: fmt(sum('matrix', i => sumKs(i, PKG_KS)), 0) + ' صندوق' };
        }
        function exportToText() {
            const sums = drinkSums();
            let t = 'نظام الجرد - الجاردنز\n22-FEB-2026\n' + '='.repeat(100) + '\n';
            t += 'الناتج\tالفرق\tالحد الأدنى\tالمادة\tSKU\tوحدة\t1\t2\t3\t4\t5\t6\n' + '-'.repeat(100) + '\n';
            inventoryData.forEach((_, i) => {
                if (removed[i]) return;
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
                if (removed[i]) return;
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
            const rowsSoFar = 1 + activeCount() + 4; // صف العناوين + الأصناف + 4 أسطر المجاميع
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
            inventoryData.forEach((_, i) => { if (!removed[i]) t += `${document.getElementById(`result-${i}`).textContent.replace(/,/g, '')}\t${document.getElementById(`diffValue-${i}`).textContent}\t${minValues[i] || 0}\t${inventoryData[i].name}\t${inventoryData[i].sku}\t${inventoryData[i].unit}\t${document.getElementById(`input1-${i}`).value || '0'}\t${document.getElementById(`input2-${i}`).value || '0'}\t${document.getElementById(`input3-${i}`).value || '0'}\t${document.getElementById(`input4-${i}`).value || '0'}\t${document.getElementById(`input5-${i}`).value || '0'}\t${document.getElementById(`input6-${i}`).value || '0'}\t${document.getElementById(`input7-${i}`).value || '0'}\t${document.getElementById(`input8-${i}`).value || '0'}\n`; });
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
        function triggerAutoSave() {
            if (loadingData || VIEW_ONLY) return;
            // الحفظ على الجهاز فوري: أول ما تخلص الحركة نفسها (ومرة وحدة لو الحركة لمست أكثر من صف)
            saveDirty = true;
            if (!saveQueued) { saveQueued = true; queueMicrotask(() => { saveQueued = false; flushSave(); }); }
            scheduleAutoPush(); // الرفع للسحابة: app-live.js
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


