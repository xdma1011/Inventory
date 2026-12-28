# نظام جرد المطعم

## البنية
```
shared/tokens.css  — الألوان والخط لكل الصفحات (نهاري وليلي) — غيّر اللون هنا فقط
shared/style.css   — التصميم الأساسي
shared/theme.css   — الشكل الحالي لصفحات الجرد (بيغلب style.css)
shared/app.js      — الجدول والحساب والحفظ
shared/app-sync.js — المزامنة والنقل بين الأجهزة وأرشيف الجرودات
shared/app-live.js — كبسة «تحديث»، «خلص الجرد»، وعرض السوبر فايزر (?view=1)
shared/app-sup.js  — جرد السوبر فايزر من رابط المراجعة، وجلبه عند صاحب الجرد (صف «<الفرع>__sup» بالسحابة)، وإظهار الفروقات على رابطه: للكل (supMeta.show) أو برمز (supMeta.code)
shared/supplier-popup.js — مربعات الموردين ونافذة «عندك كذا، اشتري كذا»
shared/pwa.js + sw.js — تنزيله كتطبيق وفتحه بدون نت (ملف جديد بالموقع لازم ينضاف لقائمة FILES بـ sw.js)
shared/app-export.js — خانات الإدخال والباتش وتصدير CSV و Excel
shared/app-diff.js — الفروقات: الجدول والصورة ورسائل الواتساب والأرقام غير المنطقية
shared/app-pad.js — لوحة الأرقام وقفل الخانات والأدوات والأعمدة
shared/app-barcode.js — الباركود والبحث الصوتي
shared/app-cards.js — تبويب البطاقات
shared/theme-toggle.js — كبسة الثيم النهاري/الليلي لكل الصفحات
shared/app-tabs.js — التنقل بين التبويبات
shared/app-shop.js — تبويب المشتريات
gardens/index.html — صفحة فرع الجاردنز
gardens/data.js    — أصناف الجاردنز وشيتاتها (عدّل هنا فقط)
marj/index.html    — صفحة فرع مرج الحمام
marj/data.js       — أصناف مرج الحمام وشيتاتها (عدّل هنا فقط)
```

## لإضافة صنف جديد
افتح `gardens/data.js` أو `marj/data.js` وعدّل `inventoryData` فقط.

## لإضافة فرع جديد
1. انسخ مجلد `gardens/`
2. عدّل `data.js` بأصناف الفرع الجديد
3. عدّل `index.html`: غيّر `BRANCH_ID` و`LS_KEY` و`BRANCH_NAME`
