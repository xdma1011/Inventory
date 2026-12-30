// خانات الإدخال والباتش وتصدير CSV و Excel — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
        // ═══════════ إدخال رقمي فقط (أرقام + رموز حسابية) ═══════════
        const AR_DIGITS = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','٫':'.','×':'*','÷':'/','−':'-' };
        function sanitizeExprValue(v) {
            v = v.replace(/[٠-٩٫×÷−]/g, ch => AR_DIGITS[ch] || ch);
            return v.replace(/[^0-9+\-*/().\s]/g, '');
        }
        function onExprInput(el, index) {
            const clean = sanitizeExprValue(el.value);
            if (clean !== el.value) {
                const pos = el.selectionStart - (el.value.length - clean.length);
                el.value = clean;
                try { el.setSelectionRange(Math.max(0, pos), Math.max(0, pos)); } catch (e) {}
            }
            el.title = el.value; // tooltip للمدخلات الطويلة
            calculateRow(index);
            if (document.activeElement === el || opBarTarget === el) renderLive(index, el);
        }

        // ═══════════ كل رقم لازم يبين كامل بخانته ═══════════
        // الخانات ضيقة (3 أرقام وبس)، فكان 161 يبين 16 والحساب صح. الخانة هلق بتوسع على قد اللي مكتوب فيها
        let fitCtx = null;
        function textWidthIn(el, cs) {
            if (!fitCtx) fitCtx = document.createElement('canvas').getContext('2d');
            fitCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            return fitCtx.measureText(el.value).width;
        }
        function showCellEnd(el) {
            // أطول من أكبر عرض مسموح: بنضل شايفين آخر شي انكتب
            if (document.activeElement === el && el.selectionStart === el.value.length) el.scrollLeft = el.scrollWidth;
        }
        function fitTableInput(el) {
            if (!el) return;
            if (el.value.length < 3) { if (el.style.minWidth) el.style.minWidth = ''; return; }
            const cs = getComputedStyle(el);
            const extra = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
            // خانات type=number فيها أسهم على الكمبيوتر، فبدها مساحة زيادة
            const w = Math.ceil(textWidthIn(el, cs) * 1.08 + extra + (el.type === 'number' ? 18 : 4));
            el.style.minWidth = Math.min(w, 170) + 'px';
            showCellEnd(el);
        }
        function fitTableRow(index) {
            INPUT_NAMES.concat('min', 'batchf', 'cartonsize').forEach(n => fitTableInput(document.getElementById(`${n}-${index}`)));
        }
        // البطاقات: الخانة بتاخد مكان خانتين أو أكثر لما الرقم يطول
        function fitMirror(mi) {
            const row = mi.parentElement;
            if (!row || !row.clientWidth) return; // مش ظاهرة هلق — المراقب بيرجعلها لما تظهر
            const single = row.children.length === 1;
            const cs = getComputedStyle(mi), gap = parseFloat(getComputedStyle(row).columnGap) || 0;
            const colW = (row.clientWidth - gap * 4) / 5;
            const extra = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
            const need = mi.value ? textWidthIn(mi, cs) * 1.08 + extra + 2 : 0;
            let span = 1;
            while (span < 5 && span * colW + (span - 1) * gap < need) span++;
            const want = single || span === 1 ? '' : 'span ' + span;
            if (mi.style.gridColumn !== want) mi.style.gridColumn = want;
            showCellEnd(mi);
        }
        const fitRowObserver = typeof ResizeObserver === 'undefined' ? null
            : new ResizeObserver(list => list.forEach(x => [...x.target.children].forEach(fitMirror)));
        function fitAllCells() {
            inventoryData.forEach((_, i) => fitTableRow(i));
            document.querySelectorAll('input[id^="cinput"]').forEach(fitMirror);
        }
        // الخط الحقيقي بينزل بعد الصفحة وعرضه غير، والخط بيكبر عالشاشة الصغيرة
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (document.getElementById('input1-0')) fitAllCells(); });
        let fitTimer = null, fitWidth = window.innerWidth;
        window.addEventListener('resize', () => {
            if (window.innerWidth === fitWidth) return;
            fitWidth = window.innerWidth;
            clearTimeout(fitTimer); fitTimer = setTimeout(fitAllCells, 150);
        });
        // خانة فاضية أو صفر ما بتنقفل أبداً
        function unlockEmptyCells(index) {
            if (VIEW_ONLY) return;
            INPUT_NAMES.forEach(n => ['', 'c'].forEach(pre => {
                const el = document.getElementById(`${pre}${n}-${index}`);
                if (el && el.readOnly && !cellHasValue(el)) { el.readOnly = false; el.classList.remove('cell-locked'); }
            }));
            const bf = document.getElementById(`batchf-${index}`);
            if (bf && document.activeElement !== bf) bf.readOnly = cellHasValue(bf);
        }

        // ═══════════ معامل التحويل إلى باتش ═══════════
        function factorKey(index) { const it = inventoryData[index]; return it.sku + '||' + it.name; }
        function getBatchFactor(index) {
            const v = parseFloat(lookupByItem(batchFactors, inventoryData[index]));
            return (isFinite(v) && v > 0) ? v : 0;
        }
        function getRawResult(index) {
            const el = document.getElementById(`result-${index}`);
            return el ? (parseFloat(el.textContent.replace(/,/g, '')) || 0) : 0;
        }
        function onFactorInput(el, index) {
            let clean = el.value.replace(/[٠-٩٫]/g, ch => AR_DIGITS[ch] || ch).replace(/[^0-9.]/g, '');
            if (clean !== el.value) el.value = clean;
            el.title = el.value ? `كل 1000 ${inventoryData[index].unit} = ${el.value} باتش` : 'كم باتش يساوي 1000 من الوحدة';
            const v = parseFloat(clean);
            if (isFinite(v) && v > 0) batchFactors[factorKey(index)] = v;
            else delete batchFactors[factorKey(index)];
            saveBatchFactors();
            calculateRow(index);
            if (document.activeElement === el || opBarTarget === el) renderLive(index, el);
        }
        function saveBatchFactors() {
            try { localStorage.setItem(BATCH_LS_KEY, JSON.stringify(batchFactors)); } catch (e) { console.error(e); }
        }
        function updateBatchDisplay(index) {
            const el = document.getElementById(`batchres-${index}`);
            const tag = document.getElementById(`btag-${index}`);
            if (!el) return;
            const f = getBatchFactor(index);
            if (!f) {
                el.textContent = '—'; el.classList.remove('active');
                if (tag) tag.style.display = 'none';
                return;
            }
            const rawUnits = getRawResult(index) / f * 1000; // عكس التحويل لعرض الكمية الخام
            el.textContent = '= ' + rawUnits.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + inventoryData[index].unit;
            el.classList.add('active');
            if (tag) tag.style.display = 'inline-block';
        }
        function syncCoeffState(index) {
            const bf = getBatchFactor(index);
            const item = inventoryData[index];
            ['secondOp', 'secondVal'].forEach(idp => {
                const el = document.getElementById(`${idp}-${index}`);
                if (!el) return;
                if (item.isFixed) { el.disabled = true; return; }
                el.disabled = VIEW_ONLY || !!bf;
                el.title = bf ? 'معطَّل — معامل الباتش هو المعتمد لهذا الصنف' : '';
            });
        }
        function unlockFactor(el) { el.readOnly = false; el.classList.add('unlocked'); el.focus(); try { el.select(); } catch (e) {} if (typeof maybeOpenPadAfterUnlock === 'function') maybeOpenPadAfterUnlock(el); }
        function lockFactor(el) { el.readOnly = VIEW_ONLY || cellHasValue(el); el.classList.remove('unlocked'); }

        // ═══════════ تصدير CSV لكل شيت جرد (جاهز لاستيراد Foodics) ═══════════
        function findPageIndex(entry) {
            if (entry.page === null) return -1; // عنصر غير موجود بالصفحة
            const sku = (entry.page ? entry.page[0] : entry.s).toLowerCase();
            const name = entry.page ? entry.page[1] : null;
            const matches = [];
            inventoryData.forEach((it, i) => { if (it.sku.toLowerCase() === sku) matches.push(i); });
            if (!matches.length) return -1;
            if (name) { const m = matches.find(i => inventoryData[i].name === name); if (m !== undefined) return m; }
            return matches[0];
        }
        function csvEscape(v) {
            v = String(v == null ? '' : v);
            return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        }

        // ═══════════ توليد ملف Excel (xlsx) حقيقي بدون مكتبات — ZIP مخزّن + XML ═══════════
        function crc32Bytes(u8) {
            if (!crc32Bytes.t) {
                const t = [];
                for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
                crc32Bytes.t = t;
            }
            let crc = 0 ^ (-1);
            for (let i = 0; i < u8.length; i++) crc = (crc >>> 8) ^ crc32Bytes.t[(crc ^ u8[i]) & 0xFF];
            return (crc ^ (-1)) >>> 0;
        }
        function makeZip(entries) { // entries: [[name, textContent], ...] — تخزين بلا ضغط (يقبله كل قارئ xlsx)
            const enc = new TextEncoder();
            const d = new Date();
            const zTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
            const zDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
            const parts = [], central = [];
            let offset = 0;
            entries.forEach(([name, content]) => {
                const nameB = enc.encode(name), data = enc.encode(content), crc = crc32Bytes(data);
                const lh = new DataView(new ArrayBuffer(30));
                lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
                lh.setUint16(10, zTime, true); lh.setUint16(12, zDate, true);
                lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
                lh.setUint16(26, nameB.length, true);
                parts.push(new Uint8Array(lh.buffer), nameB, data);
                const ch = new DataView(new ArrayBuffer(46));
                ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
                ch.setUint16(12, zTime, true); ch.setUint16(14, zDate, true);
                ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
                ch.setUint16(28, nameB.length, true);
                ch.setUint32(42, offset, true);
                central.push(new Uint8Array(ch.buffer), nameB);
                offset += 30 + nameB.length + data.length;
            });
            const centralSize = central.reduce((a, p) => a + p.length, 0);
            const eocd = new DataView(new ArrayBuffer(22));
            eocd.setUint32(0, 0x06054b50, true); eocd.setUint16(8, entries.length, true); eocd.setUint16(10, entries.length, true);
            eocd.setUint32(12, centralSize, true); eocd.setUint32(16, offset, true);
            const all = [...parts, ...central, new Uint8Array(eocd.buffer)];
            const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
            let pos = 0; all.forEach(p => { out.set(p, pos); pos += p.length; });
            return out;
        }
        function xlsxFromRows(rows, sheetName) {
            const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - 1 - m) / 26; } return s; };
            let body = '';
            rows.forEach((r, ri) => {
                body += '<row r="' + (ri + 1) + '">';
                r.forEach((c, ci) => {
                    if (c === '' || c === null || c === undefined) return;
                    const ref = colL(ci) + (ri + 1);
                    if (typeof c === 'number' && isFinite(c)) body += '<c r="' + ref + '"><v>' + c + '</v></c>';
                    else body += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(c) + '</t></is></c>';
                });
                body += '</row>';
            });
            const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + body + '</sheetData></worksheet>';
            return makeZip([
                ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
                ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
                ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + esc(sheetName).slice(0, 60) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
                ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
                ['xl/worksheets/sheet1.xml', sheetXml]
            ]);
        }
        // صفوف شيت الجرد (مشتركة بين CSV وExcel) — بقالب Foodics حرفياً
        // ═══════════ عمود Ingredients quantity لأصناف الباتش ═══════════
        const ING_LS_KEY = 'exportIngredients_v1';
        let exportIngredients = localStorage.getItem(ING_LS_KEY) === '1';
        function toggleExportIngredients() {
            exportIngredients = !exportIngredients;
            try { localStorage.setItem(ING_LS_KEY, exportIngredients ? '1' : '0'); } catch (e) {}
            applyIngredientsBtn();
            showToast(exportIngredients
                ? '\u2705 أصناف الباتش سيُملأ لها عمود Ingredients quantity'
                : 'عمود Ingredients quantity سيبقى فارغاً (الوضع الأصلي)', 'success');
        }
        function applyIngredientsBtn() {
            const b = document.getElementById('ingToggleBtn');
            if (b) {
                b.textContent = exportIngredients ? '\uD83E\uDDEA Ingredients: نعم' : '\uD83E\uDDEA Ingredients: لا';
                b.classList.toggle('ing-on', exportIngredients);
            }
        }
        // القيمة الخام قبل تحويل الباتش (بوحدة الصنف الأصلية) — تُكتب بعمود Ingredients
        function ingredientsValueFor(idx) {
            if (!exportIngredients || idx < 0) return '';
            const bf = getBatchFactor(idx);
            if (!bf) return ''; // ليس صنف باتش — يبقى فارغاً كما هو
            const item = inventoryData[idx];
            const pkgEl = document.getElementById(`package-${idx}`);
            const packageSize = pkgEl ? (parseFloat(pkgEl.value) || 1) : (parseFloat(item.packageSize) || 1);
            let total = 0;
            for (const k of ROW_KS) {
                const el = document.getElementById(`input${k}-${idx}`);
                if (!el) continue;
                const v = evaluateExpression(el.value);
                if (!isFinite(v)) continue;
                total += PKG_KS.includes(k) ? v * packageSize : v;
            }
            total += evaluateExpression((document.getElementById(`input${CARTON_K}-${idx}`) || {}).value) * cartonSizeOf(idx);
            // نفس قاعدة المحرك: الإدخال بالكيلو/اللتر لهذه الوحدات
            if (item.unit === 'G' || item.unit === 'ML') total = total * 1000;
            total = applyTare(item, tareUse[idx], total, 1).net; // صافي، بدون وزن العلبة
            return total ? parseFloat(total.toFixed(5)) : '';
        }
        function buildSheetRows(sheet) {
            const rows = [['Inventory Item Name', 'Inventory Item SKU', 'Storage quantity', 'Ingredients quantity', 'Inventory Count ID']];
            const missing = [];
            let out = 0;
            sheet.items.forEach(entry => {
                const idx = findPageIndex(entry);
                if (removed[idx]) { out++; return; } // مشيولة من هالجرد: ما بتنزل بالملف أبداً
                let qty = '';
                let ing = '';
                if (idx >= 0) {
                    ing = ingredientsValueFor(idx);
                    // لو صنف باتش وفعّلنا عمود Ingredients: يكفي عمود واحد، لا داعي لتكرار نفس الكمية بوحدتين
                    qty = (exportIngredients && ing !== '') ? '' : parseFloat(getRawResult(idx).toFixed(5));
                } else { missing.push(entry.n); }
                rows.push([entry.n, entry.s, qty, ing, '']);
            });
            return { rows, missing, out };
        }
        // اسم ملف الجرد: واضح إنه هو اللي بنرفعه على فوديكس (مش تقرير مستويات المخزون)
        function countFileName(sheet, ext) {
            const branch = window.BRANCH_ID || 'branch';
            const id = String(sheet.id).replace(/^_+/, '');
            const d = new Date().toISOString().slice(0, 10);
            return ['count', branch, id === branch ? '' : id, d].filter(Boolean).join('_') + '.' + ext;
        }
        function exportSheetXLSX(sheetId) {
            const sheet = countSheets.find(s => s.id === sheetId);
            if (!sheet) return;
            exportSheetObjXLSX(sheet);
        }
        function exportSheetObjXLSX(sheet) {
            if (!sheet) return;
            const { rows, missing, out } = buildSheetRows(sheet);
            const bytes = xlsxFromRows(rows, sheet.title);
            downloadFile(bytes, countFileName(sheet, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            if (missing.length) showToast(`⚠️ ${sheet.title}: بدون كمية (${missing.join('، ')})`, 'warning');
            else showToast(`✅ Excel ${sheet.title} جاهز للاستيراد في Foodics${removedNote(out)}`, 'success');
        }
        // ربط عنوان القسم بالجدول بشيت الجرد الموافق له
        // يبني كائن شيت مؤقت من نطاق أصناف بالجدول (للأقسام البصرية التي ليست شيت فوديكس واحد مباشر)
        function rangeSheet(id, title, startIdx, endIdx) {
            const items = [];
            for (let i = startIdx; i < endIdx; i++) {
                if (inventoryData[i]) items.push({ n: inventoryData[i].name, s: inventoryData[i].sku });
            }
            return { id, title, items };
        }
        function exportRangeCSV(id, title, startIdx, endIdx) { exportSheetObjCSV(rangeSheet(id, title, startIdx, endIdx)); }
        function exportRangeXLSX(id, title, startIdx, endIdx) { exportSheetObjXLSX(rangeSheet(id, title, startIdx, endIdx)); }
        function sheetIdForSectionLabel(label) {
            // شيتات مرج الحمام المرقمة أولاً (عناوينها تحوي كلمات تتقاطع مع شيتات الجاردنز)
            if (label.includes('شيت الجرد 1') || label.includes('شيت الجرد ١')) return 'sheet1';
            if (label.includes('شيت الجرد 2') || label.includes('شيت الجرد ٢')) return 'sheet2';
            // ملاحظة: "main" (الشيت الموحد القديم) لم يعد موجوداً — قسم "الترتيب الرسمي" الآن يُصدَّر بالفهرس مباشرة (rangeSheet)
            if (label.includes('خارج الشيت')) return null;
            if (label.includes('مشروبات')) return 'drinks';
            if (label.includes('الجرد العام')) return 'general';
            if (label.includes('معكرونة')) return 'pasta';
            if (label.includes('كشري')) return 'koshari';
            if (label.includes('حلويات')) return 'desserts';
            if (label.includes('إنتاج') || label.includes('الانتاج')) return 'production';
            return null;
        }


