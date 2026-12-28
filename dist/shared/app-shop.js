// تبويب المشتريات — جزء من منطق الجرد، وبيتحمّل بعد app.js بالترتيب المكتوب بـ template.html
// ═══ تبويب المشتريات ═══

    /* ═══════════ تبويب المشتريات — معزول بالكامل عن صفحة الجرد ═══════════ */
    function switchMainTab(which) {
        if (FORCE_VIEW_PARAM) which = 'inv'; // رابط المراجعة: الفروقات بس
        const inv = document.querySelector('.container');
        const shop = document.getElementById('shopTab');
        const cards = document.getElementById('cardsTab');
        const history = document.getElementById('historyTab');
        const transfer = document.getElementById('transferTab');
        if (transfer) transfer.style.display = which === 'transfer' ? '' : 'none';
        if (inv) inv.style.display = which === 'inv' ? '' : 'none';
        if (shop) shop.style.display = which === 'shop' ? '' : 'none';
        if (cards) cards.style.display = which === 'cards' ? '' : 'none';
        if (history) history.style.display = which === 'history' ? '' : 'none';
        const mi = document.getElementById('mtab-inv'), ms = document.getElementById('mtab-shop');
        if (mi) mi.classList.toggle('active', which === 'inv');
        if (ms) ms.classList.toggle('active', which === 'shop');
        ['bn-cards', 'bn-inv', 'bn-shop', 'bn-history', 'bn-transfer'].forEach(id => {
            const b = document.getElementById(id);
            if (b) b.classList.toggle('active', id === 'bn-' + which);
        });
        if (!FORCE_VIEW_PARAM) try { localStorage.setItem((window.BRANCH_ID==='marj'?'activeTab_marj_v1':'activeTab_v1'), which); } catch (e) {}
        if (which === 'shop' && window.refreshShopTab) window.refreshShopTab();
        if (which === 'cards') refreshOpenCard(); // ممكن الصنف تعدّل من الجدول
        if (which === 'inv') applyInvView();
        if (which === 'cards' && isDesktopPointer()) { const ci = document.getElementById('cardSearchInput'); if (ci) setTimeout(() => { if (document.getElementById('itemCard').style.display === 'none') ci.focus(); }, 60); }
        if (which === 'history') renderHistoryTab();
        if (which === 'transfer' && window.renderTransferTab) window.renderTransferTab(true);
    }
    // بحث الشريط السفلي: دايماً على البطاقات، والمؤشر بخانة البحث والنص مظلل كله
    function navSearch() {
        const bar = document.getElementById('opBar');
        if (bar) bar.classList.remove('show');
        opBarTarget = null;
        restoreTempInputModes();
        switchMainTab('cards');
        window.scrollTo(0, 0);
        const ci = document.getElementById('cardSearchInput');
        ci.readOnly = false;
        ci.focus(); // مباشرة جوا الكبسة — وإلا الآيفون ما بيفتح الكيبورد
        ci.select();
    }
    function toggleMoreMenu() {
        const m = document.getElementById('moreMenu');
        if (m) m.classList.toggle('show');
        const bm = document.getElementById('bn-more');
        if (bm && m) bm.classList.toggle('open', m.classList.contains('show'));
    }
    document.addEventListener('click', e => {
        const m = document.getElementById('moreMenu');
        if (m && m.classList.contains('show') && !m.contains(e.target) && !(e.target.closest && e.target.closest('#bn-more'))) { m.classList.remove('show'); const bm = document.getElementById('bn-more'); if (bm) bm.classList.remove('open'); }
    });

    (function () {
        // فرع إله قائمة مشتريات خاصة (shopCatalog بملف data.js، زي المركزي): أصنافه وحدوده لحاله، وإعداداته محفوظة لحالها
        const OWN = typeof shopCatalog !== "undefined" ? shopCatalog : null;
        const LS_KEY = "kitchen_inv_v3" + (OWN ? "_" + window.BRANCH_ID : "");
        function loadPrefs() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; } }
        function savePrefs() {
            try { localStorage.setItem(LS_KEY, JSON.stringify({ target: TARGET, perBatch, minLevels, platesPerDay: PLATES, perPlate, trackCentral, burjMins: 1, nutMins: 1 })); } catch (e) {}
        }

        /* أصنافي فقط: sku، الاسم، وحدة فوديكس — الكميات من ملف فوديكس المرفوع بس */
        const CATALOG = OWN ? OWN.map(x => [x.sku, x.name, x.unit]) : [
            ["sk-0037", "جزر", "G"], ["sk-0040", "معالق", "PC"], ["sk-0041", "شوك", "PC"],
            ["sk-0042", "طبق كشري", "PC"], ["sk-0062", "بندق", "G"], ["sk-0063", "جوز هند", "G"],
            ["sk-0064", "لوز", "G"], ["sk-0065", "كاجو", "G"], ["sk-0066", "فستق حلبي", "G"],
            ["sk-0067", "صنوبر", "G"], ["sk-0071", "لحمة مفرومة", "G"], ["sk-0073", "بصل خام", "G"],
            ["sk-0075", "كرفس", "G"], ["sk-0091", "صحن ام علي", "PC"], ["sk-0092", "صحن باشميل", "PC"],
            ["sk-0097", "علبة الشطة والدقة", "PC"], ["sk-0099", "علبة صوص الكشري كمالة", "PC"],
            ["sk-0128", "علبة شوربة", "PC"], ["sk-0177", "علبة مهلبية", "PC"]
        ];

        const OM_ALI_DEFAULTS = { "بندق": 270, "جوز هند": 225, "لوز": 160, "كاجو": 160 };
        /* أم علي بالصحون: غرامات كل صحن (حسب مدير المطعم) × صحون اليوم × 30 يوم = استهلاك الشهر */
        const OM_ALI_PER_PLATE = { "بندق": 5, "جوز هند": 10, "لوز": 8, "كاجو": 7 };
        const MONTH_DAYS = 30;
        const OM_ALI_SKUS = { "sk-0062": "بندق", "sk-0063": "جوز هند", "sk-0064": "لوز", "sk-0065": "كاجو" };

        const DEFAULT_MINS = OWN ? Object.fromEntries(OWN.map(x => [x.sku, x.min])) : {
            "sk-0037": 7000, "sk-0040": 5000, "sk-0041": 500, "sk-0042": 7500, "sk-0066": 500,
            "sk-0067": 1000, "sk-0071": 20000, "sk-0073": 10000, "sk-0075": 7000, "sk-0091": 1000,
            "sk-0092": 1000, "sk-0097": 6000, "sk-0099": 1500, "sk-0128": 250, "sk-0177": 150
        };
        const RESTOCK = OWN ? Object.fromEntries(OWN.map(x => [x.sku, { type: "cartons", pack: x.pack }])) : {
            "sk-0066": { type: "fixed", amount: 500, label: "جم" },
            "sk-0067": { type: "fixed", amount: 1000, label: "جم" },
            "sk-0073": { type: "topup", target: 20000 },
            "sk-0075": { type: "topup", target: 10000 },
            "sk-0071": { type: "topup", target: 52000, pack: 800, packLabel: "كيس" },
            "sk-0092": { type: "topup", target: 2500 },
            "sk-0091": { type: "topup", target: 3000 },
            "sk-0099": { type: "fixed", amount: 5, label: "كراتين" },
            "sk-0040": { type: "fixed", amount: 1, label: "كرتونة" },
            "sk-0097": { type: "fixed", amount: 6, label: "كراتين" },
            "sk-0128": { type: "fixed", amount: 1, label: "كرتونة" },
            "sk-0177": { type: "fixed", amount: 1, label: "كرتونة" },
            "sk-0041": { type: "fixed", amount: 2, label: "كرتونة" }
        };

        const prefs = loadPrefs();
        let TARGET = prefs.target || 30;
        const perBatch = Object.assign({}, OM_ALI_DEFAULTS, prefs.perBatch || {});
        let PLATES = prefs.platesPerDay || 12;
        const perPlate = Object.assign({}, OM_ALI_PER_PLATE, prefs.perPlate || {});
        const monthNeed = key => PLATES * MONTH_DAYS * (perPlate[key] ?? 0);
        const minLevels = Object.assign({}, DEFAULT_MINS, prefs.minLevels || {});
        // حدود البرج والفستق والصنوبر الجديدة: مرة وحدة فوق المحفوظ القديم على الجهاز، وبعدها أي تعديل منك بيضل
        if (!OWN && !prefs.burjMins) ["sk-0041", "sk-0128", "sk-0177"].forEach(k => { minLevels[k] = DEFAULT_MINS[k]; });
        if (!OWN && !prefs.nutMins) ["sk-0066", "sk-0067"].forEach(k => { minLevels[k] = DEFAULT_MINS[k]; });

        // صحون المركزي (centralStockItems بملف data.js): قسم لحاله آخر الصفحة، وبرّا القائمة لحد ما تتشغّل.
        // حدودها بمفتاح خاص، عشان ما تختلط مع حدود نفس الصنف بفرع ثاني على نفس الجهاز
        const CENTRAL = typeof centralStockItems !== "undefined" ? centralStockItems : [];
        const CENTRAL_SKUS = CENTRAL.map(x => x.sku.toLowerCase());
        CENTRAL.forEach(x => {
            RESTOCK[x.sku] = { type: "cartons", pack: x.pack };
            if (minLevels["central:" + x.sku] === undefined) minLevels["central:" + x.sku] = x.min;
        });
        let trackCentral = !!prefs.trackCentral;
        const isPaused = sku => !trackCentral && CENTRAL_SKUS.includes(sku.toLowerCase());

        const CATS = [
            { id: "nuts", kw: ["بندق", "جوز هند", "لوز", "كاجو", "فستق", "صنوبر", "مكسرات", "زبيب", "عين جمل"] },
            { id: "meat", kw: ["لحم", "لحمة", "فراخ", "دجاج", "كبدة", "سجق", "مفروم"] },
            { id: "dish", kw: ["طبق", "صحن", "اطباق", "أطباق"] },
            { id: "pack", kw: ["علبة", "علب", "معالق", "معلقة", "ملعقة", "شوك", "شوكة", "سكاكين", "كيس", "اكياس", "أكياس", "بلاستيك", "كوب", "اكواب", "أكواب", "غطاء", "اغطية", "أغطية", "شنطة"] },
            { id: "veg", kw: ["جزر", "بصل", "كرفس", "طماطم", "بندورة", "خيار", "بطاطس", "بطاطا", "ثوم", "فلفل", "كزبرة", "بقدونس", "نعناع", "ليمون", "خس", "كرنب", "ملفوف", "باذنجان", "كوسا"] }
        ];
        function categorize(name) { for (const c of CATS) { if (c.kw.some(k => name.includes(k))) return c.id; } return "other"; }

        function normalizeQty(qty, rawUnit) {
            const u = (rawUnit || "").trim().toUpperCase();
            if (u === "KG") return { qty: qty * 1000, unit: "جم" };
            if (u === "G") return { qty, unit: "جم" };
            if (u === "L") return { qty: qty * 1000, unit: "مل" };
            if (u === "ML") return { qty, unit: "مل" };
            if (u === "PC" || u === "PCS") return { qty, unit: "قطعة" };
            return { qty, unit: rawUnit || "وحدة" };
        }

        const fmt = n => Math.round(n).toLocaleString("en-US");
        const kgTxt = q => q >= 1000 ? ` (${(q / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} كجم)` : "";
        let ITEMS = [];
        let hasLive = false;
        let noStock = [];
        let shopListText = "";

        /* ═══ مصدر البيانات: systemData من تبويب الجرد ═══ */
        function buildItems() {
            const sys = (typeof systemData !== "undefined" && systemData) ? systemData : {};
            let fromSys = 0;
            ITEMS = CATALOG.map(([sku, name, unit]) => {
                if (sys[sku] === undefined) return { name, sku, qty: null };
                fromSys++;
                const norm = normalizeQty(sys[sku], unit);
                return { name, sku, unit: norm.unit, qty: norm.qty };
            });
            hasLive = fromSys > 0;
            // مش بالملف: ما منخمّن كمية
            noStock = ITEMS.filter(it => it.qty === null).map(it => it.name);
            ITEMS = ITEMS.filter(it => it.qty !== null);
            const note = document.getElementById("shopFileNote");
            const pill = document.getElementById("shopSrcPill");
            if (fromSys > 0) {
                note.textContent = "✓ الكميات مقروءة من ملف النظام المرفوع في تبويب الجرد (" + fromSys + " من " + CATALOG.length + " صنف)";
                note.className = "file-note ok";
                if (pill) pill.textContent = "📡 متصل · " + fromSys + " صنف";
            } else {
                note.textContent = "لم يُرفع ملف نظام بعد — ارفعه من تبويب «📋 الجرد» (📤 ارفع ملف النظام)";
                note.className = "file-note err";
                if (pill) pill.textContent = "⏳ بانتظار ملف";
            }
        }

        // باقي مواد الجدول: أي صنف إله «حد أدنى» بجدول الجرد ورصيده بالنظام نزل عنه
        function belowFromTable() {
            const known = new Set(CATALOG.map(c => c[0]));
            const out = [];
            inventoryData.forEach((item, i) => {
                const sku = item.sku.toLowerCase(), q = systemData[sku];
                if (known.has(sku) || isPaused(sku) || !(minValues[i] > 0) || q === undefined || q >= minValues[i]) return;
                const unit = resultUnitOf(i), n = normalizeQty(q, unit), min = normalizeQty(minValues[i], unit).qty;
                const it = { name: item.name, sku, unit: n.unit, qty: n.qty };
                out.push({ ...it, min, cat: categorize(item.name), urgency: min - n.qty, plan: buyPlan(it, min) });
            });
            return out;
        }
        function renderCentralNote() {
            document.getElementById("centralNote").innerHTML = `<span><b>${trackCentral ? "✅ شغّالين" : "⏸️ جاهزين، مش شغّالين"}</b><small>${trackCentral ? "اللي بينزل عن حده بيطلع بأول الصفحة" : "حدودهم جاهزة، بس ما بيطلعوا بقائمة «لازم تشتري»"}</small></span><button type="button" onclick="toggleCentralTracking()">${trackCentral ? "وقّفهم" : "شغّلهم"}</button>`;
        }
        window.toggleCentralTracking = function () { trackCentral = !trackCentral; savePrefs(); window.refreshShopTab(); };
        window.sendShopList = function () { if (shopListText) sendWhatsApp(shopListText, "", "قائمة المشتريات"); };
        window.copyShopList = function (btn) {
            if (!shopListText) return;
            const done = () => { btn.textContent = "✅ انسخت"; setTimeout(() => { btn.textContent = "📋 نسخ القائمة"; }, 1500); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shopListText).then(done).catch(() => { fallbackCopy(shopListText); done(); });
            else { fallbackCopy(shopListText); done(); }
        };

        const itemKey = it => (CENTRAL_SKUS.includes(it.sku) ? "central:" : "") + (it.sku || it.name);
        const omKey = it => OM_ALI_SKUS[(it.sku || "").toLowerCase()] || Object.keys(OM_ALI_DEFAULTS).find(k => it.name.includes(k));

        function buyPlan(it, min) {
            const q = Math.max(0, it.qty);
            const r = RESTOCK[it.sku];
            if (r && r.type === "cartons") {
                const n = Math.ceil((min - q) / r.pack);
                return { qtyTxt: `+ ${fmt(n)} كرتونة`, sub: `الكرتونة ${fmt(r.pack)} — بيصير المجموع ${fmt(q + n * r.pack)}` };
            }
            if (r && r.type === "fixed") return { qtyTxt: `+ ${fmt(r.amount)} ${r.label}`, sub: "كمية ثابتة بكل عملية شراء" };
            if (r && r.type === "topup") {
                if (r.pack) {
                    const totalPacks = Math.round(r.target / r.pack);
                    const buyPacks = Math.max(0, totalPacks - Math.floor(q / r.pack));
                    return { qtyTxt: `+ ${fmt(buyPacks)} ${r.packLabel}`, sub: `ليصل الإجمالي ${fmt(totalPacks)} ${r.packLabel} (${fmt(r.target / 1000)} كجم) — الكيس ${fmt(r.pack)} جم` };
                }
                const need = Math.max(0, r.target - q);
                return { qtyTxt: `+ ${fmt(need)} ${it.unit}`, sub: `ليصل المجموع إلى ${fmt(r.target)} ${it.unit}` };
            }
            return { qtyTxt: `+ ${fmt(Math.ceil(min - q))} ${it.unit}`, sub: `ليرجع فوق الحد (${fmt(min)})` };
        }

        // ─── مربعات الموردين (../shared/supplier-popup.js) — نفس حسبة «لازم تشتري» ───
        let belowNow = [];
        function supplierData(s) {
            const all = CATALOG.filter(c => s.skus.includes(c[0]));
            if (!all.length) return null;
            const buy = belowNow.filter(r => s.skus.includes(r.sku));
            const none = all.map(c => c[1]).filter(n => noStock.includes(n));
            const grams = t => { const m = /^([\d,]+) جم$/.exec(t); return m ? supplierQty(+m[1].replace(/,/g, ""), "جم") : t; };
            return {
                rows: buy.map(r => ({ name: r.name, have: supplierQty(r.qty, r.unit), buy: grams(r.plan.qtyTxt.replace(/^\+\s*/, "")) })),
                note: hasLive && none.length ? `مش بالملف: ${none.join("، ")}` : "",
                empty: !hasLive ? "ارفع الملف أول" : none.length ? "مش بالملف" : all.every(c => isPaused(c[0])) ? "من المركزي" : "ما بدك شي ✓"
            };
        }

        function makeLockable(inp) {
            // فاضية أو صفر: مفتوحة على طول. فيها رقم: دبل كليك للتعديل
            const lock = () => { const on = VIEW_ONLY || cellHasValue(inp); inp.readOnly = on; inp.classList.toggle("locked", on); inp.title = on ? "انقر مرتين للتعديل" : ""; };
            lock();
            const unlock = () => { inp.readOnly = false; inp.classList.remove("locked"); inp.focus(); inp.select && inp.select(); };
            inp.addEventListener("dblclick", unlock);
            let lastTap = 0;
            inp.addEventListener("touchend", e => { const now = Date.now(); if (now - lastTap < 350) { e.preventDefault(); unlock(); } lastTap = now; });
            inp.addEventListener("blur", lock);
        }

        function render() {
            document.getElementById("targetB").value = PLATES;
            const groups = { nuts: [], veg: [], meat: [], dish: [], pack: [], other: [], central: [] };
            ITEMS.forEach(it => groups[CENTRAL_SKUS.includes(it.sku) ? "central" : categorize(it.name)].push(it));

            const omRows = [];
            groups.nuts.forEach(it => {
                const key = omKey(it);
                if (!key) return;
                const per = perPlate[key] ?? 0;
                const qty = Math.max(0, it.qty);
                const month = monthNeed(key);
                omRows.push({ ...it, key, per, month, days: per > 0 ? Math.floor(qty / (per * PLATES)) : Infinity, need: Math.max(0, month - qty) });
            });
            document.querySelectorAll("#shopTab .buybox.om, #shopTab .om-calc").forEach(n => n.classList.toggle("hidden", !!OWN));
            const minD = omRows.length ? Math.min(...omRows.map(r => r.days)) : 0;
            const bott = omRows.find(r => r.days === minD);
            // مكسرات أم علي اللي مش بالملف: بدونها ما بنقدر نحكي كم يوم بتكفي
            const omMiss = OWN ? [] : OM_CALC_KEYS.filter(k => !omRows.some(r => r.key === k));

            const toBuy = omRows.filter(r => r.need > 0).sort((a, b) => b.need - a.need);
            const ul = document.getElementById("omShopList");
            const foot = document.getElementById("omShopFoot");
            // كم يوم بتكفي أم علي: حسب الصنف الأقل (العائق) — صحون اليوم × غرامات الصحن
            const dEl = document.getElementById("omDays");
            if (dEl) {
                if (!omRows.length || minD === Infinity) { dEl.innerHTML = ""; }
                else if (omMiss.length) { dEl.className = "om-days d-warn"; dEl.innerHTML = `⚠️ مش بالملف: ${omMiss.join("، ")} — ما بنقدر نحسب كم يوم بتكفي`; }
                else {
                    const plates = Math.min(...omRows.filter(r => r.per > 0).map(r => Math.floor(Math.max(0, r.qty) / r.per)));
                    const dc = minD <= 0 ? "d-buy" : minD < 7 ? "d-warn" : "d-ok";
                    dEl.className = "om-days " + dc;
                    dEl.innerHTML = `🍮 أم علي بتكفي <b>${fmt(minD)}</b> يوم <small>(${fmt(plates)} صحن على ${fmt(PLATES)} صحن باليوم — حسب ${bott.name}، الأقل)</small>`;
                }
            }
            if (!omRows.length) { ul.innerHTML = `<div class="old-data">⚠️ ${hasLive ? "مكسرات أم علي مش بالملف" : "ارفع ملف النظام من تبويب الجرد أول"}</div>`; foot.textContent = ""; }
            else if (toBuy.length === 0 && omMiss.length) { ul.innerHTML = ""; foot.textContent = "الموجود بالملف بيغطي شهر"; }
            else if (toBuy.length === 0) {
                ul.innerHTML = `<div class="allok">✓ ما تحتاج تشتري شيء — المخزون بيغطي شهر (${fmt(PLATES)} صحن باليوم)</div>`;
                foot.textContent = `المخزون الحالي بيكفي ${fmt(minD)} يوم`;
            } else {
                ul.innerHTML = toBuy.map(r => `<li><b>${r.name}<span class="have">الشهر بدو ${fmt(r.month)} جم${kgTxt(r.month)} · عندك ${fmt(Math.max(0, r.qty))} جم — بيكفي ${fmt(r.days)} يوم</span></b><span class="qb">+ ${fmt(Math.ceil(r.need))} جم</span></li>`).join("");
                foot.textContent = `شراء شهر = ${fmt(PLATES)} صحن × ${MONTH_DAYS} يوم = ${fmt(PLATES * MONTH_DAYS)} صحن ناقص اللي عندك · المخزون بيكفي ${fmt(minD)} يوم بس — العائق: ${bott.name}`;
            }

            renderOmCalc();

            // ─── أول مربع: كل صنف تحت الحد الأدنى (مع مكسرات أم علي اللي ما بتغطي الشهر)، مقسوم حسب التصنيف ───
            const below = [];
            omRows.forEach(r => {
                if (r.need > 0) below.push({ ...r, cat: "nuts", urgency: r.need, plan: { qtyTxt: `+ ${fmt(Math.ceil(r.need))} جم`, sub: `أم علي: الشهر بدو ${fmt(r.month)} جم — بيكفي ${fmt(r.days)} يوم` } });
            });
            ITEMS.forEach(it => {
                if (omKey(it) || isPaused(it.sku)) return;
                const min = minLevels[itemKey(it)] ?? 0;
                if (min > 0 && it.qty < min) below.push({ ...it, min, cat: categorize(it.name), urgency: min - it.qty, plan: buyPlan(it, min) });
            });
            const CAT_LABELS = [["nuts", "🥜 مكسرات"], ["veg", "🥕 خضروات"], ["meat", "🥩 لحوم"], ["dish", "🍽️ أطباق وصحون"], ["pack", "📦 تعبئة وبلاستيك"], ["other", "🧺 أخرى"]];
            below.push(...belowFromTable());
            belowNow = below;
            renderSupplierTiles(document.getElementById("supplierTiles"), supplierData);
            const nc = document.getElementById("needCount");
            if (nc) nc.textContent = below.length ? below.length + " صنف" : "";
            const bySection = CAT_LABELS.map(([cid, lbl]) => [lbl, below.filter(r => r.cat === cid).sort((x, y) => y.urgency - x.urgency)]).filter(s => s[1].length);
            shopListText = !below.length ? "" : [`*مشتريات — ${window.BRANCH_NAME || ""}*`, new Date().toLocaleDateString("ar-EG-u-nu-latn", { dateStyle: "medium" }),
                ...bySection.flatMap(([lbl, arr]) => ["", `*${lbl}*`, ...arr.map(r => `\u200F• ${r.name}: ${r.plan.qtyTxt.replace(/^\+\s*/, "")}`)])].join("\n");
            document.getElementById("needBtns").classList.toggle("hidden", !below.length);
            renderCentralNote();
            document.getElementById("otherShopList").innerHTML = (!hasLive ? `<div class="old-data">⚠️ ما في ملف نظام مرفوع — ارفعه من تبويب الجرد عشان تطلع المشتريات</div>`
                : noStock.length ? `<div class="old-data">⚠️ مش بالملف: ${noStock.join("، ")}</div>` : "") + (!ITEMS.length ? "" : below.length === 0
                ? `<div class="allok">✓ لا يوجد — كل الأصناف فوق حدها الأدنى</div>`
                : bySection.map(([lbl, arr]) => {
                    return `<div class="need-cat"><div class="cat-head">${lbl}<span class="c">${arr.length}</span></div><ul>` +
                        arr.map(r => `<li><b>${r.name}<span class="have">عندك <bdi dir="ltr">${fmt(r.qty)}</bdi> ${r.unit}${r.min ? ` · الحد ${fmt(r.min)}` : ""}${r.qty < 0 ? ' · رصيد سالب — جرد!' : ''}</span><span class="have">${r.plan.sub}</span></b><span class="qb">${r.plan.qtyTxt}</span></li>`).join("") +
                        `</ul></div>`;
                }).join(""));

            const needOf = it => {
                const k = omKey(it);
                if (k) return Math.max(0, monthNeed(k) - Math.max(0, it.qty));
                const min = minLevels[itemKey(it)] ?? 0;
                return min > 0 ? Math.max(0, min - it.qty) : (it.qty < 0 ? 1 : 0);
            };
            const sortByNeed = arr => arr.sort((a, b) => {
                const oa = omKey(a) ? 1 : 0, ob = omKey(b) ? 1 : 0;
                if (oa !== ob) return ob - oa;
                return needOf(b) - needOf(a) || a.qty - b.qty;
            });

            sortByNeed(groups.nuts);
            document.getElementById("sec-nuts").classList.toggle("hidden", !groups.nuts.length);
            document.getElementById("cnt-nuts").textContent = groups.nuts.length + " صنف";
            document.getElementById("nutsList").innerHTML = groups.nuts.map(it => {
                const key = omKey(it);
                if (!key) return simpleRow(it);
                const per = perPlate[key] ?? 0;
                const qty = Math.max(0, it.qty);
                const month = monthNeed(key);
                const days = per > 0 ? Math.floor(qty / (per * PLATES)) : Infinity;
                const need = Math.max(0, month - qty);
                let cls = "ok", label = "تمام ✓";
                if (days <= 0) { cls = "buy"; label = "اشترِ فورًا"; }
                else if (days < MONTH_DAYS) { cls = "warn"; label = "قرّب يخلص"; }
                const pct = Math.min(100, (days / (MONTH_DAYS * 1.5)) * 100);
                const isBn = bott && key === bott.key;
                const line = need > 0
                    ? `<div class="buyline">🛒 اشترِ ${fmt(Math.ceil(need))} جم — الشهر بدو ${fmt(month)} جم${kgTxt(month)}</div>`
                    : `<div class="okline">✓ بيغطي الشهر (${fmt(month)} جم)</div>`;
                return `<div class="item ${isBn ? 'bottleneck' : ''}">${isBn ? '<span class="crown">العائق الأساسي</span>' : ''}<div class="row1"><div><div class="iname">${it.name}</div><div class="iqty">متوفر <b>${fmt(qty)}</b> جم${kgTxt(qty)}${it.qty < 0 ? ' — رصيد سالب!' : ''}</div></div><span class="badge b-${cls}">${label}</span></div><div class="calc-row"><label for="pb_${key}">لكل صحن:</label><input type="number" id="pb_${key}" data-key="${key}" value="${per}" min="0" step="1"><span>جم <span class="lock-hint">🔒 نقرتين للتعديل</span></span><span class="batches"><b>${days === Infinity ? '—' : fmt(days)}</b><small>يوم</small></span></div><div class="gauge g-${cls}"><i style="width:${pct}%"></i></div>${line}</div>`;
            }).join("");

            wireMins(document.getElementById("nutsList")); // حد الفستق والصنوبر
            document.querySelectorAll('#nutsList input[data-key]').forEach(inp => {
                makeLockable(inp);
                inp.addEventListener("change", e => { perPlate[e.target.dataset.key] = Math.max(0, parseFloat(e.target.value) || 0); savePrefs(); render(); });
            });

            fill("veg", sortByNeed(groups.veg));
            fill("meat", sortByNeed(groups.meat));
            fill("dish", sortByNeed(groups.dish));
            fill("pack", sortByNeed(groups.pack));
            fill("other", sortByNeed(groups.other));
            fill("central", groups.central);

            const chipsDef = [["sec-nuts", "🥜 مكسرات", groups.nuts.length], ["sec-veg", "🥕 خضروات", groups.veg.length], ["sec-meat", "🥩 لحوم", groups.meat.length], ["sec-dish", "🍽️ أطباق", groups.dish.length], ["sec-pack", "📦 تعبئة", groups.pack.length], ["sec-other", "🧺 أخرى", groups.other.length], ["sec-central", "🏬 المركزي", groups.central.length]];
            document.getElementById("chips").innerHTML = chipsDef.filter(c => c[2] > 0).map(([id, t, c]) => `<a class="chip" href="#${id}">${t} <span class="c">${c}</span></a>`).join("");

            const negs = ITEMS.filter(i => i.qty < 0 && !isPaused(i.sku));
            const nw = document.getElementById("negWarn");
            if (negs.length) { nw.classList.remove("hidden"); document.getElementById("negTxt").textContent = negs.map(n => `${n.name} (\u200E${fmt(n.qty)}\u200E)`).join("، "); }
            else nw.classList.add("hidden");
        }

        /* حاسبة أم علي: الكمية الحالية + اللي رح تشتريه هلق (بالكيلو) = كم يوم بتكفي، حسب الصنف الأقل */
        const OM_CALC_KEYS = ["كاجو", "بندق", "لوز", "جوز هند"];
        const omBuyKg = {};
        const omHave = key => { const it = ITEMS.find(x => omKey(x) === key); return it ? Math.max(0, it.qty) : null; };
        function renderOmCalc() {
            const note = document.getElementById("omNote");
            if (!note) return;
            const total = OM_CALC_KEYS.reduce((s, k) => s + (perPlate[k] ?? 0), 0);
            note.innerHTML = `📝 كل صحن أم علي بيستهلك: ${OM_CALC_KEYS.map(k => `${k} <b>${fmt(perPlate[k] ?? 0)}</b> غ`).join(" · ")} — المجموع <b>${fmt(total)}</b> غ مكسرات للصحن`;
            document.getElementById("omCalcRows").innerHTML = `<div class="oc-row oc-head"><span>الصنف</span><span>عندك</span><span>رح تشتري (كغ)</span><span>بيكفي</span></div>` +
                OM_CALC_KEYS.map((k, i) => `<div class="oc-row"><span class="oc-name">${k}</span><span>${omHave(k) === null ? "—" : fmt(omHave(k)) + " غ"}</span><span><input type="number" inputmode="decimal" id="omBuy_${i}" data-k="${k}" min="0" step="0.25" placeholder="0" value="${omBuyKg[k] || ""}"></span><span id="omCalcD_${i}">—</span></div>`).join("");
            document.querySelectorAll("#omCalcRows input[data-k]").forEach(inp => inp.addEventListener("input", e => { omBuyKg[e.target.dataset.k] = Math.max(0, parseFloat(e.target.value) || 0); updateOmCalc(); }));
            updateOmCalc();
        }
        function updateOmCalc() {
            const miss = OM_CALC_KEYS.filter(k => omHave(k) === null);
            const rows = OM_CALC_KEYS.map((k, i) => {
                if (miss.includes(k)) return { k, days: Infinity };
                const per = perPlate[k] ?? 0, tot = omHave(k) + (omBuyKg[k] || 0) * 1000;
                const plates = per > 0 ? Math.floor(tot / per) : Infinity;
                const days = per > 0 ? Math.floor(plates / PLATES) : Infinity;
                const el = document.getElementById("omCalcD_" + i);
                if (el) el.innerHTML = days === Infinity ? "—" : `<b>${fmt(days)}</b> يوم<small>${fmt(tot)} غ</small>`;
                return { k, plates, days };
            }).filter(r => r.days !== Infinity);
            const res = document.getElementById("omCalcResult");
            if (miss.length && rows.length) { res.className = "oc-result d-warn"; res.innerHTML = `⚠️ مش بالملف: ${miss.join("، ")}`; return; }
            if (!rows.length) { res.className = "oc-result"; res.innerHTML = ""; return; }
            const min = rows.reduce((a, b) => b.days < a.days ? b : a);
            const bought = OM_CALC_KEYS.some(k => omBuyKg[k] > 0);
            res.className = "oc-result " + (min.days <= 0 ? "d-buy" : min.days < 7 ? "d-warn" : "d-ok");
            res.innerHTML = `🍮 ${bought ? "بعد الشراء" : "بدون شراء"} أم علي بتكفي <b>${fmt(min.days)}</b> يوم <small>${fmt(min.plates)} صحن على ${fmt(PLATES)} باليوم — حسب ${min.k}، الأقل</small>`;
        }

        function simpleRow(it) {
            const key = itemKey(it);
            const min = minLevels[key] ?? 0;
            const neg = it.qty < 0;
            const below = min > 0 && it.qty < min;
            const badge = neg ? `<span class="badge b-buy">جرد خاطئ</span>` : below ? `<span class="badge b-warn">تحت الحد</span>` : `<span class="badge b-ok">متوفر</span>`;
            const plan = below ? buyPlan(it, min) : null;
            const needTxt = plan ? `<span class="need">🛒 ${plan.qtyTxt}</span>` : "";
            return `<div class="srow"><div class="top"><div><div class="iname">${it.name}</div><div class="iqty">${it.sku || ""}</div></div><div class="left"><div><span class="q ${neg ? 'neg' : ''}">${fmt(it.qty)}</span> <span class="u">${it.unit}</span>${it.unit === "جم" ? `<span class="u">${kgTxt(it.qty)}</span>` : ""}</div>${badge}</div></div><div class="minrow"><label for="min_${key}">الحد الأدنى:</label><input type="number" id="min_${key}" data-minkey="${key}" value="${min || ""}" placeholder="0" min="0"><span>${it.unit}</span>${needTxt}</div></div>`;
        }
        function wireMins(list) {
            list.querySelectorAll("input[data-minkey]").forEach(inp => {
                makeLockable(inp);
                inp.addEventListener("change", e => { minLevels[e.target.dataset.minkey] = Math.max(0, parseFloat(e.target.value) || 0); savePrefs(); render(); });
            });
        }
        function fill(id, arr) {
            const sec = document.getElementById("sec-" + id);
            const list = document.getElementById(id + "List");
            const cnt = document.getElementById("cnt-" + id);
            if (!arr.length) { sec.classList.add("hidden"); return; }
            sec.classList.remove("hidden");
            cnt.textContent = arr.length + " صنف";
            list.innerHTML = arr.map(simpleRow).join("");
            wireMins(list);
        }

        document.getElementById("targetB").addEventListener("change", e => {
            PLATES = Math.max(1, parseFloat(e.target.value) || 12);
            savePrefs(); render();
        });

        window.refreshShopTab = function () { buildItems(); render(); };
        buildItems(); render();

        /* استرجاع آخر تبويب مفتوح */
        document.addEventListener('DOMContentLoaded', () => {
            let last = '';
            try { last = localStorage.getItem(window.BRANCH_ID === 'marj' ? 'activeTab_marj_v1' : 'activeTab_v1'); } catch (e) {}
            const ok = ['inv', 'cards', 'shop', 'history'].includes(last) || (last === 'transfer' && window.BRANCH_ID === 'gardens');
            switchMainTab(ok ? last : 'inv');
        });
    })();
    
    /* تنقل الفروع + لينك تقرير مستويات المخزون بفوديكس (مفلتر على الفرع إذا معروف) */
    (function () {
        const FOODICS_LEVELS = {
            gardens: 'https://console.foodics.com/reports/inventory-levels?filter%5Bbranches%5D%5B0%5D=9c0a203d-abfc-4294-b187-ca87f6a6f109',
            central: 'https://console.foodics.com/reports/inventory-levels?filter%5Bbranches%5D%5B0%5D=9c0a203d-ae38-47af-b92d-e82b529db298'
        };
        const b = window.BRANCH_ID || 'gardens';
        document.querySelectorAll('#branchNav a[data-branch]').forEach(a => {
            if (a.dataset.branch === b) a.classList.add('current');
            else a.addEventListener('click', e => { e.preventDefault(); confirmBranchNav(a); });
        });
        const l = document.getElementById('foodicsLevelsLink');
        if (l && FOODICS_LEVELS[b]) l.href = FOODICS_LEVELS[b];
        if (l && foodicsHref(l.href) !== l.href) { l.href = foodicsHref(l.href); l.removeAttribute('target'); }
    })();


// ─── خانات البحث: أول ما تنكبس بيتظلل النص كامل، عشان تكتب بحث جديد على طول أو تصحّح من الصفر ───
(function () {
    const isSearchBox = el => el && el.tagName === 'INPUT' && el.type !== 'file' && /^(search|\w+Search)Input$/.test(el.id || '');
    let justFocused = null;
    document.addEventListener('focusin', e => {
        const el = e.target;
        if (!isSearchBox(el) || el.readOnly) return;
        justFocused = el;
        try { el.select(); } catch (err) {}
        setTimeout(() => { try { if (document.activeElement === el) el.setSelectionRange(0, el.value.length); } catch (err) {} }, 0);
    });
    // الماوس/اللمس بعد التركيز مباشرة بيلغي التظليل — نمنعه مرة وحدة
    document.addEventListener('mouseup', e => {
        if (justFocused && e.target === justFocused) { e.preventDefault(); }
        justFocused = null;
    }, true);
    document.addEventListener('touchend', () => {
        const el = justFocused; justFocused = null;
        if (el) setTimeout(() => { try { if (document.activeElement === el) el.setSelectionRange(0, el.value.length); } catch (err) {} }, 30);
    }, true);
})();
