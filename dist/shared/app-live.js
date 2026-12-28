// المتابعة المباشرة: «🔄 تحديث»، حالة الجرد (شغّال/خلص)، وصفحة السوبر فايزر (عرض بس) — جزء من منطق الجرد، وبيتحمّل بعد app-sync.js
        const DONE_LS_KEY = 'countDone_' + (window.BRANCH_ID || 'gardens') + '_v1';
        let viewerInfo = null;    // آخر نسخة عرضها السوبر فايزر: { stamp, done, updatedAt }
        let viewerHistory = null; // أرشيف السحابة للعرض بس — ما بينكتب على الجهاز
        let hiddenSystem = null;  // رابط المراجعة والفروقات مخفية عن السوبر فايزر (supShown): أرصدة النظام مخفية عنه
        let viewerBusy = false, viewerAgain = false; // Again = وصلت إشارة واحنا عم نحمّل

        // ─── التحديث التلقائي: إنت بتشغّله وبتحدد السرعة عندك وعند صفحة المراجعة (بتوصلها مع الجرد: payload.live) ───
        const LIVE_CFG_KEY = 'liveCfg_v1';
        const liveCfg = Object.assign({ on: true, mine: 10, theirs: 15 }, (() => { try { return JSON.parse(localStorage.getItem(LIVE_CFG_KEY)); } catch (e) { return null; } })());
        let viewerLive = { on: true, every: 15 }; // عند صفحة المراجعة: اللي وصل من صاحب الجرد
        async function saveLiveCfg() {
            liveCfg.on = document.getElementById('liveOn').checked;
            liveCfg.mine = +document.getElementById('liveMine').value;
            liveCfg.theirs = +document.getElementById('liveTheirs').value;
            try { localStorage.setItem(LIVE_CFG_KEY, JSON.stringify(liveCfg)); } catch (e) {}
            renderLiveCfg();
            renderCountStatus();
            clearTimeout(autoPushTimer);
            autoPushTimer = null;
            const res = await autoPush(true);
            showToast(res === 'pushed' ? 'انحفظ ✓ ووصل لصفحة المراجعة' : res === 'skipped' ? 'انحفظ عندك. في نسخة أحدث بالسحابة — اكبس «🔄 تحديث»' : 'انحفظ عندك، وبيوصل لصفحة المراجعة مع أول تحديث', res === 'pushed' ? 'success' : 'warning');
        }
        function renderLiveCfg() {
            document.getElementById('liveOn').checked = liveCfg.on;
            [['liveMine', liveCfg.mine], ['liveTheirs', liveCfg.theirs]].forEach(([id, v]) => { const el = document.getElementById(id); el.value = String(v); el.disabled = VIEW_ONLY || !liveCfg.on; });
        }

        // ─── الرفع التلقائي: كل كم ثانية طول ما في تعديل جديد ───
        let autoPushTimer = null;
        function scheduleAutoPush() {
            if (VIEW_ONLY || !liveCfg.on || autoPushTimer) return;
            autoPushTimer = setTimeout(async () => {
                autoPushTimer = null;
                const res = await autoPush();
                if (res === 'failed' && navigator.onLine) scheduleAutoPush(); // بنرجع نجرّب
                if (res === 'skipped') showToast('⚠️ في نسخة أحدث بالسحابة لهالفرع — اكبس «🔄 تحديث» لو بدك تحمّلها', 'warning');
            }, liveCfg.mine * 1000);
        }
        // رفع خفيف: الجرد لحاله بدون الأرشيف، وبس إذا ما حدا غيّر السحابة من آخر مرة. غير هيك: المزامنة الكاملة بكل قواعدها
        const pushKey = p => [p.timestamp, JSON.stringify(batchFactors), getDone()].join('|'); // بيتغيّر بس لما يكون في شي ينرفع
        async function autoPush(force) {
            if (VIEW_ONLY || !supabaseClient) return 'failed';
            while (syncRunning) await new Promise(r => setTimeout(r, 200));
            const had = localStorage.getItem(window.LS_KEY);
            if (had) flushSave();
            const local = payloadObj(localStorage.getItem(window.LS_KEY));
            if (!force && !extrasPending && !historyDirty && local.timestamp && pushKey(local) === cloudMark.stamp) return 'same';
            if (had && cloudMark.at && !historyDirty && !extrasPending) {
                syncRunning = true;
                try {
                    const at = new Date().toISOString();
                    const { data, error } = await supabaseClient.from(SUPABASE_TABLE).update({ payload: cloudPayload(local), updated_at: at })
                        .eq('branch_id', window.BRANCH_ID || 'gardens').eq('updated_at', cloudMark.at).select('branch_id');
                    if (error) throw error;
                    if (data && data.length) {
                        cloudMark = { at, stamp: pushKey(local) };
                        markSyncState(true);
                        pingViewers();
                        return 'pushed';
                    }
                } catch (e) {
                    console.error('Auto push failed', e);
                    markSyncState(false);
                    return 'failed';
                } finally { syncRunning = false; }
            }
            return syncWithCloud(true, true);
        }

        // ─── البث المباشر (Supabase Realtime Broadcast): إشارة «في جديد» بس، بلا بيانات. إذا وقف، التحديث العادي بيكمّل لحاله ───
        let liveChannel = null, liveJoined = false;
        function joinLive(onPing) {
            if (liveChannel || !supabaseClient || !supabaseClient.channel) return;
            try {
                liveChannel = supabaseClient.channel('inventory-live-' + (window.BRANCH_ID || 'gardens'));
                if (onPing) liveChannel.on('broadcast', { event: 'changed' }, onPing);
                else liveChannel.on('broadcast', { event: 'sup' }, refreshSupBox); // السوبر فايزر حفظ شي
                liveChannel.subscribe(st => { const was = liveJoined; liveJoined = st === 'SUBSCRIBED'; if (liveJoined && !was && onPing) onPing(); renderCountStatus(); });
            } catch (e) { console.warn('live off', e); }
        }
        function pingViewers() {
            if (!liveChannel || !liveJoined) return;
            try { Promise.resolve(liveChannel.send({ type: 'broadcast', event: 'changed', payload: {} })).catch(() => {}); } catch (e) {}
        }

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
            box.style.setProperty('--p', total ? counted / total : 0); // شريط التقدّم بأسفل البطاقة
            document.getElementById('csTitle').textContent = done ? `✅ خلص الجرد — ${liveTime(done)}` : counted ? '⏳ الجرد شغّال' : 'ما بدأ الجرد';
            const notes = [`انعد ${counted} من ${total}`];
            if (editedAfter) notes.push('صار تعديل بعد الإنهاء');
            if (VIEW_ONLY && viewerInfo) notes.push(viewerInfo.local ? 'المعروض جرد هالجهاز، أحدث من السحابة' : `آخر تحديث ${liveTime(viewerInfo.updatedAt)}`);
            if (navigator.onLine && VIEW_ONLY && liveJoined) notes.push('🟢 مباشر');
            else if (!(VIEW_ONLY ? viewerLive : liveCfg).on) notes.push('التحديث التلقائي مطفي');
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
            try { if (FORCE_VIEW_PARAM) await followOwner(true); else announceBranch(); // السوبر فايزر: على الفرع الحالي فوراً. وعندك: هالفرع بيصير الحالي
                await (VIEW_ONLY ? pullForViewer(true) : syncWithCloud(false, false, true)); if (VIEW_ONLY) pushSup(); else refreshSupBox(); }
            finally { btn.disabled = false; btn.textContent = '🔄 تحديث'; renderCountStatus(); }
        }

        // ─── عرض فقط: قراءة من السحابة على الشاشة، بدون أي كتابة — لا عالسحابة ولا على ذاكرة الجهاز ───
        async function pullForViewer(manual) {
            if (!VIEW_ONLY) return;
            if (viewerBusy) { viewerAgain = true; return; }
            if (!supabaseClient) { if (manual) showToast('ما في اتصال بالسحابة — تأكد من النت وافتح الصفحة من جديد', 'error'); return; }
            viewerBusy = true;
            const table = () => supabaseClient.from(SUPABASE_TABLE), branch = window.BRANCH_ID || 'gardens';
            try {
                if (!manual && viewerInfo) { // التحديث التلقائي: بنسأل عن الوقت بس، وبنحمّل لما يتغيّر
                    const { data: head, error } = await table().select('updated_at').eq('branch_id', branch).maybeSingle();
                    if (error) throw error;
                    if (!head || head.updated_at === viewerInfo.updatedAt) return;
                }
                // الأرشيف كبير: بنجيبه أول مرة ومع الكبسة بس
                const { data: row, error } = await table().select(manual || !viewerHistory ? 'payload, history, updated_at' : 'payload, updated_at').eq('branch_id', branch).maybeSingle();
                if (error) throw error;
                const p = row && payloadObj(row.payload);
                if (!p || !p.data) { if (manual) showToast('ما في جرد بالسحابة لهالفرع', 'warning'); return; }
                // جهازك وإنت قافل التعديل، وعليه شغل أحدث من السحابة: بيضل هو المعروض
                if (p.live) viewerLive = { on: p.live.on !== false, every: Math.max(5, +p.live.every || 15) };
                const stamp = p.timestamp || row.updated_at, mine = FORCE_VIEW_PARAM ? null : payloadObj(localStorage.getItem(window.LS_KEY)).timestamp;
                const local = !!mine && new Date(mine) > new Date(stamp);
                viewerInfo = { stamp: local ? mine : stamp, done: local ? getDone() : p.done || null, updatedAt: row.updated_at, local };
                if (!local) showCloudCopy(p, row.history);
                if (manual) showToast('تم التحديث ✓', 'success');
            } catch (e) {
                console.error('Viewer update failed', e);
                if (manual) showToast(navigator.onLine ? 'ما قدرت أوصل للسحابة — جرّب بعد شوي' : 'ما في نت على الجهاز', 'error');
            } finally {
                viewerBusy = false;
                renderCountStatus();
                if (viewerAgain) { viewerAgain = false; setTimeout(() => pullForViewer(false), 1000); }
            }
        }
        function showCloudCopy(p, history) {
            hiddenSystem = FORCE_VIEW_PARAM && !supShown(p.supMeta) ? p.systemData || {} : null;
            if (hiddenSystem) p = Object.assign({}, p, { systemData: {} });
            clearCountInputs();
            itemExtras = cleanExtras(p.extras);
            batchFactors = Object.assign({}, batchDefaults, p.batchFactors);
            viewerHistory = history || viewerHistory || [];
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
            onOwnerCopy();
        }

        // رابط المراجعة: السوبر فايزر بيكتب خاناته هو بس (app-sup.js)، والفروقات بتطلع برمز أو بكبسة صاحب الجرد. ما بينفتح بكلمة السر
        const reviewUrl = () => location.origin + location.pathname + '?view=1';
        async function copyReviewLink() {
            const url = reviewUrl();
            try { await navigator.clipboard.writeText(url); showToast('انتسخ رابط السوبر فايزر ✓ ابعتله ياه', 'success'); } catch (e) { fallbackCopy(url); }
        }

        document.addEventListener('DOMContentLoaded', () => {
            renderCountStatus();
            ['online', 'offline'].forEach(ev => window.addEventListener(ev, renderCountStatus));
            renderLiveCfg();
            if (!VIEW_ONLY) {
                joinLive();
                // طلعت من الصفحة أو سكّرت الموبايل: ارفع اللي ضل بدون ما نستنى
                document.addEventListener('visibilitychange', () => { if (document.hidden && autoPushTimer && localStorage.getItem(window.LS_KEY)) { clearTimeout(autoPushTimer); autoPushTimer = null; autoPush().then(r => { if (r === 'failed') scheduleAutoPush(); }); } });
                // رجع النت: ارفع اللي انعد بدونه (نفس قاعدة المزامنة الصامتة — ما بتبدّل شي على الجهاز)
                window.addEventListener('online', () => setTimeout(() => syncWithCloud(true, true), 1500));
                return;
            }
            if (FORCE_VIEW_PARAM) {
                const tag = document.createElement('span');
                tag.className = 'review-tag';
                tag.textContent = '👁️ السوبر فايزر';
                document.querySelector('.view-only-badge').replaceWith(tag);
                document.querySelectorAll('#branchNav a').forEach(a => { if (a.dataset.branch) a.search = '?view=1'; else a.remove(); });
            }
            const auto = () => { if (!document.hidden) pullForViewer(false); };
            setTimeout(auto, 800);
            const loop = () => setTimeout(() => { if (viewerLive.on) auto(); loop(); }, viewerLive.every * 1000);
            loop();
            joinLive(auto);
            document.addEventListener('visibilitychange', auto);
            window.addEventListener('online', auto);
        });
