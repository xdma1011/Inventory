// الباركود والبحث الصوتي — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
        // ═══════════ ماسح الباركود: طرد وحبة، بحث أو إضافة مباشرة ═══════════
        const BARCODE_LS_KEY = 'barcodeMap_' + (window.BRANCH_ID || 'gardens') + '_v1';
        function loadBarcodeMap() {
            try { return JSON.parse(localStorage.getItem(BARCODE_LS_KEY)) || {}; }
            catch (e) { return {}; }
        }
        let barcodeMap = loadBarcodeMap();
        function saveBarcodeMap() { try { localStorage.setItem(BARCODE_LS_KEY, JSON.stringify(barcodeMap)); } catch (e) {} }
        // يدمج باركودات معرَّفة مسبقاً بـ data.js (pkgBarcode/unitBarcode) داخل كل صنف —
        // لا تُكتب فوق أي ربط يدوي محفوظ مسبقاً بنفس الكود، ويُعاد تشغيلها بعد أي تعديل على data.js
        function mergeStaticBarcodesFromData() {
            let added = 0;
            inventoryData.forEach(item => {
                if (item.pkgBarcode && !barcodeMap[item.pkgBarcode]) { barcodeMap[item.pkgBarcode] = { sku: item.sku, type: 'pkg' }; added++; }
                if (item.unitBarcode && !barcodeMap[item.unitBarcode]) { barcodeMap[item.unitBarcode] = { sku: item.sku, type: 'unit' }; added++; }
            });
            if (added) saveBarcodeMap();
        }
        mergeStaticBarcodesFromData();
        function findByBarcode(code) {
            const m = barcodeMap[code];
            if (!m) return null;
            const idx = inventoryData.findIndex(x => x.sku === m.sku);
            if (idx < 0) return null;
            return { index: idx, type: m.type };
        }
        function assignBarcode(code, index, type) {
            barcodeMap[code] = { sku: inventoryData[index].sku, type };
            saveBarcodeMap();
        }

        let scannerMode = null;      // 'search' | 'add'
        let scannerStream = null;
        let scannerDetector = null;
        let scannerLoopId = null;
        let lastScannedCode = null, lastScanTime = 0;

        function openScanner(mode) {
            scannerMode = mode;
            document.getElementById('scanTitle').textContent = mode === 'add' ? '➕ مسح وإضافة مباشرة' : '📷 مسح للبحث';
            document.getElementById('scanModal').classList.add('show');
            resetScanPanels();
            startCamera();
        }
        function closeScanner() {
            document.getElementById('scanModal').classList.remove('show');
            stopCamera();
        }
        function stopCamera() {
            if (scannerLoopId) cancelAnimationFrame(scannerLoopId);
            scannerLoopId = null;
            if (scannerStream) { scannerStream.getTracks().forEach(t => t.stop()); scannerStream = null; }
        }
        async function startCamera() {
            const statusEl = document.getElementById('scanStatus');
            document.getElementById('scanManualBox').style.display = 'none';
            if (!('BarcodeDetector' in window)) {
                statusEl.textContent = '⚠️ متصفحك لا يدعم قراءة الباركود بالكاميرا (جرّب Chrome) — استخدم الإدخال اليدوي تحت';
                document.getElementById('scanManualBox').style.display = '';
                return;
            }
            try {
                scannerDetector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'] });
                scannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                const video = document.getElementById('scanVideo');
                video.srcObject = scannerStream;
                await video.play();
                statusEl.textContent = 'وجّه الكاميرا نحو الباركود...';
                scanLoop();
            } catch (e) {
                statusEl.textContent = '⚠️ تعذر فتح الكاميرا (' + e.message + ') — استخدم الإدخال اليدوي تحت';
                document.getElementById('scanManualBox').style.display = '';
            }
        }
        async function scanLoop() {
            const video = document.getElementById('scanVideo');
            try {
                const codes = await scannerDetector.detect(video);
                if (codes && codes.length) {
                    const code = codes[0].rawValue;
                    const now = Date.now();
                    if (code !== lastScannedCode || now - lastScanTime > 1500) {
                        lastScannedCode = code; lastScanTime = now;
                        handleScannedCode(code);
                    }
                }
            } catch (e) {}
            scannerLoopId = requestAnimationFrame(scanLoop);
        }
        function manualScanSubmit() {
            const el = document.getElementById('scanManualInput');
            const v = el.value.trim();
            if (!v) return;
            el.value = '';
            handleScannedCode(v);
        }
        function handleScannedCode(code) {
            const found = findByBarcode(code);
            if (!found) { showScanNoMatch(code); return; }
            if (scannerMode === 'add') doDirectAdd(found.index, found.type);
            else showScanMatch(found.index, found.type);
        }
        function showScanMatch(index, type) {
            const item = inventoryData[index];
            const panel = document.getElementById('scanMatchPanel');
            panel.style.display = '';
            document.getElementById('scanNoMatchPanel').style.display = 'none';
            document.getElementById('scanMatchName').textContent = item.name + ' (' + item.sku + ')';
            document.getElementById('scanMatchType').textContent = type === 'pkg' ? '📦 باركود الطرد' : '🔢 باركود الحبة';
            document.getElementById('scanCount').value = 1;
            panel.dataset.index = index;
            panel.dataset.type = type;
        }
        function groupFirstAvailable(index, type) {
            const ks = type === 'pkg' ? PKG_KS : UNIT_KS;
            let target = null;
            for (const k of ks) {
                const el = document.getElementById(`input${k}-${index}`);
                if (el && !el.readOnly && !cellHasValue(el)) { target = el; break; }
            }
            if (!target) {
                for (const k of ks) {
                    const el = document.getElementById(`input${k}-${index}`);
                    if (el && !el.readOnly) { target = el; break; }
                }
            }
            return target;
        }
        function scanJumpToItem() {
            const panel = document.getElementById('scanMatchPanel');
            const index = parseInt(panel.dataset.index), type = panel.dataset.type;
            const target = groupFirstAvailable(index, type);
            closeScanner();
            if (target) {
                try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
                setTimeout(() => openPadFor(target), 300);
            }
        }
        function scanAddCount() {
            const panel = document.getElementById('scanMatchPanel');
            const index = parseInt(panel.dataset.index), type = panel.dataset.type;
            const count = parseFloat(document.getElementById('scanCount').value) || 0;
            addToGroup(index, type, count);
            showToast('✅ أُضيف ' + count + ' لـ ' + inventoryData[index].name, 'success');
            resetScanPanels();
        }
        function doDirectAdd(index, type) {
            addToGroup(index, type, 1);
            showToast('✅ +1: ' + inventoryData[index].name, 'success');
            if (navigator.vibrate) navigator.vibrate([15, 40, 15]);
        }
        function addToGroup(index, type, amount) {
            const target = groupFirstAvailable(index, type);
            if (!target) return;
            const cur = target.value.trim();
            target.value = cur ? (cur + '+' + amount) : String(amount);
            onExprInput(target, index);
        }
        function showScanNoMatch(code) {
            document.getElementById('scanMatchPanel').style.display = 'none';
            const p = document.getElementById('scanNoMatchPanel');
            p.style.display = '';
            document.getElementById('scanNoMatchCode').textContent = code;
            document.getElementById('scanAssignResults').innerHTML = '';
            document.getElementById('scanAssignSearch').value = '';
            p.dataset.code = code;
        }
        function scanAssignSearchInput() {
            const q = normalizeSearch(document.getElementById('scanAssignSearch').value.trim());
            const results = document.getElementById('scanAssignResults');
            if (!q) { results.innerHTML = ''; return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                .slice(0, 6);
            results.innerHTML = matches.length
                ? matches.map(({ it, i }) => `<div class="scan-result-row"><span>${it.name} (${it.sku})</span><span class="scan-result-btns"><button onclick="confirmAssign(${i},'pkg')">📦 طرد</button><button onclick="confirmAssign(${i},'unit')">🔢 حبة</button></span></div>`).join('')
                : '<div class="scan-no-res">لا نتائج</div>';
        }
        function confirmAssign(index, type) {
            const code = document.getElementById('scanNoMatchPanel').dataset.code;
            assignBarcode(code, index, type);
            showToast('🔗 تم ربط الباركود بـ ' + inventoryData[index].name + ' (' + (type === 'pkg' ? 'طرد' : 'حبة') + ')', 'success');
            resetScanPanels();
        }
        function resetScanPanels() {
            document.getElementById('scanMatchPanel').style.display = 'none';
            document.getElementById('scanNoMatchPanel').style.display = 'none';
            document.getElementById('scanStatus').textContent = 'جاري تشغيل الكاميرا...';
        }


        // ═══════════ إدارة الباركودات يدوياً — تخزين مستقل + بحث مفلتر + تصدير/استيراد خاص ═══════════
        let bcSelectedIndex = null;
        function openBarcodeManager() {
            document.getElementById('bcModal').classList.add('show');
            bcClearSelection();
            renderBcList();
        }
        function closeBarcodeManager() { document.getElementById('bcModal').classList.remove('show'); }
        function bcSearchInput() {
            const q = normalizeSearch(document.getElementById('bcSearchInput').value.trim());
            const results = document.getElementById('bcSearchResults');
            if (!q) { results.innerHTML = ''; return; }
            const matches = inventoryData
                .map((it, i) => ({ it, i }))
                .filter(({ it }) => itemMatchesSearch(it, q))
                .slice(0, 8);
            results.innerHTML = matches.length
                ? matches.map(({ it, i }) => `<div class="bc-search-row" onclick="bcSelectItem(${i})"><span>${it.name}</span><span style="color:#90a4ae">${it.sku}</span></div>`).join('')
                : '<div class="bc-empty">لا نتائج</div>';
        }
        function bcSelectItem(index) {
            bcSelectedIndex = index;
            document.getElementById('bcAddSection').style.display = 'none';
            const sel = document.getElementById('bcSelected');
            sel.style.display = 'flex';
            document.getElementById('bcSelectedName').textContent = inventoryData[index].name + ' (' + inventoryData[index].sku + ')';
            document.getElementById('bcFormRow').style.display = 'flex';
            document.getElementById('bcCodeInput').value = '';
            document.getElementById('bcCodeInput').focus();
        }
        function bcClearSelection() {
            bcSelectedIndex = null;
            document.getElementById('bcAddSection').style.display = '';
            document.getElementById('bcSelected').style.display = 'none';
            document.getElementById('bcFormRow').style.display = 'none';
            document.getElementById('bcSearchInput').value = '';
            document.getElementById('bcSearchResults').innerHTML = '';
        }
        // يبحث عن كود محفوظ مسبقاً لنفس الصنف ونفس النوع (طرد/حبة)
        function findExistingCodeForItem(sku, type) {
            return Object.keys(barcodeMap).find(c => barcodeMap[c].sku === sku && barcodeMap[c].type === type) || null;
        }
        function bcSaveMapping() {
            if (bcSelectedIndex === null) { showToast('اختر الصنف أولاً', 'error'); return; }
            const code = document.getElementById('bcCodeInput').value.trim();
            if (!code) { showToast('اكتب الباركود أولاً', 'error'); return; }
            const type = document.getElementById('bcTypeSelect').value;
            const item = inventoryData[bcSelectedIndex];
            const typeLabel = type === 'pkg' ? 'طرد' : 'حبة';

            const existingCode = findExistingCodeForItem(item.sku, type);
            if (existingCode && existingCode !== code) {
                if (!confirm('الصنف "' + item.name + '" له باركود ' + typeLabel + ' محفوظ مسبقاً: ' + existingCode + '\n\nهل تريد استبداله بالكود الجديد ' + code + '؟')) return;
                delete barcodeMap[existingCode];
            }
            const collision = barcodeMap[code];
            if (collision && collision.sku !== item.sku) {
                const otherIdx = inventoryData.findIndex(x => x.sku === collision.sku);
                const otherName = otherIdx >= 0 ? inventoryData[otherIdx].name : collision.sku;
                if (!confirm('هذا الباركود (' + code + ') مستخدم حالياً لصنف آخر: "' + otherName + '"\n\nهل تريد نقله ليصير خاصاً بـ "' + item.name + '"؟')) return;
            }
            assignBarcode(code, bcSelectedIndex, type);
            showToast('✅ حُفظ: ' + item.name + ' (' + typeLabel + ')', 'success');
            document.getElementById('bcCodeInput').value = '';
            document.getElementById('bcCodeInput').focus();
            renderBcList();
        }
        function renderBcList() {
            const list = document.getElementById('bcList');
            const codes = Object.keys(barcodeMap);
            document.getElementById('bcCount').textContent = codes.length;
            if (!codes.length) { list.innerHTML = '<div class="bc-empty">لا توجد باركودات محفوظة بعد</div>'; return; }
            list.innerHTML = codes.map(code => {
                const m = barcodeMap[code];
                const idx = inventoryData.findIndex(x => x.sku === m.sku);
                const name = idx >= 0 ? inventoryData[idx].name : '(صنف محذوف: ' + m.sku + ')';
                return `<div class="bc-row"><span class="bc-code">${code}</span><span class="bc-item"><span class="bc-type-badge ${m.type}">${m.type === 'pkg' ? '📦' : '🔢'}</span>${name}</span><button class="bc-del" onclick="bcDeleteMapping('${code}')">🗑</button></div>`;
            }).join('');
        }
        function bcDeleteMapping(code) {
            delete barcodeMap[code];
            saveBarcodeMap();
            renderBcList();
            showToast('تم حذف الباركود', 'success');
        }
        function bcExport() {
            const payload = { __app: 'barcode_backup', __branch: (window.BRANCH_ID || 'gardens'), __when: new Date().toISOString(), map: barcodeMap };
            const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
            const blob = new Blob(['\uFEFF' + JSON.stringify(payload, null, 2)], { type: 'text/plain;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'barcodes_' + (window.BRANCH_ID || 'gardens') + '_' + stamp + '.txt';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            showToast('تم تنزيل ملف الباركودات', 'success');
        }
        function bcImportFile(inputEl) {
            const file = inputEl.files[0];
            inputEl.value = '';
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    const txt = decodeSysBuffer(e.target.result);
                    if (txt === '__XLSX__') throw new Error('هذا ليس ملف باركودات صالحاً');
                    const parsed = JSON.parse(String(txt).replace(/^\uFEFF/, ''));
                    // يقبل ملف تصدير الباركود المخصص، أو ملف النسخة الاحتياطية الكامل (يستخرج منه فقط مفتاح الباركود)
                    let incoming = null;
                    if (parsed && parsed.map && typeof parsed.map === 'object') incoming = parsed.map;
                    else if (parsed && parsed.keys && parsed.keys[BARCODE_LS_KEY]) incoming = JSON.parse(parsed.keys[BARCODE_LS_KEY]);
                    else if (parsed && typeof parsed === 'object') incoming = parsed;
                    if (!incoming || !Object.keys(incoming).length) throw new Error('لا توجد باركودات صالحة بالملف');
                    const n = Object.keys(incoming).length;
                    if (!confirm('سيُضاف/يُحدَّث ' + n + ' باركود لقائمتك الحالية. متابعة؟')) return;
                    Object.assign(barcodeMap, incoming);
                    saveBarcodeMap();
                    renderBcList();
                    showToast('تم استيراد ' + n + ' باركود', 'success');
                } catch (err) { showToast('فشل الاستيراد: ' + err.message, 'error'); }
            };
            reader.onerror = () => showToast('تعذر قراءة الملف', 'error');
            reader.readAsArrayBuffer(file);
        }


        // ═══════════ 🎤 البحث الصوتي (Web Speech API — كروم) ═══════════
        let recActive = null;
        const VOICE_LANGS = ['ar-JO', 'ar-SA', 'ar'];
        // لما المتصفح نفسه ما بيقدر يسمع: مايك الكيبورد بيشتغل بكل التلفونات، فمنجهّز الخانة إله
        function voiceFallback(target, why) {
            showToast(why + ' — اكبس مايك الكيبورد 🎤 واحكي', 'warning');
            target.focus();
        }
        function startVoiceSearch(langIdx = 0) {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            const btns = document.querySelectorAll('.mic-btn');
            const cardsVisible = document.getElementById('cardsTab').style.display !== 'none';
            const target = document.getElementById(cardsVisible ? 'cardSearchInput' : 'searchInput');
            if (recActive) { try { recActive.stop(); } catch (e) {} return; }
            if (!SR || !window.isSecureContext) { voiceFallback(target, 'هالمتصفح ما بيدعم البحث الصوتي'); return; }
            const rec = new SR();
            rec.lang = VOICE_LANGS[langIdx];
            // النتائج المؤقتة ضرورية على الموبايل: في أجهزة بتسكّر التسجيل بدون ما تبعت نتيجة "نهائية"
            rec.interimResults = true;
            rec.continuous = false;
            rec.maxAlternatives = 1;
            let heard = '', failed = false;
            const finish = () => {
                if (recActive !== rec) return;
                recActive = null;
                clearTimeout(idle);
                btns.forEach(b => b.classList.remove('listening'));
                if (!heard && !failed) showToast('ما سمعت شي — قرّب التلفون وجرّب مرة ثانية', 'warning');
            };
            const idle = setTimeout(() => { if (!heard && recActive === rec) { try { rec.abort(); } catch (e) {} finish(); } }, 12000);
            rec.onresult = ev => {
                // بدون علامات ترقيم: بعض الأجهزة بتضيف نقطة بالآخر فما بيطلع ولا صنف
                const text = ev.results[ev.results.length - 1][0].transcript.replace(/[.,،؛؟?!]/g, ' ').replace(/\s+/g, ' ').trim();
                if (!text) return;
                heard = text;
                target.value = text;
                target.dispatchEvent(new Event('input'));
            };
            rec.onend = finish;
            rec.onerror = ev => {
                if (ev.error === 'no-speech' || ev.error === 'aborted') return; // onend بيكمّل
                failed = true;
                finish();
                if (ev.error === 'language-not-supported' && VOICE_LANGS[langIdx + 1]) startVoiceSearch(langIdx + 1);
                else if (ev.error === 'not-allowed') voiceFallback(target, 'المايك محجوب — اسمح به من القفل جنب العنوان');
                else if (ev.error === 'audio-capture') voiceFallback(target, 'المايك مشغول أو مش موجود');
                else if (ev.error === 'network') voiceFallback(target, 'خدمة الصوت مش واصلة');
                else voiceFallback(target, 'البحث الصوتي مش شغّال بهالمتصفح');
            };
            recActive = rec;
            btns.forEach(b => b.classList.add('listening'));
            try { rec.start(); showToast('🎤 تكلم الآن...', 'success'); }
            catch (e) { failed = true; finish(); voiceFallback(target, 'البحث الصوتي ما اشتغل'); }
        }
        // منع قائمة الضغط الطويل (تحميل الصفحة/تحديد) على أزرار المايك
        document.addEventListener('contextmenu', e => {
            if (e.target.closest && e.target.closest('.mic-btn')) e.preventDefault();
        });

