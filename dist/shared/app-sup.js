// جرد السوبر فايزر (المطبخ تحت): بيكتبه من رابط المراجعة، وبيوصل لصف لحاله بالسحابة. صاحب الجرد بيجيبه بكبسة، وبينضاف للناتج بخانة لحاله.
// الحساب نفسه (supTotal) والمتغيرات (supUse, supMeta) بـ app.js، لأن calculateRow بتستعملهم.
        const SUP_ROW = (window.BRANCH_ID || 'gardens') + '__sup';
        const SUP_LS_KEY = 'supCount_' + (window.BRANCH_ID || 'gardens') + '_v1';
        const SUP_KS = ['p', ...SUP_CELLS, 'c']; // بيكتب بالحبة بس (u). الطرد والكرتونة بيبينوا بس إذا فيهم رقم انكتب قبل ما ينشالوا
        const SUP_BAGS = ['sk-0040', 'sk-0041']; // المعالق والشوك: بالكيس، ما في منهم حبة لحالها
        const supFilled = data => Object.values(data || {}).filter(e => cleanSup(e)).length;
        const supBad = v => !!String(v || '').trim() && !exprIsValid(v);

        // الفروقات على رابط المراجعة مخفية دايماً، إلا: كبستك «أظهر» (supMeta.show، للكل)، أو رمز (supMeta.code، للي كتبه بس).
        // رمز جديد بيبطّل القديم، وجرد جديد = supMeta جديد، فبترجع مخفية. الرمز نفسه ما بينحفظ، بصمته بس
        const SUP_KEY_LS = 'supKey_' + (window.BRANCH_ID || 'gardens') + '_v1';
        const supKey = () => { try { return localStorage.getItem(SUP_KEY_LS); } catch (e) { return null; } };
        let supKeyNow = supKey();
        const supShown = m => !!m && (m.show === true || (FORCE_VIEW_PARAM && !!m.code && m.code === supKeyNow));
        const keepShow = () => Object.assign({}, supMeta.show === undefined ? null : { show: supMeta.show }, supMeta.code ? { code: supMeta.code } : null); // بلا مفتاح فاضي: بيخلّي كل حفظ يبين كأنه تعديل
        async function supCodeHash(code) {
            const text = [window.BRANCH_ID || 'gardens', supMeta.sid, code].join(':');
            return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        // عندك: كل كبسة نسخ = رمز جديد، والقديم بيبطّل عند اللي معه
        async function copyReviewLinkWithCode() {
            if (VIEW_ONLY) return;
            const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
            const text = `${reviewUrl()}\nرمز الفروقات: ${code}`;
            let copied = true;
            try { await navigator.clipboard.writeText(text); } catch (e) { copied = false; fallbackCopy(text); }
            supMeta = Object.assign({}, supMeta, { show: false, code: await supCodeHash(code) });
            await publishSup(`${copied ? 'انتسخ' : 'تم'} الرابط مع رمز جديد ✓ ${code} — القديم بطّل`);
        }
        // عند اللي فاتح الرابط
        function renderSupKey() {
            const box = document.getElementById('supKeyBox');
            if (box) box.hidden = !(FORCE_VIEW_PARAM && supMeta.code && !supShown(supMeta));
        }
        async function enterSupCode(ev) {
            ev.preventDefault();
            const el = document.getElementById('supKeyInput');
            const code = el.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
            const hash = await supCodeHash(code);
            if (code.length !== 6 || hash !== supMeta.code) { showToast('الرمز غلط أو بطّل. اطلب الجديد من صاحب الجرد', 'error'); el.select(); return; }
            supKeyNow = hash;
            try { localStorage.setItem(SUP_KEY_LS, hash); } catch (e) {}
            el.value = '';
            el.blur();
            await pullForViewer(true);
        }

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
            fillSupInputs();
        }
        function renderSupBox() {
            const note = document.getElementById('supNote');
            if (!note || VIEW_ONLY) return;
            const n = supRow && supRow.sid === supMeta.sid ? supFilled(supRow.data) : 0, pulled = supMeta.at;
            const late = pulled && n && supRow.at > (supMeta.src || '');
            note.textContent = supMeta.wiped ? 'مسحته من عندك. شغله محفوظ عنده، و«جلب» بيرجّعه'
                : late ? '⚠️ عدّل بعد ما جبت جرده. اجلبه من جديد'
                : pulled ? `انضاف ${supUse.filter(Boolean).length} صنف ${liveTime(pulled)}`
                : n ? `كتب ${n} صنف، آخر تعديل ${liveTime(supRow.at)}` : 'لسا ما كتب شي';
            note.textContent += supShown(supMeta) ? ' · 👁️ الفروقات ظاهرة للكل' : supMeta.code ? ' · 🔑 الفروقات للي معه الرمز بس' : ' · الفروقات مخفية';
            document.getElementById('supShowBtn').textContent = supShown(supMeta) ? '🙈 اخفِ الفروقات' : '👁️ أظهر الفروقات للكل';
            document.getElementById('supKeyOffBtn').hidden = !supMeta.code || supShown(supMeta);
            if (activeBranch === (window.BRANCH_ID || 'gardens')) note.textContent += ' · صفحته على هالفرع';
            document.getElementById('supPullBtn').textContent = pulled ? '📥 جلب من جديد' : '📥 جلب جرده';
            document.getElementById('supOpenBtn').hidden = !pulled;
            document.getElementById('supWipeBtn').hidden = !!supMeta.wiped || !(n || supUse.some(Boolean));
        }
        async function publishSup(okMsg) {
            inventoryData.forEach((_, i) => calculateRow(i));
            refreshOpenCard();
            saveData(true);
            renderSupBox();
            fillSupInputs();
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
                const row = await fetchSupRow();
                const data = mergeSup(supMeta.fix, row && row.data), n = supFilled(data); // تعديلك وتعديله على نفس الصنف: الأحدث بيمشي
                const bad = inventoryData.filter((it, i) => supProblem(i, lookupByItem(data, it))).map(it => it.name);
                const ask = (n ? `السوبر فايزر كتب ${n} صنف.\nبينضافوا لجردك بخانة لحالهم، وبتتسكّر خاناته.` : 'السوبر فايزر ما كتب ولا صنف.\nبدك تسكّر خاناته هيك؟')
                    + (bad.length ? `\n\n⚠️ فيها غلط (سالب أو مش كاملة) وبتنحسب صفر: ${bad.join('، ')}` : '');
                if (!confirm(ask)) return;
                inventoryData.forEach((it, i) => { supUse[i] = cleanSup(lookupByItem(data, it)); });
                supMeta = { sid: supMeta.sid, at: new Date().toISOString(), src: row ? row.at : '', fix: Object.fromEntries(Object.entries(supMeta.fix || {}).filter(([k, e]) => data[k] === e)), ...keepShow() }; // اللي عدّله هو بعدك: نسخته بتمشي
                await publishSup(n ? `انضاف جرد السوبر فايزر ✓ ${n} صنف` : 'تسكّرت خاناته ✓');
            } catch (e) {
                console.error('Sup pull failed', e);
                showToast('ما قدرت أجيب جرد السوبر فايزر — تأكد من النت وجرّب كمان مرة', 'error');
            } finally { btn.disabled = false; renderSupBox(); }
        }
        // بتفتح الفروقات عنده وبتسكّرها وبس: لا جرده بينضاف ولا بينشال، ولا خاناته بتتغيّر
        async function toggleSupShow() {
            if (VIEW_ONLY) return;
            const on = !supShown(supMeta);
            if (on) {
                if (!Object.keys(systemData || {}).length) { showToast('ارفع ملف النظام أول، بدونه ما في فروقات يشوفها', 'warning'); return; }
                const n = supMeta.at ? 0 : supFilled(supEntries());
                if (n && !confirm(`السوبر فايزر كاتب ${n} صنف ولسا ما جلبتهم، فالفروقات اللي رح يشوفها بدون جرده.\nوإذا لسا عم يعدّ، رح يعرف الرقم المطلوب.\nبدك تظهرها؟`)) return;
            }
            const btn = document.getElementById('supShowBtn');
            btn.disabled = true;
            supMeta = Object.assign({}, supMeta, { show: on });
            delete supMeta.code; // اخفاء = عن الكل، وإظهار ما بدّه رمز
            try { await publishSup(on ? 'الفروقات ظاهرة لكل اللي معه الرابط ✓' : 'انخفت الفروقات عن الكل ✓'); }
            finally { btn.disabled = false; }
        }
        async function dropSupCode() {
            if (VIEW_ONLY) return;
            supMeta = Object.assign({}, supMeta, { show: false });
            delete supMeta.code;
            await publishSup('بطّل الرمز ✓ وانخفت الفروقات عن الكل');
        }
        async function reopenSup() {
            if (VIEW_ONLY || !confirm('ينشال جرد السوبر فايزر من جردك، وترجع خاناته مفتوحة وتنخفي عنه الفروقات؟\nأرقامه بتضل عنده.')) return;
            supUse.fill(null);
            supMeta = { sid: supMeta.sid, at: null, fix: supMeta.fix };
            await publishSup('رجعت خاناته مفتوحة ✓');
        }
        async function wipeSup() {
            if (VIEW_ONLY || !confirm('ينمسح جرد السوبر فايزر من عندك إنت بس، مع تعديلاتك عليه؟\nشغله بيضل كامل عنده، و«جلب» بيرجّعه.')) return;
            supUse.fill(null);
            supMeta = { sid: supMeta.sid, at: supMeta.at, src: supMeta.src, wiped: true, ...keepShow() };
            await publishSup('انمسح من عندك ✓ وشغله ضل عنده');
        }

        // ═══════════ نفس الصفحة عند الطرفين: هو بيكتب بشغله، وإنت بنسختك عندك (supMeta.fix) — تعديلك ما بيغيّر أرقامه ═══════════
        function supEntries() {
            if (FORCE_VIEW_PARAM) return supMine.data;
            if (supMeta.at) { const o = {}; inventoryData.forEach((it, i) => { if (supUse[i]) o[keyForItem(it)] = supUse[i]; }); return mergeSup(o, supMeta.fix); }
            const live = supRow && supRow.sid === supMeta.sid && !supMeta.wiped ? supRow.data : null;
            return mergeSup(supMeta.fix, live);
        }
        const supEntry = i => lookupByItem(supEntries(), inventoryData[i]) || {};
        function writeSup(i, patch) {
            const key = keyForItem(inventoryData[i]), old = supEntry(i);
            const last = Math.max(old.t || 0, ((supMeta.fix || {})[key] || {}).t || 0);
            const e = Object.assign({}, old, patch, { t: Math.max(Date.now(), last + 1) });
            if (FORCE_VIEW_PARAM) {
                supMine.data[key] = e;
                supMine.dirty = true;
                supState = '⏳ عم ينحفظ';
                saveSupMine();
                scheduleSupPush(1500);
            } else {
                supMeta = Object.assign({}, supMeta, { fix: Object.assign({}, supMeta.fix, { [key]: e }) });
                if (supMeta.at) supUse[i] = cleanSup(e);
                calculateRow(i); // وبتنحفظ وبترتفع لحالها
                renderSupBox();
            }
            updateSupRow(i);
            renderSupHead();
        }
        const SUP_ERR = { bad: '⚠️ الصيغة غلط أو مش كاملة', neg: '⛔ الناتج بالسالب. راجع الأرقام', inf: '⛔ قسمة على صفر. راجع الأرقام', less: '⛔ الوزن أقل من العلبة. راجع الأرقام' };
        function supProblem(i, e) {
            if (!e) return '';
            return SUP_KS.some(k => supBad(e[k])) ? 'bad' : rowSupCalc(i, cleanSup(e)).err;
        }
        const supLocked = () => FORCE_VIEW_PARAM && (!!supMeta.at || supMine.sid === null); // null = لسا ما وصل جرد هالفرع

        // ─── علب وسطول للطرح ───
        const supTareKey = i => 'w:' + keyForItem(inventoryData[i]); // علبه هو: مع حدوده، فبتضل من جرد لجرد
        const supOwnTares = i => cleanTares((supMin.data[supTareKey(i)] || {}).v);
        let supTareForm = null; // الصنف اللي نموذج إضافة العلبة مفتوح فيه
        function supTareList(i) {
            const out = [];
            taresOf(i).concat(FORCE_VIEW_PARAM ? supOwnTares(i) : [], cleanTareUse(supEntry(i).w)).forEach(d => { if (!out.some(x => x.id === d.id || (x.name === d.name && x.g === d.g))) out.push(d); });
            return out;
        }
        function renderSupTares(i) {
            const box = document.querySelector(`.sup-row[data-i="${i}"] .sup-tares`);
            if (!box || (supTareForm === i && box.querySelector('.sup-free'))) return; // عم يكتب علبة جديدة
            const uses = cleanTareUse(supEntry(i).w), off = supLocked();
            box.replaceChildren();
            const btn = (cls, txt, label, fn) => { const b = mkBtn(cls, txt, label, fn); b.disabled = off; return b; };
            supTareList(i).forEach(d => {
                const u = uses.find(x => x.id === d.id || (x.name === d.name && x.g === d.g)), c = u ? u.c : 0, wrap = document.createElement('div');
                wrap.className = 'sup-tare' + (c ? ' on' : '');
                const name = document.createElement('span');
                name.textContent = `${d.name} ${fmtG(d.g)} غ` + (c > 1 ? ` × ${c}` : '');
                wrap.appendChild(name);
                if (c) wrap.append(btn('', '−', 'أقل', () => setSupTare(i, d, c - 1)), btn('', '+', 'علبة كمان', () => setSupTare(i, d, c + 1)));
                else wrap.appendChild(btn('', 'اطرح', 'اطرح ' + d.name, () => setSupTare(i, d, 1)));
                box.appendChild(wrap);
            });
            if (supTareForm === i && !off) {
                const f = document.createElement('div');
                f.className = 'sup-tareform';
                f.innerHTML = '<input class="sup-free" type="text" maxlength="30" placeholder="علبة أو سطل" aria-label="الاسم"><input class="sup-free" type="text" inputmode="decimal" placeholder="الوزن بالغرام" aria-label="الوزن بالغرام">';
                f.append(mkBtn('save', 'احفظ واطرح', 'احفظ العلبة واطرحها', () => saveSupTare(i, f)), mkBtn('', 'إلغاء', 'إلغاء', () => { supTareForm = null; f.remove(); renderSupTares(i); }));
                box.appendChild(f);
            } else if (!off) box.appendChild(btn('add', '➕ علبة أو سطل', 'أضف علبة أو سطل', () => { const old = supTareForm; supTareForm = i; if (old !== null && old !== i) { const o = document.querySelector(`.sup-row[data-i="${old}"] .sup-tareform`); if (o) o.remove(); renderSupTares(old); } renderSupTares(i); const x = document.querySelector(`.sup-row[data-i="${i}"] .sup-free`); if (x) x.focus(); }));
        }
        function setSupTare(i, d, c) {
            const rest = cleanTareUse(supEntry(i).w).filter(x => x.id !== d.id && !(x.name === d.name && x.g === d.g));
            writeSup(i, { w: c > 0 ? rest.concat({ id: d.id, name: d.name, g: d.g, c }) : rest });
        }
        function saveSupTare(i, f) {
            const [nm, gr] = f.querySelectorAll('input'), p = parseTareG(gr.value);
            if (!p) { showToast('اكتب وزن العلبة بالغرام، مثلاً 350', 'error'); gr.focus(); return; }
            const d = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: nm.value.replace(/\s+/g, ' ').trim().slice(0, 30) || 'علبة', g: p.g };
            if (FORCE_VIEW_PARAM) {
                const k = supTareKey(i), old = supMin.data[k] || {};
                supMin.data[k] = { v: supOwnTares(i).concat(d), t: Math.max(Date.now(), (old.t || 0) + 1) };
                supMin.dirty = true;
                saveSupMin();
                clearTimeout(supMinTimer);
                supMinTimer = setTimeout(syncSupMin, 1500);
            } else editExtras(i, { tares: taresOf(i).concat(d) });
            supTareForm = null;
            f.remove();
            setSupTare(i, d, 1);
        }
        const supText = i => { const e = supUse[i]; return e ? SUP_KS.filter(k => e[k]).map(k => `${{ p: groupNames(i).pkg.one, c: 'كرتونة' }[k] || supUnitName(i)}: \u2066${e[k]}\u2069`).concat((e.w || []).map(w => `ناقص ${String(w.name).replace(/[&<>"]/g, '')} ${fmtG(w.g)} غ × ${w.c}`)).join(' · ') : ''; };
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
            supRevealed = supShown(supMeta);
            if (supMine.sid !== supMeta.sid) {
                if (supMine.sid !== null && supFilled(supMine.data)) { try { localStorage.setItem(SUP_LS_KEY + '_prev', JSON.stringify(supMine)); } catch (e) {} } // نسخة أمان وحدة
                supMine = { sid: supMeta.sid, data: {}, dirty: false };
                supState = '';
                saveSupMine();
                fillSupInputs();
                mergeSupFromCloud();
            }
            // عم يكتب جرده: التبويب بيطلعله، بس ما بننقله من خاناته
            if (!wasRevealed && supRevealed && invView === 'sup' && (supMeta.at || !supFilled(supMine.data))) setInvView('board');
            if (wasRevealed && !supRevealed) setInvView('sup');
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
            const clean = sanitizeExprValue(el.value);
            if (clean !== el.value) el.value = clean;
            writeSup(+el.dataset.i, { [el.dataset.k]: clean.trim() });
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
            if (el && !FORCE_VIEW_PARAM) { el.textContent = supMeta.at ? 'جرد السوبر فايزر اللي جلبته. تعديلك هون بيتغيّر عندك بس، وأرقامه بتضل عنده' : 'شغل السوبر فايزر لحظة بلحظة. تعديلك هون عندك بس، وبينحسب لما تجلب جرده'; return; }
            if (el) el.textContent = supMeta.at ? '🔒 انضاف جردك' + (supShown(supMeta) ? '، والفروقات ظاهرة' : '') : [`كتبت ${supFilled(supMine.data)} صنف`, supState, supShown(supMeta) && supFilled(supMine.data) ? 'الفروقات لسا بدون جردك' : ''].filter(Boolean).join(' · ');
        }
        // القائمة بتنبنى مرة وحدة، وبعدها بتتحدّث الأرقام بس، عشان ما تطير الخانة وهو عم يكتب
        function renderSupList() {
            const box = document.getElementById('supList');
            if (!box || (VIEW_ONLY && !FORCE_VIEW_PARAM) || !document.getElementById('package-0')) return;
            if (!box.children.length) {
                box.innerHTML = '<p class="sup-head" id="supHead" role="status"></p>' + inventoryData.map((it, i) => {
                    const gn = groupNames(i), cs = cartonSizeOf(i), pk = multInfo(i, 'pkg');
                    const f = (k, label, hint) => `<label ${SUP_CELLS.includes(k) ? '' : 'hidden'}><span>${label}${hint ? ` <small>${hint}</small>` : ''}</span><input type="text" class="sup-in" inputmode="decimal" autocomplete="off" data-i="${i}" data-k="${k}" oninput="onSupInput(this)" onfocus="showSupOps(this)"></label>`;
                    const un = multInfo(i, 'unit');
                    return `<div class="sup-row" data-i="${i}"><div class="sup-name"><b>${it.name}</b><span>الجرد الأساسي: <bdi dir="ltr" data-own></bdi></span></div><div class="sup-fields">`
                        + f('u', supUnitName(i), un.val !== 1 ? `${un.op === '/' ? '÷' : '×'} ${supNum(un.val)}` : '') + f('u2', '2') + f('u3', '3')
                        + f('p', gn.pkg.one, `× ${supNum(pk.val)}`) + f('c', 'كرتونة', `× ${supNum(cs)}`)
                        + `</div>${TARE_UNIT[it.unit] ? '<div class="sup-tares"></div>' : ''}<div class="sup-sum" data-sum></div></div>`;
                }).join('') + '<p class="db-empty" id="supNone" hidden>ما في نتائج</p>';
                fillSupInputs();
            }
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            let shown = 0;
            box.querySelectorAll('.sup-row').forEach(r => { const hit = !q || itemMatchesSearch(inventoryData[r.dataset.i], q); r.hidden = !hit; if (hit) shown++; });
            document.getElementById('supNone').hidden = !!shown;
            box.querySelectorAll('.sup-in').forEach(el => { el.disabled = supLocked(); });
            inventoryData.forEach((_, i) => updateSupRow(i));
            renderSupHead();
        }
        const SUP_UNITS = { PC: 'حبة', G: 'غرام', ML: 'مل', KG: 'كيلو' };
        function updateSupRow(i) {
            const row = document.querySelector(`.sup-row[data-i="${i}"]`);
            if (!row) return;
            const unit = SUP_UNITS[resultUnitOf(i)] || resultUnitOf(i), e = supEntry(i);
            row.querySelector('[data-own]').textContent = supNum(ownTotals[i] || 0);
            const err = supProblem(i, e), bad = !!err, has = !!cleanSup(e), sum = row.querySelector('[data-sum]');
            renderSupTares(i);
            row.querySelectorAll('.sup-in').forEach(el => {
                el.classList.toggle('bad', supBad(e[el.dataset.k]) || (bad && err !== 'bad' && !!e[el.dataset.k]));
                if (!SUP_CELLS.includes(el.dataset.k)) el.parentElement.hidden = !e[el.dataset.k] && document.activeElement !== el;
            });
            row.classList.toggle('filled', has && !bad);
            row.classList.toggle('error', bad);
            sum.textContent = bad ? SUP_ERR[err] : has ? `${FORCE_VIEW_PARAM ? 'جردك' : 'جرده'}: \u2066${supNum(rowSupCalc(i, cleanSup(e)).total)}\u2069 ${unit}` : '';
            sum.classList.toggle('bad', bad);
        }
        function fillSupInputs() {
            document.querySelectorAll('#supList .sup-in').forEach(el => {
                if (document.activeElement === el && !el.disabled && (supMine.dirty || !FORCE_VIEW_PARAM)) return;
                el.value = supEntry(el.dataset.i)[el.dataset.k] || '';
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
            document.getElementById('segBuy').hidden = !FORCE_VIEW_PARAM;
            const seg = document.getElementById('segSup');
            seg.hidden = VIEW_ONLY && !FORCE_VIEW_PARAM;
            seg.textContent = FORCE_VIEW_PARAM ? 'جردك' : '🍳 جرده';
            document.getElementById('segBoard').hidden = FORCE_VIEW_PARAM && !supShown(supMeta);
            renderSupKey();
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
                    + (hiddenSystem ? need.map(r => `<div class="db-row db-only"><span class="db-name">${r.name}</span></div>`).join('') + '<p class="db-hint sup-pad">الكميات بتطلع لما تنفتحلك الفروقات.</p>'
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
        // الفرع الحالي = آخر فرع انفتح أو انكتب فيه رقم. وقت التعديل محفوظ مع جرد كل فرع، فبيمشي حتى لو صاحب الجرد فاتح أكثر من نافذة
        const branchLinks = () => [...document.querySelectorAll('#branchNav a[data-branch]')];
        let activeAt = 0;
        async function readActiveBranch() {
            const { data, error } = await supabaseClient.from(SUPABASE_TABLE).select('branch_id, ts:payload->>timestamp, branch:payload->>branch, at:payload->>at')
                .in('branch_id', [ACTIVE_ROW, ...branchLinks().map(a => a.dataset.branch)]);
            if (error) throw error;
            activeBranch = null; activeAt = 0;
            (data || []).forEach(r => {
                const t = new Date(r.branch_id === ACTIVE_ROW ? r.at : r.ts).getTime() || 0;
                if (t > activeAt) { activeAt = t; activeBranch = r.branch_id === ACTIVE_ROW ? r.branch : r.branch_id; }
            });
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
        // صاحب الجرد: الفرع بيصير «الحالي» بعد ثانيتين والصفحة قدامه، عشان الفتحة السريعة ما تنقل السوبر فايزر
        function scheduleAnnounce(ms) {
            clearTimeout(activeTimer);
            if (!document.hidden) activeTimer = setTimeout(announceBranch, ms > 0 ? ms : 2000);
        }
        // كتابة رقم بالفرع: بيصير الحالي على طول، بدون ما نستنى الرفع
        let editAnnounced = 0;
        function announceOnEdit() {
            if (VIEW_ONLY || Date.now() - editAnnounced < 10000) return;
            editAnnounced = Date.now();
            scheduleAnnounce(300);
        }
        async function announceBranch() {
            const me = window.BRANCH_ID || 'gardens';
            if (VIEW_ONLY || document.hidden || !supabaseClient) return;
            try {
                if (await readActiveBranch() !== me) {
                    const at = new Date(Math.max(Date.now(), activeAt + 1)).toISOString();
                    const { error } = await supabaseClient.from(SUPABASE_TABLE).upsert({ branch_id: ACTIVE_ROW, payload: { branch: me, at }, history: [], updated_at: at });
                    if (error) throw error;
                    activeBranch = me;
                    if (activeChannel) Promise.resolve(activeChannel.send({ type: 'broadcast', event: 'branch', payload: {} })).catch(() => {});
                }
            } catch (e) { console.warn('announce branch', e); }
            renderSupBox();
        }
        async function followOwner(force) { // force === true: كبسة «تحديث» — بتروح للفرع الحالي على طول حتى لو كان متنقل بإيده
            if (force === true) { setManualFrom(null); lastTyped = 0; }
            clearTimeout(activeTimer);
            if (!FORCE_VIEW_PARAM || moving || document.hidden || !supabaseClient) return;
            const again = ms => { activeTimer = setTimeout(followOwner, ms); };
            try {
                const b = await readActiveBranch(), me = window.BRANCH_ID || 'gardens';
                const links = branchLinks(), to = links.find(a => a.dataset.branch === b);
                links.forEach(a => a.classList.toggle('counting', a === to));
                if (!to) { again(10000); return; }
                // راح لفرع بإيده: بيضل فيه لحد ما صاحب الجرد ينتقل لفرع ثاني
                if (b === me || (manualFrom() && manualFrom() !== b)) setManualFrom(null);
                if (b === me || manualFrom() === b) { again(10000); return; }
                if (Date.now() - lastTyped < 5000) { again(1500); return; } // عم يكتب: ما بننقله بنص الرقم
                // شغله بهالفرع لازم يوصل للسحابة قبل ما يطلع منه
                if (supMine.dirty) await pushSup();
                if (supMin.dirty) await syncSupMin();
                if (supMine.dirty || supMin.dirty) { again(5000); return; }
                moving = true;
                try { sessionStorage.setItem('toastNext', `انتقلت لـ${to.textContent.trim()}، لأن الجرد هلق هناك`); } catch (e) {}
                location.replace(to.href);
            } catch (e) { console.warn('follow', e); again(10000); }
        }
        const MANUAL_KEY = 'supManualFrom';
        const manualFrom = () => { try { return sessionStorage.getItem(MANUAL_KEY); } catch (e) { return null; } };
        const setManualFrom = b => { try { if (b) sessionStorage.setItem(MANUAL_KEY, b); else sessionStorage.removeItem(MANUAL_KEY); } catch (e) {} };
        // التنقل اليدوي: بنرفع اللي كتبه أول (بحد أقصى 3 ثواني)، وبعدها بيروح
        async function manualNav(e) {
            const a = e.target.closest('#branchNav a[data-branch]');
            if (!a) return;
            e.preventDefault();
            e.stopPropagation();
            if (moving || a.dataset.branch === (window.BRANCH_ID || 'gardens')) return;
            moving = true;
            setManualFrom(activeBranch && activeBranch !== a.dataset.branch ? activeBranch : null);
            await Promise.race([Promise.all([supMine.dirty && pushSup(), supMin.dirty && syncSupMin()]), new Promise(r => setTimeout(r, 3000))]);
            location.href = a.href;
        }
        document.addEventListener('DOMContentLoaded', () => {
            updateSupSeg();
            if (!VIEW_ONLY) {
                renderSupBox();
                document.getElementById('searchInput').addEventListener('input', () => { if (invView === 'sup') renderSupList(); });
                setTimeout(refreshSupBox, 2500);
                document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshSupBox(); scheduleAnnounce(); });
                ['online', 'focus', 'pageshow'].forEach(ev => window.addEventListener(ev, () => scheduleAnnounce()));
                document.addEventListener('input', e => { if (e.target.matches('input[id^="input"], input[id^="cinput"]')) announceOnEdit(); }, true);
                joinActive();
                scheduleAnnounce();
                return;
            }
            if (!FORCE_VIEW_PARAM) return;
            document.getElementById('searchInput').addEventListener('input', () => { renderSupList(); renderSupBuy(); });
            document.addEventListener('input', () => { lastTyped = Date.now(); }, true);
            if ((performance.getEntriesByType('navigation')[0] || {}).type === 'reload') setManualFrom(null); // الرفرش زي كبسة «تحديث»
            setTimeout(() => { renderSupList(); renderSupBuy(); mergeSupFromCloud(); syncSupMin(); followOwner(); }); // بعد ما ينبني الجدول: الحساب بيقرأ حجم الطرد منه
            scheduleSupPush(4000); // شغل ضل من آخر مرة بدون نت
            document.addEventListener('visibilitychange', () => { if (document.hidden) { pushSup(); if (supMin.dirty) syncSupMin(); } else followOwner(); });
            joinActive(followOwner);
            document.addEventListener('click', manualNav, true);
            window.addEventListener('online', async () => { await pullForViewer(false); scheduleSupPush(1500); syncSupMin(); followOwner(); });
        });
