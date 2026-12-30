// المواد المشيولة من الجرد الحالي — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
        // «شيل من هالجرد»: المادة بتختفي من الجدول والفروقات والملفات، وأرقامها بتضل محفوظة (removed[i] بـ app.js)
        // بترجع من تبويب «المشيولة» أو من بطاقتها، وبترجع لحالها مع «جرد جديد» أو «مسح كل الجرد»
        let pendingRemove = null; // { list: [أرقام المواد], out: شيل أو رجّع }
        function askRemove(list, out) {
            if (VIEW_ONLY || !list.length) return;
            pendingPasswordAction = 'remove';
            pendingRemove = { list, out };
            const what = list.length === 1 ? `«${inventoryData[list[0]].name}»` : `${list.length} مواد`;
            setPwText(out ? `🗑️ شيل ${what} من هالجرد` : `↩️ رجّع ${what} للجرد`,
                out ? 'ما بتطلع بالجدول ولا بالفروقات ولا بملف فودكس. بترجّعها من تبويب «المشيولة» بأي وقت، وأرقامها بتضل محفوظة. اكتب كلمة السر'
                    : 'بترجع للجدول والملفات بنفس أرقامها. اكتب كلمة السر');
            document.getElementById('passwordModal').classList.add('show');
            document.getElementById('passwordInput').value = '';
            document.getElementById('passwordInput').focus();
        }
        const restoreAllRemoved = () => askRemove(removedList(), false);
        function applyRemove() {
            const p = pendingRemove;
            pendingRemove = null;
            if (VIEW_ONLY || !p) return;
            p.list.forEach(i => { removed[i] = p.out; calculateRow(i); }); // calculateRow بتحدّث المجاميع وبتحفظ وبترفع
            refreshRemovedUI();
            renderCountStatus();
            renderDiffBoard();
            refreshCardList();
            const what = p.list.length === 1 ? inventoryData[p.list[0]].name : `${p.list.length} مواد`;
            showToast(p.out ? `🗑️ انشالت ${what} من هالجرد` : `↩️ رجعت ${what} للجرد`, 'success');
        }
        const removedList = () => inventoryData.map((_, i) => i).filter(i => removed[i]);
        const activeCount = () => inventoryData.length - removedList().length;
        const removedNote = n => n ? ` (بدون ${n} مشيولة)` : '';

        function refreshRemovedUI() {
            const n = removedList().length, seg = document.getElementById('segOut'), cnt = document.getElementById('segOutCount');
            document.querySelectorAll('#tableBody tr[data-index]').forEach(r => r.classList.toggle('row-out', removed[r.dataset.index]));
            seg.hidden = FORCE_VIEW_PARAM || (!n && invView !== 'out');
            cnt.textContent = n;
            cnt.hidden = !n;
            if (cardIdx !== null && cardIdx !== undefined) renderCardOut(cardIdx);
        }
        function renderCardOut(idx) {
            document.getElementById('icardOut').hidden = !removed[idx];
            document.getElementById('icardOutBtn').hidden = removed[idx];
        }
        function renderRemovedList(box) {
            const q = normalizeSearch(document.getElementById('searchInput').value.trim());
            const list = removedList(), shown = list.filter(i => !q || itemMatchesSearch(inventoryData[i], q));
            if (!shown.length) {
                box.innerHTML = `<div class="db-empty"><b>${list.length ? 'ما في نتائج' : 'ما في مواد مشيولة'}</b>${list.length ? '' : '<p>اكبس 🗑️ جنب اسم أي مادة بـ«الجدول الكامل» لتشيلها من هالجرد.</p>'}</div>`;
                return;
            }
            box.innerHTML = '<p class="out-hint">هاي المواد مش بهالجرد: ما بتطلع بالجدول ولا بالفروقات ولا بملف فودكس. مع «جرد جديد» أو «مسح كل الجرد» بترجع لحالها.</p>'
                + shown.map(i => `<div class="out-row"><span><b>${inventoryData[i].name}</b><small><bdi dir="ltr">${inventoryData[i].sku}</bdi>${isItemUncounted(i) ? ' · ما كان معدود' : ` · معدود <bdi dir="ltr">${document.getElementById(`result-${i}`).textContent}</bdi>`}</small></span>`
                    + (VIEW_ONLY ? '' : `<button type="button" class="btn" onclick="askRemove([${i}], false)">↩️ رجّعها</button>`) + '</div>').join('')
                + (VIEW_ONLY || list.length < 2 ? '' : `<button type="button" class="btn out-all" onclick="restoreAllRemoved()">↩️ رجّع الكل (${list.length})</button>`);
        }
