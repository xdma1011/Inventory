// الثيم: نهاري / ليلي — مشترك بين كل الصفحات. الاختيار بينحفظ على الجهاز.
// أي كبسة عليها class="theme-toggle" بتبدّل الثيم، ونصها بيتحدّث من هون.
(function () {
    const KEY = 'darkMode_v1';
    const saved = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
    function apply(dark) {
        document.body.classList.toggle('dark', dark);
        document.querySelectorAll('.theme-toggle').forEach(b => {
            b.textContent = dark ? '☀️ نهاري' : '🌙 ليلي';
            b.title = dark ? 'حوّل للثيم النهاري' : 'حوّل للثيم الليلي';
        });
    }
    window.toggleDarkMode = function () {
        const dark = !document.body.classList.contains('dark');
        try { localStorage.setItem(KEY, dark ? '1' : '0'); } catch (e) {}
        apply(dark);
    };
    apply(saved()); // قبل ما تنرسم الصفحة، عشان ما تومض بيضا
    document.addEventListener('DOMContentLoaded', () => apply(saved()));
    document.addEventListener('click', e => { if (e.target.closest('.theme-toggle')) window.toggleDarkMode(); });
    window.addEventListener('storage', e => { if (e.key === KEY) apply(saved()); }); // صفحة ثانية مفتوحة
})();
