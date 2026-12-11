/* صفحهٔ جزئیات محصول */
document.addEventListener('DOMContentLoaded', () => {
  const { $, $$, faNum, esc, param, Cart, Wish, getProduct, getCategory, discountPct, stars, productCard } = window.App;
  const box = $('#detail');
  const p = getProduct(param('id'));

  if (!p) {
    box.innerHTML = `<div class="empty" style="margin:40px 0"><span class="ico">😕</span><h3>محصول موردنظر پیدا نشد</h3>
      <p class="muted" style="margin-bottom:14px">ممکن است این محصول حذف شده باشد.</p><a class="btn btn-primary" href="products.html">بازگشت به محصولات</a></div>`;
    return;
  }

  const cat = getCategory(p.cat);
  const off = discountPct(p);
  document.title = p.name + ' | موتوپارت';
  $('#crumbs').innerHTML += ` / <a href="products.html?cat=${cat.id}">${cat.name}</a> / ${esc(p.name)}`;

  const stockHtml = p.stock <= 0 ? '<span class="stock out">ناموجود</span>'
    : p.stock <= 5 ? `<span class="stock low">تنها ${faNum(p.stock)} عدد در انبار باقی مانده</span>`
    : '<span class="stock in">موجود در انبار</span>';

  box.innerHTML = `
    <div class="pd">
      <div class="pd-media cat-${p.cat}">
        ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
        ${off ? `<span class="off">${faNum(off)}٪ تخفیف</span>` : ''}
        <span class="thumb-icon" aria-hidden="true">${cat.icon}</span>
      </div>
      <div class="pd-info">
        <span class="pd-brand" dir="ltr">${esc(p.brand)}</span>
        <h1>${esc(p.name)}</h1>
        <div class="pd-meta">
          <span><span class="stars">${stars(p.rating)}</span> ${faNum(p.rating.toFixed(1))} (${faNum(p.reviews)} نظر)</span>
          <span>دسته: <a href="products.html?cat=${cat.id}" style="color:var(--accent)">${cat.name}</a></span>
          <span>کد کالا: ${faNum(1000 + p.id)}</span>
        </div>
        <p class="muted" style="margin-top:14px">${esc(p.desc)}</p>

        <div class="pd-price">
          ${p.oldPrice ? `<del>${faNum(p.oldPrice)}</del>` : ''}
          <strong class="price">${faNum(p.price)} <small>تومان</small></strong>
          <div style="margin-top:6px">${stockHtml}</div>
        </div>

        <div class="buy-row">
          <div class="qty" role="group" aria-label="تعداد">
            <button type="button" id="q-minus" aria-label="کاهش">−</button>
            <span id="q-val">1</span>
            <button type="button" id="q-plus" aria-label="افزایش">+</button>
          </div>
          <div class="pd-actions">
            <button class="btn btn-primary btn-lg" id="buy" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'ناموجود' : '🛒 افزودن به سبد خرید'}</button>
            <button class="btn btn-ghost btn-lg" data-wish="${p.id}" aria-label="علاقه‌مندی">♥</button>
          </div>
        </div>
        <ul class="muted" style="margin-top:18px;font-size:13.5px">
          <li>✓ ضمانت اصالت و سلامت فیزیکی کالا</li>
          <li>✓ بازگشت کالا تا ۷ روز</li>
          <li>✓ ارسال رایگان برای خرید بالای ${faNum(FREE_SHIPPING_FROM)} تومان</li>
        </ul>
      </div>
    </div>

    <div class="tabs">
      <div class="tab-nav" role="tablist">
        <button class="active" data-tab="specs" role="tab">مشخصات فنی</button>
        <button data-tab="fits" role="tab">سازگاری با موتورها</button>
        <button data-tab="desc" role="tab">توضیحات</button>
      </div>
      <div class="tab-pane active" id="tab-specs">
        <table class="spec-table"><tbody>
          ${Object.entries(p.specs).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
          <tr><th>برند</th><td dir="ltr" style="text-align:right">${esc(p.brand)}</td></tr>
        </tbody></table>
      </div>
      <div class="tab-pane" id="tab-fits">
        <p class="muted" style="margin-bottom:12px">این قطعه با مدل‌های زیر سازگار است:</p>
        <ul class="fit-list">${p.fits.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <p class="muted" style="margin-top:14px;font-size:13px">برای اطمینان از سازگاری با مدل و سال ساخت موتورتان، با ما تماس بگیرید.</p>
      </div>
      <div class="tab-pane" id="tab-desc"><p>${esc(p.desc)}</p></div>
    </div>`;

  /* تعداد */
  let qty = 1;
  const val = $('#q-val');
  $('#q-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); val.textContent = faNum(qty); });
  $('#q-plus').addEventListener('click', () => { qty = Math.min(p.stock || 1, qty + 1); val.textContent = faNum(qty); });
  val.textContent = faNum(qty);
  const buy = $('#buy');
  if (buy) buy.addEventListener('click', () => Cart.add(p.id, qty));

  /* تب‌ها */
  $$('.tab-nav button').forEach(btn => btn.addEventListener('click', () => {
    $$('.tab-nav button').forEach(b => b.classList.toggle('active', b === btn));
    $$('.tab-pane').forEach(t => t.classList.toggle('active', t.id === 'tab-' + btn.dataset.tab));
  }));

  /* محصولات مرتبط */
  const related = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const more = related.length < 4
    ? related.concat(PRODUCTS.filter(x => x.cat !== p.cat && x.brand === p.brand && x.id !== p.id)).slice(0, 4)
    : related;
  if (more.length) {
    $('#related').innerHTML = more.map(productCard).join('');
    $('#related-wrap').hidden = false;
  }
  window.App.updateBadges();
});
