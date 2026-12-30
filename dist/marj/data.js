// ═══════════ بيانات فرع مرج الحمام ═══════════
/* jshint esversion:6 */

const inventoryData = [
            { name: "الباشميل المنتجة", sku: "sp-0149", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, filter: "بشاميل", pkgBarcode: "", unitBarcode: "" },
            { name: "ام علي المنتجة", sku: "sp-180", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "شطة منتجة", sku: "sp-0156", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "دقة منتجة", sku: "sp-0155", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "خبز مقلي منتجة", sku: "sp-0162", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "بصل مقلي", sku: "sp-0154", unit: "KG", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "صلصة البندورة مطبوخة", sku: "sp-0174", unit: "KG", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
                        { name: "شوربة عدس", sku: "sp-0175", unit: "Batch", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "شعرية مطبوخة", sku: "sp-0160", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 0.4, isFixed: false, filter: "شعيرية", pkgBarcode: "", unitBarcode: "" },
            { name: "مهلبية منتجة", sku: "p-0163", unit: "PC", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "طبق كشري", sku: "sk-0042", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, pkgName: "ربطة", pkgPlural: "ربطات", oldCartonSizes: [50], isFixed: false, note: "كرتونة = 300 طبق — الربطة = 50 — والخانات التانية بالحبة", pkgBarcode: "", unitBarcode: "" },
            { name: "اغطية طبق كشري", sku: "sk-0095", unit: "PC", packageSize: 50, secondOp: "*", secondVal: 1, pkgName: "ربطة", pkgPlural: "ربطات", isFixed: false, note: "كرتونة = 300 غطا — الربطة = 50 — والخانات التانية بالحبة", filter: "غطا غطاء اغطية صحن كشري", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة كمالة", sku: "sk-0099", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "علبة شوربة", sku: "sk-0128", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 50 علبة", pkgBarcode: "", unitBarcode: "" },
            { name: "ملاعق", sku: "sk-0040", unit: "PC", packageSize: 25.0, secondOp: "*", secondVal: 25, isFixed: true, filter: "معالق ملاعق", pkgBarcode: "", unitBarcode: "" },
            { name: "شوك", sku: "sk-0041", unit: "PC", packageSize: 25.0, secondOp: "*", secondVal: 25, isFixed: true, pkgBarcode: "", unitBarcode: "" },
            { name: "معكرونة كوع", sku: "sk-0033", unit: "G", packageSize: 9.6, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "سباغتي خام", sku: "sk-0034", unit: "G", packageSize: 1.0, oldPackageSizes: [10], secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "رز خام", sku: "sk-0032", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "عدس حب خام", sku: "sk-0046", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حمص خام", sku: "sk-0047", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "سمن", sku: "sk-0069", unit: "G", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "ملح", sku: "sk-0038", unit: "G", packageSize: 1, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "سماق", sku: "sk-0070", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
                        { name: "مياه معدنية - ماتركس", sku: "sk-0079", unit: "PC", packageSize: 12.0, secondOp: "*", secondVal: 1, isFixed: false, category: "water", pkgBarcode: "", unitBarcode: "" },
            { name: "ماتركس كولا", sku: "sk-0080", unit: "PC", packageSize: 24.0, secondOp: "*", secondVal: 1, isFixed: false, category: "matrix", pkgBarcode: "", unitBarcode: "" },
            { name: "اكياس", sku: "sk-0147", unit: "KG", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "علبة مهلبية فاضية", sku: "sk-0177", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حمص مطبوخ", sku: "P-0110", unit: "KG", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حليب بودرة", sku: "sk-0057", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "كريمة", sku: "sk-0058", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "خلطة حليب", sku: "SP-0157", unit: "PC", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "عدس مطبوخ", sku: "SP-0177", unit: "KG", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "بولونيز", sku: "sp-0182", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "خلطة مهلبية", sku: "SP-200", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" }
        ];

const sectionStarts = { 0: "🏭 شيت الجرد 1 — الإنتاج", 10: "📦 شيت الجرد 2 — المواد والمشروبات" };

// أسماء الأصناف القديمة (قبل تقصير الأسماء) — يستخدمها app.js تلقائياً كخطة بديلة لقراءة
// أي بيانات محفوظة قديماً (محلياً أو بالسحابة) بمفاتيح الاسم الطويل، بدون ما تضيع
const legacyNames = {
            'sp-0149': "صحون الباشميل المنتجة",
            'sp-180': "صحون ام علي المنتجة",
            'sp-0156': "علبة شطة منتجة",
            'sp-0155': "علبة دقة منتجة",
            'sp-0162': "علبة خبز مقلي منتجة",
            'sp-0174': "صلصة البندورة للكشري",
            'p-0163': "علبة مهلبية منتجة",
            'sk-0099': "علبة صوص الكشري كمالة",
            'sk-0040': "معالق - ملاعق",
            'sk-0033': "معكرونة كشري خام كوع",
            'sk-0034': "معكرونة سباغتي خام",
            'sk-0147': "اكياس الطلبات - صغير",
            'sk-0177': "علبة مهلبية",
            'sk-0058': "كريمة طبخ",
            'SP-0157': "خلطة حليب ام علي",
            'SP-0177': "عدس كشري حب مطبوخ",
            'sp-0182': "صلصة بولونيز علب"
        };

const batchDefaults = {
    // فوديكس: 1 باتش = 2240 جم = 2.24 كيلو. الصنف بالكيلو، والمعامل = كم باتش بكل 1000 كيلو = 1000 ÷ 2.24
    'P-0110||حمص مطبوخ': 446.42857,
    // SP-0157 خلطة حليب ام علي: PC مباشرة — بلا معامل باتش
};

// قيم معاملات باتش قديمة غلط ممكن تكون محفوظة على أجهزة — بتنستبدل تلقائياً بالقيمة الصحيحة من batchDefaults
const batchFactorFixes = {
    'P-0110||حمص مطبوخ': [2240]
};

// صورة الفروقات: هالأصناف (بالحبة — صحون وتعبئة وماتركس ومياه) بتطلع أول شي، وبعدها باقي المواد
const diffPhotoPriority = ['sk-0042', 'sp-0149', 'sp-180', 'sk-0177', 'p-0163', 'sk-0099', 'sk-0128', 'sp-0162', 'sp-0156', 'sp-0155', 'sk-0080', 'sk-0079'];
// أصناف بتعوّض بعض (الزبون بياخد دقة بدل شطة...) — بيطلع فرقهم الصافي (المجموع) أول الصورة والرسالة
// الصحون والعلب المهمة: بتطلع أول رسالة/صورة الفروقات دايماً بهالترتيب — حتى لو الفرق 0 (عشان يبيّن إنها سليمة)
const diffAlwaysShow = ['sk-0042', 'sp-180', 'sp-0149', 'sp-0182', 'p-0163', 'sk-0177', 'sk-0128'];
const diffPairs = [
    { title: 'شطة + دقة منتجة', skus: ['sp-0156', 'sp-0155'] }
];

const countSheets = [
            { id: 'sheet1', title: 'شيت الجرد 1 — الإنتاج', icon: '🏭', items: [
                { n: 'صحون الباشميل المنتجة - نقطة بيع مرج الحمام', s: 'sp-0149' },
                { n: 'صحون ام علي المنتجة', s: 'sp-180' },
                { n: 'علبة شطة منتجة -نقطة بيع مرج الحمام', s: 'sp-0156' },
                { n: 'علبة دقة منتجة - نقطة بيع مرج الحمام', s: 'sp-0155' },
                { n: 'علبة خبز مقلي منتجة', s: 'sp-0162' },
                { n: 'بصل مقلي - نقطة بيع مرج الحمام', s: 'sp-0154' },
                { n: 'صلصة البندورة للكشري - نقطة مبيعات مرج الحمام', s: 'sp-0174' },
                { n: 'صلصة بولونيز علب', s: 'sp-0182' },
                { n: 'شوربة عدس - نقطة مبيعات مرج الحمام', s: 'sp-0175' },
                { n: 'شعرية مطبوخة - نقطة بيع مرج الحمام', s: 'sp-0160' },
                { n: 'علبة مهلبية منتجة', s: 'p-0163' },
                { n: 'خلطة مهلبية', s: 'SP-200' }
            ]},
            { id: 'sheet2', title: 'شيت الجرد 2 — المواد والمشروبات', icon: '📦', items: [
                { n: 'طبق كشري', s: 'sk-0042' },
                { n: 'اغطية صحن كشري', s: 'sk-0095' },
                { n: 'علبة صوص الكشري كمالة', s: 'sk-0099' },
                { n: 'علبة شوربة', s: 'sk-0128' },
                { n: 'معالق', s: 'sk-0040' },
                { n: 'شوك', s: 'sk-0041' },
                { n: 'معكرونة كشري خام', s: 'sk-0033' },
                { n: 'معكرونة سباغتي خام', s: 'sk-0034' },
                { n: 'رز خام', s: 'sk-0032' },
                { n: 'عدس حب خام', s: 'sk-0046' },
                { n: 'حمص خام', s: 'sk-0047' },
                { n: 'سمن', s: 'sk-0069' },
                { n: 'ملح', s: 'sk-0038' },
                { n: 'سماق', s: 'sk-0070' },
                { n: 'مياه معدنية', s: 'sk-0079' },
                { n: 'ماتركس كولا', s: 'sk-0080' },
                { n: 'اكياس الطلبات - صغير', s: 'sk-0147' },
                { n: 'علبة مهلبية', s: 'sk-0177' },
                { n: 'حمص مطبوخ', s: 'P-0110' },
                { n: 'حليب بودرة', s: 'sk-0057' },
                { n: 'كريمة طبخ', s: 'sk-0058' },
                { n: 'خلطة حليب ام علي', s: 'SP-0157' },
                { n: 'عدس كشري حب مطبوخ', s: 'SP-0177' },
            ]},
        ];