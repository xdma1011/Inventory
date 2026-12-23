// المتابعة المباشرة: «🔄 تحديث»، حالة الجرد (شغّال/خلص)، وصفحة السوبر فايزر (عرض بس) — جزء من منطق الجرد، وبيتحمّل بعد app-sync.js
        const DONE_LS_KEY = 'countDone_' + (window.BRANCH_ID || 'gardens') + '_v1';
        let viewerInfo = null;    // آخر نسخة عرضها السوبر فايزر: { stamp, done, updatedAt }
        let viewerHistory = null; // أرشيف السحابة للعرض بس — ما بينكتب على الجهاز
        let viewerBusy = false;

        // ─── «✅ خلص الجرد»: وقت الإنهاء بيسافر مع الجرد للسحابة (payload.done) ───
        function getDone() { try { return localStorage.getItem(DONE_LS_KEY) || null; } catch (e) { return null; } }
        function setDone(iso) {
            try { if (iso) localStorage.setItem(DONE_LS_KEY, iso); else localStorage.removeItem(DONE_LS_KEY); } catch (e) {}
            renderCountStatus();
        }
        async function toggleCountDone() {
            if (VIEW_ONLY) return;
            const was = getDone();
            if (!was) {
                const left = getUncountedItems().length;
                if (left && !confirm(`لسا ${left} صنف ما انعد. بدك تعلّم الجرد إنه خلص؟`)) return;
            }
            flushSave();
            setDone(was ? null : new Date().toISOString());
            const btn = document.getElementById('doneBtn');
            btn.disabled = true;
            const res = await syncWithCloud(true, true);
            btn.disabled = false;
            if (res === 'pushed') showToast(was ? 'رجع الجرد مفتوح ✓' : 'خلص الجرد ✓ والسوبر فايزر بيشوفه هلق', 'success');
            else if (res === 'skipped') { setDone(was); showToast('في نسخة أحدث بالسحابة — اكبس «🔄 تحديث» أول', 'warning'); }
            else showToast('انحفظ على الجهاز، وبيوصل للسوبر فايزر أول ما يرجع النت', 'warning');
        }

        const liveTime = iso => { const d = new Date(iso); return d.toLocaleString('ar-EG-u-nu-latn', d.toDateString() === new Date().toDateString() ? { timeStyle: 'short' } : { dateStyle: 'medium', timeStyle: 'short' }); };
        function renderCountStatus() {
            const box = document.getElementById('countStatus');
            if (!box) return;
            const total = inventoryData.length, counted = total - getUncountedItems().length;
            const done = VIEW_ONLY ? viewerInfo && viewerInfo.done : getDone();
            const editedAfter = VIEW_ONLY && done && viewerInfo.stamp && new Date(viewerInfo.stamp) - new Date(done) > 1000;
            box.classList.toggle('done', !!done);
            document.getElementById('csTitle').textContent = done ? `✅ خلص الجرد — ${liveTime(done)}` : counted ? '⏳ الجرد شغّال' : 'ما بدأ الجرد';
            const notes = [`انعد ${counted} من ${total}`];
            if (editedAfter) notes.push('صار تعديل بعد الإنهاء');
            if (VIEW_ONLY && viewerInfo) notes.push(viewerInfo.local ? 'المعروض جرد هالجهاز، أحدث من السحابة' : `آخر تحديث ${liveTime(viewerInfo.updatedAt)}`);
            if (!navigator.onLine) notes.push(VIEW_ONLY ? '📴 ما في نت' : '📴 ما في نت، والشغل محفوظ على الجهاز');
            document.getElementById('csNote').textContent = notes.join(' · ');
            document.getElementById('doneBtn').textContent = done ? '↩️ افتحه' : '✅ خلص الجرد';
        }

        // ─── «🔄 تحديث»: كبسة وحدة للطرفين ───
        // عندك: مزامنة، وإذا السحابة أحدث بتسألك قبل ما تبدّل شي. عند السوبر فايزر: بتجيب آخر نسخة وبس.
        async function updateFromCloud() {
            const btn = document.getElementById('updateBtn');
            btn.disabled = true;
            btn.textContent = '⏳ لحظة';
            try { await (VIEW_ONLY ? pullForViewer(true) : syncWithCloud(false, false, true)); }
            finally { btn.disabled = false; btn.textContent = '🔄 تحديث'; renderCountStatus(); }
        }

        // ─── عرض فقط: قراءة من السحابة على الشاشة، بدون أي كتابة — لا عالسحابة ولا على ذاكرة الجهاز ───
        async function pullForViewer(manual) {
            if (!VIEW_ONLY || viewerBusy) return;
            if (!supabaseClient) { if (manual) showToast('ما في اتصال بالسحابة — تأكد من النت وافتح الصفحة من جديد', 'error'); return; }
            viewerBusy = true;
            const table = () => supabaseClient.from(SUPABASE_TABLE), branch = window.BRANCH_ID || 'gardens';
            try {
                if (!manual && viewerInfo) { // التحديث التلقائي: بنسأل عن الوقت بس، وبنحمّل لما يتغيّر
                    const { data: head, error } = await table().select('updated_at').eq('branch_id', branch).maybeSingle();
                    if (error) throw error;
                    if (!head || head.updated_at === viewerInfo.updatedAt) return;
                }
                const { data: row, error } = await table().select('payload, history, updated_at').eq('branch_id', branch).maybeSingle();
                if (error) throw error;
                const p = row && payloadObj(row.payload);
                if (!p || !p.data) { if (manual) showToast('ما في جرد بالسحابة لهالفرع', 'warning'); return; }
                // جهازك وإنت قافل التعديل، وعليه شغل أحدث من السحابة: بيضل هو المعروض
                const stamp = p.timestamp || row.updated_at, mine = FORCE_VIEW_PARAM ? null : payloadObj(localStorage.getItem(window.LS_KEY)).timestamp;
                const local = !!mine && new Date(mine) > new Date(stamp);
                viewerInfo = { stamp: local ? mine : stamp, done: local ? getDone() : p.done || null, updatedAt: row.updated_at, local };
                if (!local) showCloudCopy(p, row.history);
                if (manual) showToast('تم التحديث ✓', 'success');
            } catch (e) {
                console.error('Viewer update failed', e);
                if (manual) showToast(navigator.onLine ? 'ما قدرت أوصل للسحابة — جرّب بعد شوي' : 'ما في نت على الجهاز', 'error');
            } finally { viewerBusy = false; renderCountStatus(); }
        }
        function showCloudCopy(p, history) {
            clearCountInputs();
            itemExtras = cleanExtras(p.extras);
            batchFactors = Object.assign({}, batchDefaults, p.batchFactors);
            viewerHistory = history || [];
            systemData = p.systemData || {};
            loadSavedData(JSON.stringify(p));
            loadPreviousSnapshot();
            inventoryData.forEach((_, i) => {
                const bf = document.getElementById(`batchf-${i}`), v = batchFactors[factorKey(i)];
                if (bf) bf.value = v !== undefined ? v : '';
                calculateRow(i);
                updateDiff(i);
                updateBatchDisplay(i);
            });
            refreshExtrasUI();
            refreshOpenCard();
            renderHistoryTab();
            if (window.refreshShopTab) window.refreshShopTab();
        }

        // رابط بيفتح الصفحة عرض بس دايماً، حتى لو الجهاز مفتوح عليه التعديل
        async function shareViewLink() {
            const url = location.origin + location.pathname + '?view=1';
            if (navigator.share) {
                try { await navigator.share({ title: 'متابعة الجرد — ' + (window.BRANCH_NAME || ''), url }); return; }
                catch (e) { if (e.name === 'AbortError') return; }
            }
            try { await navigator.clipboard.writeText(url); showToast('انتسخ رابط المتابعة ✓ ابعته للسوبر فايزر', 'success'); } catch (e) { fallbackCopy(url); }
        }

        document.addEventListener('DOMContentLoaded', () => {
            renderCountStatus();
            ['online', 'offline'].forEach(ev => window.addEventListener(ev, renderCountStatus));
            if (!VIEW_ONLY) {
                // رجع النت: ارفع اللي انعد بدونه (نفس قاعدة المزامنة الصامتة — ما بتبدّل شي على الجهاز)
                window.addEventListener('online', () => setTimeout(() => syncWithCloud(true, true), 1500));
                return;
            }
            if (FORCE_VIEW_PARAM) {
                const badge = document.querySelector('.view-only-badge');
                badge.textContent = '👁️ عرض فقط';
                badge.disabled = true;
                document.querySelectorAll('#branchNav a').forEach(a => { if (a.dataset.branch) a.search = '?view=1'; else a.remove(); });
            }
            const auto = () => { if (!document.hidden) pullForViewer(false); };
            setTimeout(auto, 800);
            setInterval(auto, 60000);
            document.addEventListener('visibilitychange', auto);
            window.addEventListener('online', auto);
        });
