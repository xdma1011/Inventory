// جرد السوبر فايزر (المطبخ تحت): بيكتبه من رابط المراجعة، وبيوصل لصف لحاله بالسحابة. صاحب الجرد بيجيبه بكبسة، وبينضاف للناتج بخانة لحاله.
// الحساب نفسه (supTotal) والمتغيرات (supUse, supMeta) بـ app.js، لأن calculateRow بتستعملهم.
        const SUP_ROW = (window.BRANCH_ID || 'gardens') + '__sup';
        const SUP_LS_KEY = 'supCount_' + (window.BRANCH_ID || 'gardens') + '_v1';
        const SUP_KS = ['p', 'u', 'c']; // بيكتب بالحبة بس (u). الطرد والكرتونة بيبينوا بس إذا فيهم رقم انكتب قبل ما ينشالوا
        const SUP_BAGS = ['sk-0040', 'sk-0041']; // المعالق والشوك: بالكيس، ما في منهم حبة لحالها
        const supFilled = data => Object.values(data || {}).filter(e => cleanSup(e)).length;
        const supBad = v => !!String(v || '').trim() && !exprIsValid(v);

        // ═══════════ عند صاحب الجرد: الحالة، الجلب، والرجعة عنه ═══════════
        let supRow = null; // آخر نسخة شفناها من شغله: { sid, data, at }
        async function fetchSupRow() {
            const { data, error } = await supabaseClient.from(SUPABASE_TABLE).select('payload, updated_at').eq('branch_id', SUP_ROW).maybeSingle();
            if (error) throw error;
            const p = data && payloadObj(data.payload);
            supRow = p && p.sid === supMeta.sid ? p : null; // جرد قديم انمسح: ما بيرجع
            return supRow;
        }
        async function refreshSupBox() {
            if (VIEW_ONLY) return;
            if (supabaseClient && navigator.onLine) try { await fetchSupRow(); } catch (e) { console.warn('sup status', e); }
            renderSupBox();
        }
        function renderSupBox() {
            const note = document.getElementById('supNote');
            if (!note || VIEW_ONLY) return;
            const n = supRow && supRow.sid === supMeta.sid ? supFilled(supRow.data) : 0, pulled = supMeta.at;
            const late = pulled && n && supRow.at > (supMeta.src || '');
            note.textContent = late ? '⚠️ عدّل بعد ما جبت جرده. اجلبه من جديد'
                : pulled ? `انضاف ${supUse.filter(Boolean).length} صنف ${liveTime(pulled)}، والفروقات ظاهرة عنده`
                : n ? `كتب ${n} صنف، آخر تعديل ${liveTime(supRow.at)}` : 'لسا ما كتب شي';
            if (activeBranch === (window.BRANCH_ID || 'gardens')) note.textContent += ' · صفحته على هالفرع';
            document.getElementById('supPullBtn').textContent = pulled ? '📥 جلب من جديد' : '📥 جلب جرده';
            document.getElementById('supOpenBtn').hidden = !pulled;
        }
        async function publishSup(okMsg) {
            inventoryData.forEach((_, i) => calculateRow(i));
            refreshOpenCard();
            saveData(true);
            renderSupBox();
            const res = await autoPush(true);
            if (res === 'pushed') showToast(okMsg, 'success');
            else showToast(res === 'skipped' ? 'انحفظ عندك، بس في نسخة أحدث بالسحابة — اكبس «🔄 تحديث»' : 'انحفظ عندك، وبيوصله أول ما يرجع النت', 'warning');
        }
        async function pullSup() {
            if (VIEW_ONLY) return;
            if (!supabaseClient) { showToast('ما في اتصال بالسحابة — تأكد من النت', 'error'); return; }
            const btn = document.getElementById('supPullBtn');
            btn.disabled = true;
            try {
                const row = await fetchSupRow(), n = row ? supFilled(row.data) : 0;
                const bad = row ? inventoryData.filter(it => { const e = lookupByItem(row.data, it); return e && SUP_KS.some(k => supBad(e[k])); }).map(it => it.name) : [];
                const ask = (n ? `السوبر فايزر كتب ${n} صنف.\nبينضافوا لجردك بخانة لحالهم، وبتطلعله الفروقات وبتتسكّر خاناته.` : 'السوبر فايزر ما كتب ولا صنف.\nبدك تطلعله الفروقات على جردك لحالك؟')
                    + (bad.length ? `\n\n⚠️ في صيغة مش كاملة وبتنحسب صفر: ${bad.join('، ')}` : '');
                if (!confirm(ask)) return;
                inventoryData.forEach((it, i) => { supUse[i] = row ? cleanSup(lookupByItem(row.data, it)) : null; });
                supMeta = { sid: supMeta.sid, at: new Date().toISOString(), src: row ? row.at : '' };
                await publishSup(n ? `انضاف جرد السوبر فايزر ✓ ${n} صنف` : 'طلعت الفروقات عند السوبر فايزر ✓');
            } catch (e) {
                console.error('Sup pull failed', e);
                showToast('ما قدرت أجيب جرد السوبر فايزر — تأكد من النت وجرّب كمان مرة', 'error');
            } finally { btn.disabled = false; renderSupBox(); }
        }
        async function reopenSup() {
            if (VIEW_ONLY || !confirm('ينشال جرد السوبر فايزر من جردك، وترجع خاناته مفتوحة وتنخفي عنه الفروقات؟\nأرقامه بتضل عنده.')) return;
            supUse.fill(null);
            supMeta = { sid: supMeta.sid, at: null };
            await publishSup('رجعت خاناته مفتوحة ✓');
        }
        const supText = i => { const e = supUse[i]; return e ? SUP_KS.filter(k => e[k]).map(k => `${{ p: groupNames(i).pkg.one, u: supUnitName(i), c: 'كرتونة' }[k]}: \u2066${e[k]}\u2069`).join(' · ') : ''; };
        const supUnitName = i => SUP_BAGS.includes(inventoryData[i].sku.toLowerCase()) ? 'كيس' : inventoryData[i].unitName || { G: 'كيلو', ML: 'لتر', KG: 'كيلو' }[inventoryData[i].unit] || 'حبة';
        const supNum = n => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
        function updateSupTag(i) {
            const el = document.getElementById('stag-' + i), on = !!supUse[i], n = on ? supNum(supTotals[i]) : '';
            if (el) { el.hidden = !on; el.textContent = on ? `🍳 ${n}` : ''; el.title = on ? 'منها جرد السوبر فايزر — ' + supText(i) : ''; }
            const card = document.getElementById('icardSup');
            if (card && i === cardIdx) { card.hidden = !on; card.innerHTML = on ? `🍳 <b>جرد السوبر فايزر: <bdi dir="ltr">${n}</bdi></b> <small>${supText(i)}</small>` : ''; }
        }

        // ═══════════ عند السوبر فايزر (?view=1): خاناته هو ═══════════
        let supMine = (() => { try { return JSON.parse(localStorage.getItem(SUP_LS_KEY)); } catch (e) { return null; } })() || { sid: null, data: {}, dirty: false };
        let supState = '', supTimer = null, supPushing = false;
        function saveSupMine() {
            try { localStorage.setItem(SUP_LS_KEY, JSON.stringify(supMine)); }
            catch (e) { supState = '⛔ ما انحفظ! ذاكرة المتصفح ممتلئة أو محجوبة'; }
        }
        // كل نسخة بتوصل من صاحب الجرد: جرد جديد أو مسح (sid تغيّر) = خاناته بتبلش من الصفر
        let supRevealed = false; // الفروقات ظاهرة على هالصفحة
        function onOwnerCopy() {
            if (!FORCE_VIEW_PARAM) return;
            const wasRevealed = supRevealed;
            supRevealed = !!supMeta.at;
            if (supMine.sid !== supMeta.sid) {
                if (supMine.sid !== null && supFilled(supMine.data)) { try { localStorage.setItem(SUP_LS_KEY + '_prev', JSON.stringify(supMine)); } catch (e) {} } // نسخة أمان وحدة
                supMine = { sid: supMeta.sid, data: {}, dirty: false };
                supState = '';
                saveSupMine();
                fillSupInputs();
                mergeSupFromCloud();
            }
            if (!wasRevealed && supMeta.at && invView === 'sup') setInvView('board');
            if (wasRevealed && !supMeta.at) setInvView('sup');
            updateSupSeg();
            renderSupList();
            renderSupBuy();
        }
        const mergeSup = (a, b) => { const out = Object.assign({}, a); Object.keys(b || {}).forEach(k => { if (!out[k] || (b[k].t || 0) > (out[k].t || 0)) out[k] = b[k]; }); return out; };
        async function supCloudRow() {
            const { data, error } = await supabaseClient.from(SUPABASE_TABLE).select('payload').eq('branch_id', SUP_ROW).maybeSingle();
            if (error) throw error;
            const p = data && payloadObj(data.payload);
            return p && p.sid === supMine.sid ? p : null;
        }
        async function mergeSupFromCloud() { // فتح الرابط من جهاز ثاني: بيكمّل على نفس الأرقام
            if (!supabaseClient) return;
            try {
                const row = await supCloudRow();
                if (!row) return;
                supMine.data = mergeSup(supMine.data, row.data);
                saveSupMine();
                fillSupInputs();
            } catch (e) { console.warn('sup merge', e); }
        }
        function onSupInput(el) {
            const i = +el.dataset.i, item = inventoryData[i], clean = sanitizeExprValue(el.value);
            if (clean !== el.value) el.value = clean;
            const key = keyForItem(item), old = supMine.data[key] || {};
            supMine.data[key] = Object.assign({}, old, { [el.dataset.k]: clean.trim(), t: Math.max(Date.now(), (old.t || 0) + 1) });
            supMine.dirty = true;
            supState = '⏳ عم ينحفظ';
            saveSupMine();
            updateSupRow(i);
            renderSupHead();
            scheduleSupPush(1500);
        }
        function scheduleSupPush(ms) { clearTimeout(supTimer); supTimer = setTimeout(pushSup, ms); }
        async function pushSup() {
            clearTimeout(supTimer);
            if (!FORCE_VIEW_PARAM || !supMine.dirty || supMine.sid === null) return;
            if (supPushing) { scheduleSupPush(800); return; }
            supPushing = true;
            try {
                if (!supabaseClient) throw new Error('offline');
                const sid = supMine.sid, row = await supCloudRow();
                if (sid !== supMine.sid) return;
                supMine.data = mergeSup(supMine.data, row && row.data);
                const sent = JSON.stringify(supMine.data), at = new Date().toISOString();
                const { error } = await supabaseClient.from(SUPABASE_TABLE).upsert({ branch_id: SUP_ROW, payload: { sid, data: JSON.parse(sent), at }, history: [], updated_at: at });
                if (error) throw error;
                if (sid !== supMine.sid) return;
                supMine.dirty = JSON.stringify(supMine.data) !== sent;
                saveSupMine();
                supState = '✓ محفوظ ووصل';
                if (supMine.dirty) scheduleSupPush(800);
                if (liveChannel && liveJoined) try { Promise.resolve(liveChannel.send({ type: 'broadcast', event: 'sup', payload: {} })).catch(() => {}); } catch (e) {}
            } catch (e) {
                console.error('Sup push failed', e);
                supState = e && e.code === '42501' ? '⚠️ محفوظ على جهازك، بس السحابة رافضة تستقبله. خبّر صاحب الجرد' : '📴 محفوظ على جهازك، وبيوصل لما يرجع النت';
                scheduleSupPush(15000);
            } finally { supPushing = false; renderSupHead(); }
        }
        function renderSupHead() {
            const el = document.getElementById('supHead');
            if (el) el.textContent = supMeta.at ? '🔒 انضاف جردك، والفروقات ظاهرة' : [`كتبت ${supFilled(supMine.data)} صنف`, supState].filter(Boolean).join(' · ');
        }
        // القائمة بتنبنى مرة وحدة، وبعدها بتتحدّث الأرقام بس، عشان ما تطير الخانة وهو عم يكتب
        function renderSupList() {
            const box = document.getElementById('supList');
            if (!box || !FORCE_VIEW_PARAM || !document.getElementById('package-0')) return;
            if (!box.children.length) {
                box.innerHTML = '<p class="sup-head" id="supHead" role="status"></p>' + inventoryData.map((it, i) => {
                    const gn = groupNames(i), cs = cartonSizeOf(i), pk = multInfo(i, 'pkg');
                    const f = (k, label, hint) => `<label ${k === 'u' ? '' : 'hidden'}><span>${label}${hint ? ` <small>${hint}</small>` : ''}</span><input type="text" class="sup-in" inputmode="decimal" autocomplete="off" data-i="${i}" data-k="${k}" oninput="onSupInput(this)" onfocus="showSupOps(this)"></label>`;
                    const un = multInfo(i, 'unit');
                    return `<div class="sup-row" data-i="${i}"><div class="sup-name"><b>${it.name}</b><span>الجرد الأساسي: <bdi dir="ltr" data-own></bdi></span></div><div class="sup-fields">`
                        + f('u', supUnitName(i), un.val !== 1 ? `${un.op === '/' ? '÷' : '×'} ${supNum(un.val)}` : '')
                        + f('p', gn.pkg.one, `× ${supNum(pk.val)}`) + f('c', 'كرتونة', `× ${supNum(cs)}`)
                        + '</div><div class="sup-sum" data-sum></div></div>';
                }).join('') + '<p class="db-empty" id="supNone" hidden>ما في نتائج</p>';
                fillSupInputs();
            }
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            let shown = 0;
            box.querySelectorAll('.sup-row').forEach(r => { const hit = !q || itemMatchesSearch(inventoryData[r.dataset.i], q); r.hidden = !hit; if (hit) shown++; });
            document.getElementById('supNone').hidden = !!shown;
            box.querySelectorAll('.sup-in').forEach(el => { el.disabled = !!supMeta.at || supMine.sid === null; }); // null = لسا ما وصل جرد هالفرع
            inventoryData.forEach((_, i) => updateSupRow(i));
            renderSupHead();
        }
        const SUP_UNITS = { PC: 'حبة', G: 'غرام', ML: 'مل', KG: 'كيلو' };
        function updateSupRow(i) {
            const row = document.querySelector(`.sup-row[data-i="${i}"]`);
            if (!row) return;
            const unit = SUP_UNITS[resultUnitOf(i)] || resultUnitOf(i), e = lookupByItem(supMine.data, inventoryData[i]) || {};
            row.querySelector('[data-own]').textContent = supNum(ownTotals[i] || 0);
            const bad = SUP_KS.some(k => supBad(e[k])), has = !!cleanSup(e), sum = row.querySelector('[data-sum]');
            row.querySelectorAll('.sup-in').forEach(el => {
                el.classList.toggle('bad', supBad(e[el.dataset.k]));
                if (el.dataset.k !== 'u') el.parentElement.hidden = !e[el.dataset.k] && document.activeElement !== el;
            });
            row.classList.toggle('filled', has && !bad);
            sum.textContent = bad ? '⚠️ الصيغة مش كاملة' : has ? `جردك: \u2066${supNum(rowSupTotal(i, cleanSup(e)))}\u2069 ${unit}` : '';
            sum.classList.toggle('bad', bad);
        }
        function fillSupInputs() {
            document.querySelectorAll('#supList .sup-in').forEach(el => {
                if (document.activeElement === el && !el.disabled && supMine.dirty) return;
                const e = lookupByItem(supMine.data, inventoryData[el.dataset.i]);
                el.value = (e && e[el.dataset.k]) || '';
            });
            inventoryData.forEach((_, i) => updateSupRow(i));
            renderSupHead();
        }
        // كيبورد الأرقام بالآيفون ما فيه ناقص ولا ضرب، فالإشارات بتطلع تحت الصنف اللي عم يكتب فيه
        let supOpTarget = null;
        function showSupOps(el) {
            supOpTarget = el;
            let bar = document.getElementById('supOps');
            if (!bar) {
                bar = document.createElement('div');
                bar.id = 'supOps';
                [['−', '-'], ['+', '+'], ['×', '*'], ['÷', '/'], ['(', '('], [')', ')']].forEach(([t, ch]) => {
                    const b = document.createElement('button');
                    b.type = 'button'; b.textContent = t;
                    b.addEventListener('pointerdown', ev => ev.preventDefault()); // ما يتسكّر الكيبورد
                    b.addEventListener('mousedown', ev => ev.preventDefault());
                    b.addEventListener('click', () => {
                        const x = supOpTarget;
                        if (!x || x.disabled) return;
                        x.setRangeText(ch, x.selectionStart, x.selectionEnd, 'end');
                        onSupInput(x);
                        x.focus();
                    });
                    bar.appendChild(b);
                });
            }
            el.closest('.sup-row').querySelector('.sup-fields').after(bar);
        }
        function updateSupSeg() {
            ['segSup', 'segBuy'].forEach(id => { document.getElementById(id).hidden = !FORCE_VIEW_PARAM; });
            document.getElementById('segBoard').hidden = FORCE_VIEW_PARAM && !supMeta.at;
        }
        // ═══════════ مشتريات السوبر فايزر: حدوده هو، لفايدته بس — ما بتوصل لحدود صاحب الجرد ولا بتنمسح مع جرد جديد ═══════════
        const SUPMIN_ROW = (window.BRANCH_ID || 'gardens') + '__supmin', SUPMIN_LS_KEY = 'supMin_' + (window.BRANCH_ID || 'gardens') + '_v1';
        let supMin = (() => { try { return JSON.parse(localStorage.getItem(SUPMIN_LS_KEY)); } catch (e) { return null; } })() || { data: {}, dirty: false };
        let supMinTimer = null, supMinBusy = false;
        const saveSupMin = () => { try { localStorage.setItem(SUPMIN_LS_KEY, JSON.stringify(supMin)); } catch (e) { showToast('⛔ ما انحفظ الحد! ذاكرة المتصفح ممتلئة أو محجوبة', 'error'); } };
        // الغرام والمل بيبينوا كيلو ولتر، زي خانات الجرد
        function minUnit(i) {
            const u = resultUnitOf(i);
            return u === 'G' ? { k: 1000, name: 'كيلو' } : u === 'ML' ? { k: 1000, name: 'لتر' } : { k: 1, name: SUP_UNITS[u] || u };
        }
        const minOf = i => { const e = lookupByItem(supMin.data, inventoryData[i]); return e ? parseFloat(e.v) || 0 : 0; };
        async function syncSupMin() {
            clearTimeout(supMinTimer);
            if (!FORCE_VIEW_PARAM || !supabaseClient) return;
            if (supMinBusy) { supMinTimer = setTimeout(syncSupMin, 800); return; }
            supMinBusy = true;
            try {
                const { data: row, error } = await supabaseClient.from(SUPABASE_TABLE).select('payload').eq('branch_id', SUPMIN_ROW).maybeSingle();
                if (error) throw error;
                supMin.data = mergeSup(supMin.data, row && payloadObj(row.payload).data);
                if (supMin.dirty) {
                    const sent = JSON.stringify(supMin.data);
                    const { error: err } = await supabaseClient.from(SUPABASE_TABLE).upsert({ branch_id: SUPMIN_ROW, payload: { data: JSON.parse(sent) }, history: [], updated_at: new Date().toISOString() });
                    if (err) throw err;
                    supMin.dirty = JSON.stringify(supMin.data) !== sent;
                    if (supMin.dirty) supMinTimer = setTimeout(syncSupMin, 800);
                }
                saveSupMin();
                document.querySelectorAll('.sup-min').forEach(el => { if (document.activeElement !== el) el.value = minOf(el.dataset.i) || ''; });
                renderSupNeeds();
            } catch (e) {
                console.warn('sup min', e);
                if (supMin.dirty) supMinTimer = setTimeout(syncSupMin, 15000);
            } finally { supMinBusy = false; }
        }
        function onSupMin(el) {
            const clean = sanitizeExprValue(el.value).replace(/[^0-9.]/g, '');
            if (clean !== el.value) el.value = clean;
            const key = keyForItem(inventoryData[el.dataset.i]), old = supMin.data[key] || {};
            supMin.data[key] = { v: clean, t: Math.max(Date.now(), (old.t || 0) + 1) };
            supMin.dirty = true;
            saveSupMin();
            renderSupNeeds();
            clearTimeout(supMinTimer);
            supMinTimer = setTimeout(syncSupMin, 1500);
        }
        // الكمية من ملف فودكس. قبل ما ينجلب جرده: أسماء بس، لأن الرقم بيكشف رصيد النظام
        function renderSupNeeds() {
            const sys = hiddenSystem || systemData || {}, hasFile = !!Object.keys(sys).length, need = [], none = [];
            inventoryData.forEach((it, i) => {
                const min = minOf(i), q = sys[it.sku.toLowerCase()];
                if (!(min > 0) || !hasFile) return;
                if (q === undefined) { none.push(it.name); return; }
                const u = minUnit(i), have = q / u.k;
                if (have < min) need.push({ name: it.name, have, min, buy: min - Math.max(0, have), unit: u.name });
            });
            const seg = document.getElementById('segBuyCount');
            seg.textContent = need.length;
            seg.hidden = !need.length;
            const box = document.getElementById('supNeeds');
            if (!box) return;
            const anyMin = inventoryData.some((_, i) => minOf(i) > 0);
            box.innerHTML = !anyMin ? '<div class="db-empty"><b>حط حد أدنى لأي صنف تحت</b><p>لما ينزل عنه بيطلعلك هون إنه لازم تشتريه. الحدود إلك إنت بس.</p></div>'
                : !hasFile ? '<div class="db-empty"><b>ما في ملف نظام مرفوع</b><p>لما ينرفع الملف بيطلعلك شو لازم تشتري.</p></div>'
                : (need.length ? `<div class="db-sec"><p class="sup-title">🛒 لازم تشتري<span class="db-count">${need.length}</span></p>`
                    + (hiddenSystem ? need.map(r => `<div class="db-row db-only"><span class="db-name">${r.name}</span></div>`).join('') + '<p class="db-hint sup-pad">الكميات بتطلع بعد ما ينجلب جردك.</p>'
                        : '<div class="db-head"><span>الصنف</span><span>عندك</span><span>الحد</span><span>اشتري</span></div>' + need.map(r => `<div class="db-row"><span class="db-name">${r.name}</span><span class="db-n" dir="ltr">${supNum(r.have)}</span><span class="db-n" dir="ltr">${supNum(r.min)}</span><span class="db-d neg"><b dir="ltr">${supNum(r.buy)}</b><small>${r.unit}</small></span></div>`).join(''))
                    + '</div>' : '<div class="db-empty"><b>✅ ما في شي تحت حدودك</b></div>')
                + (none.length ? `<p class="db-foot">⚠️ مش بالملف: ${none.join('، ')}</p>` : '');
        }
        function renderSupBuy() {
            const box = document.getElementById('supBuy');
            if (!box || !FORCE_VIEW_PARAM || !document.getElementById('package-0')) return;
            if (!box.children.length) box.innerHTML = '<div id="supNeeds"></div><div class="db-sec"><p class="sup-title">حدودك الدنيا</p>' + inventoryData.map((it, i) =>
                `<label class="sup-minrow" data-i="${i}"><span>${it.name}</span><input type="text" class="sup-in sup-min" inputmode="decimal" autocomplete="off" placeholder="—" data-i="${i}" value="${minOf(i) || ''}" oninput="onSupMin(this)"><small>${minUnit(i).name}</small></label>`).join('') + '</div>';
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            box.querySelectorAll('.sup-minrow').forEach(r => { r.hidden = !!q && !itemMatchesSearch(inventoryData[r.dataset.i], q); });
            renderSupNeeds();
        }

        // ═══════════ صفحة السوبر فايزر بتلحق الفرع المفتوح عند صاحب الجرد ═══════════
        const ACTIVE_ROW = '__active', ACTIVE_CHANNEL = 'inventory-live-active';
        let activeBranch = null, activeTimer = null, activeChannel = null, moving = false, lastTyped = 0;
        async function readActiveBranch() {
            const { data, error } = await supabaseClient.from(SUPABASE_TABLE).select('payload').eq('branch_id', ACTIVE_ROW).maybeSingle();
            if (error) throw error;
            activeBranch = (data && payloadObj(data.payload).branch) || null;
            return activeBranch;
        }
        function joinActive(onMove) {
            if (!supabaseClient || !supabaseClient.channel) return;
            try {
                activeChannel = supabaseClient.channel(ACTIVE_CHANNEL);
                if (onMove) activeChannel.on('broadcast', { event: 'branch' }, onMove);
                activeChannel.subscribe(() => {});
            } catch (e) { console.warn('active off', e); }
        }
        // صاحب الجرد: الفرع بيصير «الحالي» بعد 5 ثواني والصفحة قدامه، عشان الفتحة السريعة ما تنقل السوبر فايزر
        function scheduleAnnounce() {
            clearTimeout(activeTimer);
            if (!document.hidden) activeTimer = setTimeout(announceBranch, 5000);
        }
        async function announceBranch() {
            const me = window.BRANCH_ID || 'gardens';
            if (VIEW_ONLY || document.hidden || !supabaseClient) return;
            try {
                if (await readActiveBranch() !== me) {
                    const at = new Date().toISOString();
                    const { error } = await supabaseClient.from(SUPABASE_TABLE).upsert({ branch_id: ACTIVE_ROW, payload: { branch: me, at }, history: [], updated_at: at });
                    if (error) throw error;
                    activeBranch = me;
                    if (activeChannel) Promise.resolve(activeChannel.send({ type: 'broadcast', event: 'branch', payload: {} })).catch(() => {});
                }
            } catch (e) { console.warn('announce branch', e); }
            renderSupBox();
        }
        async function followOwner() {
            clearTimeout(activeTimer);
            if (!FORCE_VIEW_PARAM || moving || document.hidden || !supabaseClient) return;
            const again = ms => { activeTimer = setTimeout(followOwner, ms); };
            try {
                const b = await readActiveBranch(), me = window.BRANCH_ID || 'gardens';
                const links = [...document.querySelectorAll('#branchNav a[data-branch]')], to = links.find(a => a.dataset.branch === b);
                if (!to) { again(15000); return; }
                links.forEach(a => { a.style.display = a.dataset.branch === me ? '' : 'none'; }); // الفرع مش باختياره
                if (b === me) { again(15000); return; }
                if (Date.now() - lastTyped < 8000) { again(4000); return; } // عم يكتب: ما بننقله بنص الرقم
                // شغله بهالفرع لازم يوصل للسحابة قبل ما يطلع منه
                if (supMine.dirty) await pushSup();
                if (supMin.dirty) await syncSupMin();
                if (supMine.dirty || supMin.dirty) { again(5000); return; }
                moving = true;
                try { sessionStorage.setItem('toastNext', `انتقلت لـ${to.textContent.trim()}، لأن الجرد هلق هناك`); } catch (e) {}
                location.replace(to.href);
            } catch (e) { console.warn('follow', e); again(15000); }
        }
        document.addEventListener('DOMContentLoaded', () => {
            updateSupSeg();
            if (!VIEW_ONLY) {
                renderSupBox();
                setTimeout(refreshSupBox, 2500);
                document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshSupBox(); scheduleAnnounce(); });
                window.addEventListener('online', scheduleAnnounce);
                joinActive();
                scheduleAnnounce();
                return;
            }
            if (!FORCE_VIEW_PARAM) return;
            document.getElementById('searchInput').addEventListener('input', () => { renderSupList(); renderSupBuy(); });
            document.addEventListener('input', () => { lastTyped = Date.now(); }, true);
            setTimeout(() => { renderSupList(); renderSupBuy(); mergeSupFromCloud(); syncSupMin(); followOwner(); }); // بعد ما ينبني الجدول: الحساب بيقرأ حجم الطرد منه
            scheduleSupPush(4000); // شغل ضل من آخر مرة بدون نت
            document.addEventListener('visibilitychange', () => { if (document.hidden) { pushSup(); if (supMin.dirty) syncSupMin(); } else followOwner(); });
            joinActive(followOwner);
            window.addEventListener('online', async () => { await pullForViewer(false); scheduleSupPush(1500); syncSupMin(); followOwner(); });
        });
