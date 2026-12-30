// ═══════════ بيانات فرع الجاردنز — عدّل هنا فقط لإضافة/حذف/تعديل أصناف ═══════════
/* jshint esversion:6 */

const inventoryData = [
            { name: "صحن كشري", sku: "sk-0042", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, pkgName: "ربطة", pkgPlural: "ربطات", oldCartonSizes: [50], isFixed: false, note: "كرتونة = 300 صحن — الربطة = 50 — والخانات التانية بالحبة", filter: "طبق صحن كشري", pkgBarcode: "", unitBarcode: "" },
            { name: "الباشميل منتج", sku: "p-0123", unit: "PC", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "صحن صحون بشاميل منتجة", pkgBarcode: "", unitBarcode: "" },
            { name: "صحون ام علي منتج", sku: "p-0174", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "صحن صحون ام علي منتجة", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة مهلبية منتج", sku: "p-0163", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "علبة علب مهلبية منتجة", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة شوربة فاضي", sku: "sk-0128", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 50 علبة", filter: "علبة علب شوربة", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة شطة منتجة", sku: "p-0124", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "علب علبة شطة الشطة المنتجة", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة دقة منتجة", sku: "p-0125", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "علب علبة دقة الدقة منتجة", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة كمالة", sku: "sk-0099", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 50 علبة", filter: "علب علبة كشري كمالة", pkgBarcode: "", unitBarcode: "" },
            { name: "خبز مقلي منتج", sku: "p-0127", unit: "PC", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "علب علبة خبز مقلي", pkgBarcode: "", unitBarcode: "" },
            { name: "شوك", sku: "sk-0041", unit: "PC", packageSize: 25.0, secondOp: "*", secondVal: 25, isFixed: true, note: "كل ربطة = 25 حبة — الناتج عدد القطع الكلي", pkgBarcode: "", unitBarcode: "" },
            { name: "معالق - ملاعق", sku: "sk-0040", unit: "PC", packageSize: 25.0, secondOp: "*", secondVal: 25, isFixed: true, note: "كل ربطة = 25 حبة — الناتج عدد القطع الكلي", filter: "معالق ملاعق", pkgBarcode: "", unitBarcode: "" },
            { name: "معكرونة كوع", sku: "sk-0033", unit: "G", packageSize: 9.6, secondOp: "*", secondVal: 1, isFixed: false, note: "كيس = 9.6 كيلو", pkgBarcode: "", unitBarcode: "" },
            { name: "رز خام", sku: "sk-0032", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حمص حب", sku: "sk-0047", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "حمص حب", pkgBarcode: "", unitBarcode: "" },
            { name: "عدس حب", sku: "sk-0046", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "شعرية مطبوخة", sku: "p-0105", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "شعرية شعيرية منتجة مطبوخة", pkgBarcode: "", unitBarcode: "" },
            { name: "ملح", sku: "sk-0038", unit: "G", packageSize: 13.5, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "علب رب بندورة 4400", sku: "sk-0036", unit: "G", packageSize: 4.4, secondOp: "*", secondVal: 1, isFixed: false, pkgName: "علبة", pkgPlural: "علب", oldCartonSizes: [4.4], note: "كرتونة = 17.6 كيلو (4 علب × 4.4) — العلبة 4.4 كيلو", filter: "علب علبة رب بندورة الدرة", pkgBarcode: "", unitBarcode: "" },
            { name: "صلصة البندورة مطبوخة", sku: "p-0115", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "صلصة بندورة مطبوخة", pkgBarcode: "", unitBarcode: "" },
            { name: "كمون مطحون", sku: "sk-0050", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "ثوم", sku: "sk-0048", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "خل", sku: "sk-0049", unit: "ML", packageSize: 4.0, secondOp: "*", secondVal: 1, isFixed: false, note: "جالون = 4 لتر", pkgBarcode: "", unitBarcode: "" },
            { name: "بصل منتج", sku: "P-0112", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "بصل منتج", pkgBarcode: "", unitBarcode: "" },
            { name: "زيت قلي", sku: "sk-0044", unit: "ML", packageSize: 18.0, secondOp: "*", secondVal: 1, isFixed: false, note: "جالون = 18 لتر", pkgBarcode: "", unitBarcode: "" },
            { name: "كزبرة", sku: "sk-0052", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "ملح ليمون", sku: "sk-0051", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "شطة بلدية", sku: "sk-0054", unit: "G", packageSize: 15.0, secondOp: "*", secondVal: 1, isFixed: false, note: "الطرد = 15 كيلو", pkgBarcode: "", unitBarcode: "" },
            { name: "شطة بودرة", sku: "sk-0053", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حليب سائل", sku: "sk-0072", unit: "ML", packageSize: 6.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 6 لتر", pkgBarcode: "", unitBarcode: "" },
            { name: "طحين", sku: "sk-0077", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
                        { name: "زيت زيتون", sku: "sk-0043", unit: "ML", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "فلفل اسمر", sku: "sk-0076", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "بابريكا", sku: "sk-0096", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "دبس", sku: "sk-0074", unit: "ML", packageSize: 0.3, secondOp: "*", secondVal: 1, isFixed: false, note: "الطرد = 300 مل (0.3 لتر)", pkgBarcode: "", unitBarcode: "" },
            { name: "صنوبر", sku: "sk-0067", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "لبن", sku: "sk-0068", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "سمن", sku: "sk-0069", unit: "G", packageSize: 15, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "سماق", sku: "sk-0070", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "خلطة ام علي", sku: "p-0119", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, note: "منتج نهائي — معامل الفاقد ÷ 1.1", pkgBarcode: "", unitBarcode: "" },
            { name: "خلطة مكسرات", sku: "p-0128", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, note: "منتج نهائي — معامل ÷ 0.815", pkgBarcode: "", unitBarcode: "" },
            { name: "كريمة", sku: "sk-0058", unit: "G", packageSize: 12.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حليب بودرة", sku: "sk-0057", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "حليب المطبوخ", sku: "P-0111", unit: "ML", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, note: "Batch — لكل 1000 مل × 0.40816", pkgBarcode: "", unitBarcode: "" },
            { name: "سكر", sku: "sk-0039", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "فستق حلبي", sku: "sk-0066", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "فانيلا", sku: "sk-0142", unit: "PC", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "نشا", sku: "sk-0143", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "زبدة", sku: "sk-0059", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "عدس مجروش", sku: "sk-0045", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "عدس مجروش", pkgBarcode: "", unitBarcode: "" },
            { name: "فلفل ابيض", sku: "sk-0103", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "ماجي", sku: "sk-0078", unit: "PC", packageSize: 24.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 24 حبة", pkgBarcode: "", unitBarcode: "" },
            { name: "بصل حب", sku: "sk-0073", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "بصل حب", pkgBarcode: "", unitBarcode: "" },
            { name: "صحن بشاميل فاضي", sku: "sk-0092", unit: "PC", packageSize: 125, oldPackageSizes: [1], secondOp: "*", secondVal: 1, pkgName: "ربطة", pkgPlural: "ربطات", oldCartonSizes: [1], isFixed: false, note: "كرتونة = 1000 صحن — الربطة = 125 — والخانات التانية بالحبة", filter: "صحن بشاميل فاضي", pkgBarcode: "", unitBarcode: "" },
            { name: "صحن ام علي فاضي", sku: "sk-0091", unit: "PC", packageSize: 125, oldPackageSizes: [1], secondOp: "*", secondVal: 1, pkgName: "ربطة", pkgPlural: "ربطات", oldCartonSizes: [1], isFixed: false, note: "كرتونة = 1000 صحن — الربطة = 125 — والخانات التانية بالحبة", filter: "صحن ام علي فاضي فارغ", pkgBarcode: "", unitBarcode: "" },
            { name: "علب مهلبية", sku: "sk-0177", unit: "PC", packageSize: 50.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 50 علبة", filter: "علب علبة مهلبية فاضي", pkgBarcode: "", unitBarcode: "" },
            { name: "علبة الشطة والدقة ارنون", sku: "sk-0097", unit: "PC", packageSize: 100.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 100 علبة", filter: "علب علبة شطة دقة الشطة الدقة ارنون", pkgBarcode: "", unitBarcode: "" },
            { name: "اكياس صغير", sku: "sk-0147", unit: "KG", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "شعيرية خام", sku: "sk-0055", unit: "G", packageSize: 9.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كيس = 9 كيلو", filter: "شعرية شعيرية خام", pkgBarcode: "", unitBarcode: "" },
            { name: "بصل ناشف مبروش", sku: "sk-0056", unit: "G", packageSize: 10.0, secondOp: "*", secondVal: 1, isFixed: false, note: "الطرد = 10 كيلو", pkgBarcode: "", unitBarcode: "" },
            { name: "معكرونة قلم", sku: "sk-0035", unit: "G", packageSize: 9.6, secondOp: "*", secondVal: 1, isFixed: false, note: "كيس = 9.6 كيلو", filter: "معكرونة قلم بيني قسطل خام", pkgBarcode: "", unitBarcode: "" },
            { name: "لحمة مفرومة", sku: "sk-0071", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "معكرونة سباغتي خام", sku: "sk-0034", unit: "G", packageSize: 10.0, secondOp: "*", secondVal: 1, isFixed: false, note: "كرتون = 10 كيلو", pkgBarcode: "", unitBarcode: "" },
            { name: "رقائق مجمدة", sku: "sk-0060", unit: "G", packageSize: 0.4, secondOp: "*", secondVal: 1, isFixed: false, note: "الطرد = 400 غرام (0.4 كيلو)", filter: "رقائق ام علي مجمد", pkgBarcode: "", unitBarcode: "" },
            { name: "رقائق مطبوخة", sku: "p-0129", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, note: "منتج نهائي — معامل الفاقد ÷ 1.1", filter: "رقائق منتجة مطبوخة", pkgBarcode: "", unitBarcode: "" },
            { name: "خبز توست", sku: "sk-0061", unit: "G", packageSize: 0.6, oldPackageSizes: [1], secondOp: "/", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "بندق", sku: "sk-0062", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "بندق خلطة ام علي مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "جوز هند", sku: "sk-0063", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "جوز هند خلطة ام علي مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "كاجو", sku: "sk-0065", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "كاجو خلطة ام علي مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "لوز", sku: "sk-0064", unit: "G", packageSize: 1.0, secondOp: "/", secondVal: 1, isFixed: false, filter: "لوز خلطة ام علي مكسرات", pkgBarcode: "", unitBarcode: "" },
            { name: "جزر", sku: "sk-0037", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "مجمد جزر", pkgBarcode: "", unitBarcode: "" },
            { name: "كرفس", sku: "sk-0075", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "كرفس مجمد", pkgBarcode: "", unitBarcode: "" },
                        { name: "مياه معدنية", sku: "sk-0079", unit: "PC", packageSize: 12.0, secondOp: "*", secondVal: 1, isFixed: false, category: "water", note: "صندوق = 12 حبة", filter: "مياه معدنية", pkgBarcode: "", unitBarcode: "" },
            { name: "ماتركس كولا", sku: "sk-0080", unit: "PC", packageSize: 24.0, secondOp: "*", secondVal: 1, isFixed: false, category: "matrix", note: "صندوق = 24 حبة — أول 3 خلايا للصناديق", filter: "علب ماتركس كولا", pkgBarcode: "", unitBarcode: "" },
                                                                                    { name: "خبز", sku: "sk-0101", unit: "G", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, pkgBarcode: "", unitBarcode: "" },
            { name: "علب بولونيز", sku: "P-0181", unit: "PC", packageSize: 1.0, secondOp: "*", secondVal: 1, isFixed: false, filter: "علب علبة بولونيز", pkgBarcode: "", unitBarcode: "" }
        ];

const sectionStarts = { 0: "🧾 شيت الجرد — الترتيب الرسمي", 72: "🥤 الماتركس والمياه", 74: "📁 خارج الشيت" };

// أسماء الأصناف القديمة (قبل تقصير الأسماء) — يستخدمها app.js تلقائياً كخطة بديلة لقراءة
// أي بيانات محفوظة قديماً (محلياً أو بالسحابة) بمفاتيح الاسم الطويل، بدون ما تضيع
const legacyNames = {
            'sk-0042': "صحن كشري - طبق",
            'p-0123': "صحون الباشميل المنتجة باتش",
            'p-0174': "صحون ام علي المنتجة",
            'p-0163': "علبة مهلبية منتجة",
            'sk-0128': "علبة شوربة",
            'sk-0099': "علبة صوص الكشري كمالة",
            'p-0127': "علبة خبز مقلي منتجة",
            'sk-0047': ["حمص خام", "حمص حب روس", "بصل روس"],
            'sk-0046': "عدس حب خام",
            'sk-0036': "رب بندورة خام من الدره -صلصة",
            'P-0112': "بصل مقلي منتج",
            'sk-0052': "كزبرة مطحون",
            'sk-0072': "حليب مبستر - سائل",
            'sk-0076': "فلفل اسمر - اسود",
            'sk-0074': "دبس رمان",
            'sk-0068': "لبن رايب",
            'sk-0058': "كريمة طبخ",
            'P-0111': "حليب ام علي المطبوخ",
            'sk-0045': "عدس مجروش خام",
            'sk-0073': "بصل خام - بصل حب",
            'sk-0092': ["صحن بشاميل - صحن باشميل", "صحن بشاميل"],
            'sk-0033': "معكرونة كشري خام كوع",
            'sk-0091': "صحن ام علي",
            'sk-0147': "اكياس الطلبات - صغير",
            'sk-0055': "شعيرية خام - شعرية - معكرونة",
            'sk-0056': ["بصل محمر خام", "بصل حريز خام"],
            'sk-0035': "معكرونة قلم خام -قسطل",
            'sk-0060': ["رقائق ام علي خام - بف باستري", "رقائق خام - بف باستري"],
            'sk-0079': "مياه معدنية - ماتركس"
        };

const batchDefaults = {
            'P-0112||بصل منتج': 0.7326,
            'p-0115||صلصة البندورة مطبوخة': 0.06452,
            'p-0105||شعرية مطبوخة': 2.32558,
            'P-0111||حليب المطبوخ': 0.40816,
            'p-0119||خلطة ام علي': 0.90909,
            'p-0128||خلطة مكسرات': 1.22699,
            'p-0129||رقائق مطبوخة': 2,
            'sk-0066||اكياس': 1
        };

// وزن العلبة الفاضية بالغرام (بينطرح من البطاقة بس لما تنكبس «اطرح»). التعديل من البطاقة نفسها بيغلب هالقائمة
const tareDefaults = {
            'sk-0036||علب رب بندورة 4400': [{ name: 'علبة', g: 350 }],
            'sk-0068||لبن': [{ name: 'علبة', g: 225 }],
            'sk-0038||ملح': [{ name: 'علبة كبيرة', g: 350 }, { name: 'علبة صغيرة', g: 50 }],
            'sk-0032||رز خام': [{ name: 'الوعاء', g: 1100 }],
            'P-0112||بصل منتج': [{ name: 'الوعاء', g: 1100 }],
            'sk-0073||بصل حب': [{ name: 'الوعاء', g: 1100 }],
            'sk-0056||بصل ناشف مبروش': [{ name: 'الوعاء', g: 1100 }],
            'sk-0046||عدس حب': [{ name: 'الوعاء', g: 1100 }],
            'sk-0045||عدس مجروش': [{ name: 'الوعاء', g: 1100 }],
            'sk-0047||حمص حب': [{ name: 'الوعاء', g: 1100 }]
        };

// صورة الفروقات: هالأصناف (بالحبة — صحون وتعبئة وماتركس ومياه) بتطلع أول شي، وبعدها باقي المواد
const diffPhotoPriority = ['sk-0042', 'sk-0092', 'p-0123', 'sk-0091', 'p-0174', 'sk-0177', 'p-0163', 'sk-0099', 'sk-0128', 'p-0127', 'p-0124', 'p-0125', 'sk-0080', 'sk-0079'];
// أصناف بتعوّض بعض (الزبون بياخد دقة بدل شطة...) — بيطلع فرقهم الصافي (المجموع) أول الصورة والرسالة
// الصحون والعلب المهمة: بتطلع أول رسالة/صورة الفروقات دايماً بهالترتيب — حتى لو الفرق 0 (عشان يبيّن إنها سليمة)
const diffAlwaysShow = ['sk-0042', 'sk-0091', 'sk-0092', 'p-0174', 'p-0123', 'P-0181', 'p-0163', 'sk-0177', 'sk-0128'];
const diffPairs = [
    { title: 'معكرونة كوع + قلم', skus: ['sk-0033', 'sk-0035'] },
    { title: 'شطة + دقة منتجة', skus: ['p-0124', 'p-0125'] }
];

// المشتريات: صحون فاضية كميتها الكبيرة بالمستودع المركزي — بتطلع آخر الصفحة وبحدودها جاهزة،
// وما بتدخل بقائمة «لازم تشتري» إلا لما تنكبس «شغّلهم» بصفحة المشتريات. min = الحد الأدنى بالحبة، pack = حبات الكرتونة
const centralStockItems = [
            { sku: 'sk-0042', min: 15 * 300, pack: 300 },
            { sku: 'sk-0092', min: 1000, pack: 500 },
            { sku: 'sk-0091', min: 500, pack: 1000 }
        ];

const countSheets = [
            { id: 'koshari', title: '🍛 الكشري', icon: '🍛', items: [
                { n: 'طبق كشري', s: 'sk-0042' },
                { n: 'علبة الشطة والدقة', s: 'sk-0097' },
                { n: 'علبة صوص الكشري كمالة', s: 'sk-0099' },
                { n: 'معكرونة كشري خام', s: 'sk-0033' },
                { n: 'رز خام', s: 'sk-0032' },
                { n: 'رب بندورة خام من الدره', s: 'sk-0036' },
                { n: 'بصل محمر خام', s: 'sk-0056' },
                { n: 'شعيرية خام', s: 'sk-0055' },
                { n: 'حمص خام', s: 'sk-0047' },
                { n: 'عدس حب خام', s: 'sk-0046' },
                { n: 'شطة بودرة', s: 'sk-0053' },
                { n: 'شطة بلدية', s: 'sk-0054' },
                { n: 'كمون مطحون', s: 'sk-0050' },
                { n: 'كزبرة مطحون', s: 'sk-0052' },
                { n: 'ثوم', s: 'sk-0048' },
                { n: 'خل', s: 'sk-0049' },
                { n: 'ملح ليمون', s: 'sk-0051' },
                { n: 'زيت قلي', s: 'sk-0044' },
                { n: 'بصل مقلي', s: 'P-0112' }
            ]},
            { id: 'general', title: '🧂 الجرد العام', icon: '🧂', items: [
                { n: 'كريمة طبخ', s: 'sk-0058' },
                { n: 'ملح', s: 'sk-0038' },
                { n: 'فلفل اسمر', s: 'sk-0076' },
                { n: 'سمن', s: 'sk-0069' },
                { n: 'زبدة', s: 'sk-0059' },
                { n: 'معالق', s: 'sk-0040' },
                { n: 'شوك', s: 'sk-0041' },
                { n: 'اكياس الطلبات - صغير', s: 'sk-0147' },
                { n: 'مياه معدنية', s: 'sk-0079' }
            ]},
            { id: 'pasta', title: '🍝 المعكرونة', icon: '🍝', items: [
                { n: 'لحمة مفرومة', s: 'sk-0071' },
                { n: 'صحن باشميل', s: 'sk-0092' },
                { n: 'معكرونة قلم خام', s: 'sk-0035' },
                { n: 'حليب مبستر', s: 'sk-0072' },
                { n: 'طحين', s: 'sk-0077' },
                { n: 'معكرونة سباغتي خام', s: 'sk-0034' },
                { n: 'بابريكا', s: 'sk-0096' },
                { n: 'زيت زيتون', s: 'sk-0043' },
                { n: 'دبس رمان', s: 'sk-0074' },
                { n: 'كرفس', s: 'sk-0075' },
                { n: 'جزر', s: 'sk-0037' },
                { n: 'صنوبر', s: 'sk-0067' },
                { n: 'سماق', s: 'sk-0070' },
                { n: 'علبة شوربة', s: 'sk-0128' },
                { n: 'عدس مجروش خام', s: 'sk-0045' },
                { n: 'ماجي', s: 'sk-0078' },
                { n: 'فلفل ابيض', s: 'sk-0103' },
                { n: 'خبز', s: 'sk-0101' },
                { n: 'بصل خام', s: 'sk-0073' }
            ]},
            { id: 'desserts', title: '🍮 الحلويات', icon: '🍮', items: [
                { n: 'خلطة ام علي', s: 'P-0119' },
                { n: 'خلطة المكسرات', s: 'P-0128' },
                { n: 'رقائق مطبوخة', s: 'P-0129' },
                { n: 'رقائق ام علي خام', s: 'sk-0060' },
                { n: 'خبز توست', s: 'sk-0061' },
                { n: 'بندق', s: 'sk-0062' },
                { n: 'لوز', s: 'sk-0064' },
                { n: 'كاجو', s: 'sk-0065' },
                { n: 'جوز هند', s: 'sk-0063' },
                { n: 'صحن ام علي', s: 'sk-0091' },
                { n: 'نشا', s: 'sk-0143' },
                { n: 'فستق حلبي', s: 'sk-0066' },
                { n: 'فانيلا', s: 'sk-0142' },
                { n: 'علبة مهلبية', s: 'sk-0177' },
                { n: 'حليب بودرة', s: 'sk-0057' },
                { n: 'سكر', s: 'sk-0039' }
            ]},
            { id: 'production', title: '🏭 الإنتاج الأسبوعي', icon: '🏭', items: [
                { n: 'بصل مقلي', s: 'P-0112' },
                { n: 'صلصة البندورة للكشري', s: 'P-0115' },
                { n: 'شعرية مطبوخة', s: 'P-0105' },
                { n: 'علب بولونيز', s: 'P-0181' },
                { n: 'صحون الباشميل المنتجة', s: 'P-0123' },
                { n: 'صحون ام علي المنتجة', s: 'P-0174' },
                { n: 'علبة شطة منتجة', s: 'P-0124' },
                { n: 'علبة دقة منتجة', s: 'P-0125' },
                { n: 'علبة مهلبية منتجة', s: 'P-0163' },
                { n: 'علبة خبز مقلي منتجة', s: 'P-0127' },
                { n: 'حليب ام علي المطبوخ', s: 'P-0111' }
            ]},
            { id: 'drinks', title: '🥤 المشروبات', icon: '🥤', items: [
                { n: 'ماتركس كولا', s: 'sk-0080' },
                { n: 'مياه معدنية', s: 'sk-0079' }
            ]}
        ];