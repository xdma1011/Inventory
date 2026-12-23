// مربعات الموردين + نافذة «عندك كذا — اشتري كذا»: مشتركة بين تبويب المشتريات بالفرع وصفحة المشتريات الموحدة
const SUPPLIER_BOXES = [
    { icon: '🏭', name: 'الأهرام', what: 'معالق وعلب', skus: ['sk-0040', 'sk-0097', 'sk-0099'] },
    { icon: '🍽️', name: 'RZ', what: 'صحون أم علي وبشاميل', skus: ['sk-0091', 'sk-0092'] },
    { icon: '🥕', name: 'الخضروات', what: 'جزر وبصل وكرفس', skus: ['sk-0037', 'sk-0073', 'sk-0075'] },
    { icon: '🥜', name: 'الشعب', what: 'مكسرات', skus: ['sk-0062', 'sk-0063', 'sk-0064', 'sk-0065', 'sk-0066', 'sk-0067'] },
    { icon: '🥣', name: 'البرج', what: 'علب شوربة ومهلبية وشوك', skus: ['sk-0177', 'sk-0128', 'sk-0041'] }
];
// 2220 جم → 2.22 كجم
function supplierQty(n, unit) {
    const kg = unit === 'جم' && Math.abs(n) >= 1000;
    return `<bdi dir="ltr">${(kg ? n / 1000 : Math.round(n)).toLocaleString('en-US', { maximumFractionDigits: 3 })}</bdi> ${kg ? 'كجم' : unit}`;
}
// dataOf(box) بترجّع { rows: [{ name, have, buy }] للي لازم ينشرى بس, note: تنبيه, empty: جملة لما ما في شي }، أو null إذا المورد ما إله أصناف بالفرع
function renderSupplierTiles(el, dataOf) {
    const boxes = SUPPLIER_BOXES.map(s => ({ s, d: dataOf(s) })).filter(x => x.d);
    el.innerHTML = boxes.map(({ s, d }) =>
        `<button type="button" class="sup-tile${d.rows.length ? ' buy' : ''}"><span class="em">${s.icon}</span><b>${s.name}</b><small>${s.what}</small><span class="st">${d.rows.length ? `اشتري ${d.rows.length} صنف` : d.empty}</span></button>`).join('');
    el.querySelectorAll('.sup-tile').forEach((b, i) => b.addEventListener('click', () => openSupplierPopup(boxes[i].s, boxes[i].d)));
}
function openSupplierPopup(s, d) {
    let m = document.getElementById('supplierModal');
    if (!m) {
        m = document.createElement('div');
        m.id = 'supplierModal';
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('.sup-close')) closeSupplierPopup(); });
        document.body.appendChild(m);
    }
    m.innerHTML = `<div class="sup-box" role="dialog" aria-modal="true" aria-label="${s.name}">
        <h3>${s.icon} ${s.name}</h3>
        ${d.note ? `<p class="sup-note">⚠️ ${d.note}</p>` : ''}
        ${d.rows.map(r => `<div class="sup-item"><b>${r.name}</b><div><span>عندك</span><span>${r.have}</span></div><div class="get"><span>اشتري</span><span>${r.buy}</span></div></div>`).join('') || `<p class="sup-empty">${d.empty}</p>`}
        <button type="button" class="sup-close">إغلاق</button></div>`;
    m.classList.add('show');
}
function closeSupplierPopup() {
    const m = document.getElementById('supplierModal');
    if (m) m.classList.remove('show');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSupplierPopup(); });
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
.sup-tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
@media (min-width: 700px) { .sup-tiles { grid-template-columns: repeat(5, 1fr); } }
.sup-tile { display: grid; justify-items: start; align-content: start; gap: 2px; padding: 12px 14px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 14px; color: var(--ink); font-family: var(--font); text-align: start; cursor: pointer; }
.sup-tile .em { font-size: 22px; }
.sup-tile b { font-size: 17px; font-weight: 800; }
.sup-tile small { font-size: 12.5px; color: var(--muted); }
.sup-tile .st { margin-top: 4px; font-size: 13.5px; font-weight: 700; color: var(--pos); }
.sup-tile.buy { border-color: var(--neg); }
.sup-tile.buy .st { color: var(--neg); }
#supplierModal { display: none; position: fixed; inset: 0; z-index: 10000; align-items: center; justify-content: center; padding: 12px; background: rgba(16, 21, 18, .6); font-family: var(--font); }
#supplierModal.show { display: flex; }
.sup-box { box-sizing: border-box; width: 100%; max-width: 420px; max-height: 90vh; overflow-y: auto; padding: 18px; border-radius: 20px; background: var(--surface); color: var(--ink); text-align: start; }
.sup-box h3 { margin: 0 0 12px; font-size: 20px; font-weight: 800; }
.sup-note, .sup-empty { margin: 0 0 10px; padding: 10px 12px; border-radius: 10px; font-size: 14px; font-weight: 700; }
.sup-note { background: var(--warn-soft); color: var(--warn); }
.sup-empty { background: var(--surface-2); font-size: 16px; }
.sup-item { margin-bottom: 10px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; }
.sup-item b { display: block; margin-bottom: 4px; font-size: 17px; font-weight: 800; }
.sup-item div { display: flex; justify-content: space-between; gap: 12px; font-size: 16px; line-height: 1.8; color: var(--muted); }
.sup-item .get { font-size: 19px; font-weight: 800; color: var(--neg); }
.sup-close { position: sticky; bottom: 0; width: 100%; min-height: 48px; border: 0; border-radius: 12px; background: var(--primary); color: var(--primary-ink); font: 700 16px var(--font); cursor: pointer; }
` }));
