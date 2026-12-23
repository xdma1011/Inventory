// ═══════════ صفحة المشتريات الموحدة — بيانات الحدود الدنيا والموردين لكل فرع ═══════════
// عدّل هنا فقط لإضافة/تعديل حد أدنى أو مورد لصنف. لو صنف مش موجود هون، ما بيظهر بالصفحة.
/* jshint esversion:6 */

// plateGrams = غرامات الصنف بصحن أم علي الواحد (حسب مدير المطعم) — الحسبة: صحون اليوم × غرامات الصحن × 30 يوم

// buy = كم تشتري لما ينزل الصنف عن حده (لمربعات الموردين): add كمية ثابتة، upTo كمّل لهالكمية، pack كراتين بهالحجم، cartons عدد كراتين ثابت. بدونها: بيرجّعك للحد
// (نفس أرقام RESTOCK بـ shared/app-shop.js — عدّل المكانين)

// ─── رسائل الطلبيات الجاهزة للنسخ (واتساب) ───
// target = عدد الكراتين اللي بدنا نوصلها، perCarton = عدد الحبات بالكرتونة الوحدة
// الرقم {n} بالنص بيتعبى تلقائياً = target − الكراتين الموجودة (مقرّب)، والسطر اللي ما بده شي بينحذف
const AHRAM_SPOONS = { perCarton: 80 * 25, label: 'معالق غسان', text: 'معالق أسود غسان VIP\n{n}\nاذا مش اسود لا تبعث' };
const AHRAM_50ML = { perCarton: 2000, label: 'علب 50 مل (شطة ارنون)', text: 'علب 50 مل\nأسود\n{n}\n\nاذا مش اسود لا تبعث' };
const AHRAM_250ML = { perCarton: 1000, label: 'علب 250 مل (كمالة)', text: '250 مل\nشفاف\n{n}' };

function ahramOrder(branchLabel, lines, invoiceName = 'مطعم السيد كشري') {
    return {
        title: '🏭 طلبية مصنع الأهرام',
        group: 'ahram', branchLabel, invoiceName, // للرسالة المجمّعة للفرعين
        header: `السلام عليكم\nيعطيك العافية\nطلبية ${branchLabel}\n\nالفاتورة باسم :\n${invoiceName}`,
        footer: 'ارسل لي الفاتورة مشان احاسبك كليك واحولك مباشرة',
        waNumber: '962790466909', // واتساب مصنع الأهرام — زر الإرسال المباشر
        waLabel: 'مصنع الأهرام', sendLabel: 'إرسال للأهرام',
        cliq: { alias: 'ALAHRAM95' },
        lines
    };
}

// ─── صحون أم علي والبشاميل (معتز غنيم) ───
// الطلبية ثابتة (الكمية المعتادة)، وبتتفعّل لما ينزل واحد من أصناف watch عن حده الأدنى
const MOTAZ_ORDER = {
    title: '🍽️ طلبية صحون أم علي والبشاميل',
    watch: ['sk-0091', 'sk-0092'],
    waNumber: '962797921761', waLabel: 'معتز غنيم', sendLabel: 'إرسال لمعتز',
    cliq: { alias: 'Alhadafrz', bank: 'البنك العربي' },
    message: `السلام عليكم
كيف حالك أخ معتز؟
إن شاء الله أمورك تمام، شو الأخبار؟

بدي أوصيك على:
• 5 كراتين صحون دائري RC18 مع الأغطية
• كرتونة ألمنيوم مربع SRZ 15 مع الأغطية

وابعثلي الفاتورة لو سمحت، مشان أحوّلك على الكليك:
Alhadafrz
البنك العربي

يعطيك العافية`
};

const PURCHASING_BRANCHES = {
    gardens: {
        label: 'الجاردنز',
        icon: '🌿',
        lsKey: 'purchasing_qty_gardens_v1',
        items: [
            { sku: 'sk-0037', name: 'جزر', unit: 'G', min: 5000, supplier: 'سوق مركزي', location: 'سوق مركزي' },
            { sku: 'sk-0040', name: 'معالق - ملاعق', unit: 'PC', min: 8000, supplier: 'الأهرام', location: 'توصيل', filter: 'معالق ملاعق' },
            { sku: 'sk-0041', name: 'شوك', unit: 'PC', min: 500, buy: { cartons: 2 }, supplier: 'البرج', location: 'الجاردنز' },
            { sku: 'sk-0062', name: 'بندق', unit: 'G', min: null, supplier: 'الشعب', location: '', plateGrams: 5 },
            { sku: 'sk-0063', name: 'جوز هند', unit: 'G', min: null, supplier: 'الشعب', location: '', plateGrams: 10 },
            { sku: 'sk-0064', name: 'لوز', unit: 'G', min: null, supplier: 'الشعب', location: '', plateGrams: 8 },
            { sku: 'sk-0065', name: 'كاجو', unit: 'G', min: null, supplier: 'الشعب', location: '', plateGrams: 7 },
            { sku: 'sk-0066', name: 'فستق حلبي', unit: 'G', min: 500, buy: { add: 500 }, supplier: 'الشعب', location: '' },
            { sku: 'sk-0067', name: 'صنوبر', unit: 'G', min: 1000, buy: { add: 1000 }, supplier: 'الشعب', location: '' },
            { sku: 'sk-0071', name: 'لحمة مفرومة', unit: 'G', min: 24000, supplier: 'الصاحب', location: 'ام نوارة' },
            { sku: 'sk-0073', name: 'بصل حب', unit: 'G', min: 10000, buy: { upTo: 20000 }, supplier: 'العورتاني', location: 'جمب الدار' },
            { sku: 'sk-0075', name: 'كرفس', unit: 'G', min: 4000, buy: { upTo: 10000 }, supplier: 'سوق مركزي', location: 'سوق مركزي' },
            { sku: 'sk-0091', name: 'صحن ام علي فاضي', unit: 'PC', min: null, supplier: 'RZ', location: 'توصيل' },
            { sku: 'sk-0092', name: 'صحن بشاميل فاضي', unit: 'PC', min: null, supplier: 'RZ', location: 'توصيل' },
            { sku: 'sk-0097', name: 'علبة الشطة والدقة ارنون', unit: 'PC', min: 6000, supplier: 'الأهرام', location: 'توصيل' },
            { sku: 'sk-0099', name: 'علبة كمالة', unit: 'PC', min: 2000, supplier: 'الأهرام', location: 'توصيل' },
            { sku: 'sk-0128', name: 'علبة شوربة فاضي', unit: 'PC', min: 250, buy: { cartons: 1 }, supplier: 'البرج', location: 'الجاردنز' },
            { sku: 'sk-0177', name: 'علب مهلبية', unit: 'PC', min: 150, buy: { cartons: 1 }, supplier: 'البرج', location: 'الجاردنز' },
            { sku: 'sk-0147', name: 'اكياس صغير', unit: 'KG', min: 80, supplier: 'هيثم صالح', location: 'مرج الحمام' }
        ],
        orders: [ahramOrder('الجاردنز', [
            { sku: 'sk-0040', target: 7, ...AHRAM_SPOONS },
            { sku: 'sk-0097', target: 8, ...AHRAM_50ML },
            { sku: 'sk-0099', target: 4, ...AHRAM_250ML }
        ])]
    },
    marj: {
        label: 'مرج الحمام',
        icon: '🏙️',
        lsKey: 'purchasing_qty_marj_v1',
        items: [
            { sku: 'sk-0099', name: 'علبة كمالة', unit: 'PC', min: 1000, supplier: 'الأهرام', location: 'توصيل' },
            { sku: 'sk-0040', name: 'ملاعق', unit: 'PC', min: 4000, supplier: 'الأهرام', location: 'توصيل', filter: 'معالق ملاعق' },
            { sku: 'sk-0041', name: 'شوك', unit: 'PC', min: 500, buy: { cartons: 2 }, supplier: 'البرج', location: 'الجاردنز' },
            { sku: 'sk-0128', name: 'علبة شوربة', unit: 'PC', min: 250, buy: { cartons: 1 }, supplier: 'البرج', location: 'الجاردنز' },
            { sku: 'sk-0177', name: 'علبة مهلبية فاضية', unit: 'PC', min: 150, buy: { cartons: 1 }, supplier: 'البرج', location: 'الجاردنز' }
        ],
        orders: [ahramOrder('مرج الحمام', [
            { sku: 'sk-0040', target: 4, ...AHRAM_SPOONS },
            { sku: 'sk-0099', target: 3, ...AHRAM_250ML }
        ], 'مطعم ارض الرمان')]
    },
    central: {
        label: 'المركزي',
        icon: '🏬',
        lsKey: 'purchasing_qty_central_v1',
        items: [
            { sku: 'sk-0042', name: 'صحن كشري - طبق', unit: 'PC', min: 4500, supplier: '', location: '' },
            { sku: 'sk-0095', name: 'اغطية صحن كشري', unit: 'PC', min: 5400, supplier: '', location: '' },
            { sku: 'sk-0091', name: 'صحن ام علي', unit: 'PC', min: 500, buy: { pack: 1000 }, supplier: 'معتز غنيم', location: 'توصيل' },
            { sku: 'sk-0092', name: 'صحن بشاميل - صحن باشميل', unit: 'PC', min: 1000, buy: { pack: 500 }, supplier: 'معتز غنيم', location: 'توصيل' }
        ],
        orders: [MOTAZ_ORDER]
    }
};
