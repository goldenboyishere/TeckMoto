/* صفحهٔ سبد خرید و ثبت سفارش */
document.addEventListener('DOMContentLoaded', () => {
  const { $, $$, faNum, fmtPrice, esc, Cart, Store, toast, getCategory } = window.App;
  const root = $('#cart-root');

  function render() {
    const rows = Cart.detailed();
    if (!rows.length) {
      root.innerHTML = `<div class="empty" style="margin:36px 0"><span class="ico">🛒</span><h3>سبد خرید شما خالی است</h3>
        <p class="muted" style="margin-bottom:16px">محصولات موردنظرتان را به سبد اضافه کنید.</p>
        <a class="btn btn-primary" href="products.html">مشاهدهٔ محصولات</a></div>`;
      return;
    }
    const t = Cart.totals();
    const saved = Store.get('customer', {});
    const missing = Math.max(0, FREE_SHIPPING_FROM - (t.subtotal - t.discount));

    root.innerHTML = `
    <div class="cart-wrap">
      <div>
        <div class="panel">
          <h2>کالاهای انتخابی (${faNum(Cart.count())} عدد)</h2>
          ${rows.map(({ product: p, qty }) => `
            <div class="cart-row" data-id="${p.id}">
              <a class="cart-thumb cat-${p.cat}" href="product.html?id=${p.id}">${getCategory(p.cat).icon}</a>
              <div>
                <h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3>
                <small dir="ltr">${esc(p.brand)}</small><br>
                <small>قیمت واحد: ${fmtPrice(p.price)}</small>
              </div>
              <div class="row-end">
                <div class="qty">
                  <button data-act="minus" aria-label="کاهش">−</button>
                  <span>${faNum(qty)}</span>
                  <button data-act="plus" aria-label="افزایش" ${qty >= p.stock ? 'disabled' : ''}>+</button>
                </div>
                <strong>${fmtPrice(p.price * qty)}</strong>
                <button class="link-danger" data-act="remove">حذف</button>
              </div>
            </div>`).join('')}
          <button class="link-danger" id="clear" style="margin-top:10px">خالی کردن سبد</button>
        </div>

        <form class="panel" id="checkout" style="margin-top:20px" novalidate>
          <h2>اطلاعات تحویل</h2>
          <div class="form-grid">
            <div class="form-group"><label for="c-name">نام و نام خانوادگی</label>
              <input class="field" id="c-name" name="name" autocomplete="name" value="${esc(saved.name || '')}" required><span class="err"></span></div>
            <div class="form-group"><label for="c-phone">شمارهٔ موبایل</label>
              <input class="field ltr" id="c-phone" name="phone" inputmode="numeric" placeholder="09123456789" autocomplete="tel" value="${esc(saved.phone || '')}" required><span class="err"></span></div>
            <div class="form-group"><label for="c-city">شهر</label>
              <input class="field" id="c-city" name="city" autocomplete="address-level2" value="${esc(saved.city || '')}" required><span class="err"></span></div>
            <div class="form-group"><label for="c-zip">کد پستی</label>
              <input class="field ltr" id="c-zip" name="zip" inputmode="numeric" maxlength="10" placeholder="۱۰ رقم" value="${esc(saved.zip || '')}" required><span class="err"></span></div>
            <div class="form-group full"><label for="c-addr">آدرس کامل</label>
              <textarea class="field" id="c-addr" name="address" autocomplete="street-address" required>${esc(saved.address || '')}</textarea><span class="err"></span></div>
            <div class="form-group full"><label for="c-note">توضیحات سفارش (اختیاری)</label>
              <input class="field" id="c-note" name="note"></div>
          </div>
          <label class="check" style="margin-top:12px"><input type="checkbox" id="c-remember" checked> اطلاعات من برای دفعات بعد ذخیره شود</label>
          <p class="muted" style="font-size:13px;margin-top:10px">پرداخت به‌صورت «پرداخت در محل» انجام می‌شود. (برای اتصال درگاه پرداخت، راهنمای README را ببینید.)</p>
          <button class="btn btn-primary btn-lg btn-block" style="margin-top:14px" type="submit">ثبت نهایی سفارش</button>
        </form>
      </div>

      <aside class="panel" style="position:sticky;top:90px">
        <h2>خلاصهٔ سفارش</h2>
        ${missing > 0 ? `<div class="ship-note">با ${fmtPrice(missing)} خرید بیشتر، ارسال رایگان می‌شود 🚚</div>` : `<div class="ship-note">🎉 ارسال این سفارش رایگان است</div>`}
        <div class="sum-line"><span>جمع کالاها</span><span>${fmtPrice(t.subtotal)}</span></div>
        ${t.discount ? `<div class="sum-line"><span>تخفیف (${esc(t.code)} — ${faNum(t.pct)}٪)</span><span class="disc">− ${fmtPrice(t.discount)}</span></div>` : ''}
        <div class="sum-line"><span>هزینهٔ ارسال</span><span>${t.shipping ? fmtPrice(t.shipping) : 'رایگان'}</span></div>
        <div class="sum-line total"><span>قابل پرداخت</span><span>${fmtPrice(t.total)}</span></div>
        <div class="coupon">
          <input class="field" id="coupon" placeholder="کد تخفیف" value="${esc(Store.get('coupon', '') || '')}" aria-label="کد تخفیف">
          <button class="btn btn-dark" id="apply" type="button">اعمال</button>
        </div>
        <p class="muted" style="font-size:12.5px">کد نمونه: <b dir="ltr">MOTO10</b></p>
      </aside>
    </div>`;
    bind();
  }

  function bind() {
    $$('.cart-row').forEach(row => {
      const id = Number(row.dataset.id);
      row.addEventListener('click', e => {
        const act = e.target.dataset.act;
        if (!act) return;
        const item = Cart.items().find(i => i.id === id);
        if (act === 'plus') Cart.setQty(id, item.qty + 1);
        if (act === 'minus') Cart.setQty(id, item.qty - 1);
        if (act === 'remove') Cart.remove(id);
        render();
      });
    });
    $('#clear').addEventListener('click', () => { if (confirm('همهٔ کالاها از سبد حذف شوند؟')) { Cart.clear(); render(); } });

    $('#apply').addEventListener('click', () => {
      const code = $('#coupon').value.trim().toUpperCase();
      if (!code) { Store.remove('coupon'); render(); return; }
      if (COUPONS[code]) { Store.set('coupon', code); toast('کد تخفیف اعمال شد', 'success'); }
      else { Store.remove('coupon'); toast('کد تخفیف معتبر نیست', 'error'); }
      render();
    });

    $('#checkout').addEventListener('submit', submitOrder);
  }

  /* اعداد فارسی/عربی را به لاتین تبدیل می‌کند */
  const toLatin = s => String(s)
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  function submitOrder(e) {
    e.preventDefault();
    const f = e.target;
    const data = {
      name: f.name.value.trim(),
      phone: toLatin(f.phone.value.trim()),
      city: f.city.value.trim(),
      zip: toLatin(f.zip.value.trim()),
      address: f.address.value.trim(),
      note: f.note.value.trim()
    };
    const rules = {
      name: v => v.length >= 3 || 'نام و نام خانوادگی را وارد کنید',
      phone: v => /^09\d{9}$/.test(v) || 'شمارهٔ موبایل معتبر نیست (مثال: 09123456789)',
      city: v => v.length >= 2 || 'شهر را وارد کنید',
      zip: v => /^\d{10}$/.test(v) || 'کد پستی باید ۱۰ رقم باشد',
      address: v => v.length >= 10 || 'آدرس را کامل‌تر بنویسید'
    };
    let ok = true;
    Object.keys(rules).forEach(k => {
      const input = f[k];
      const res = rules[k](data[k]);
      const err = input.parentElement.querySelector('.err');
      input.classList.toggle('invalid', res !== true);
      err.textContent = res === true ? '' : res;
      if (res !== true && ok) { input.focus(); ok = false; }
    });
    if (!ok) return;

    const t = Cart.totals();
    const code = 'MP-' + Date.now().toString(36).toUpperCase().slice(-6);
    const order = {
      code,
      date: new Date().toISOString(),
      status: 'در حال بررسی',
      customer: data,
      items: Cart.detailed().map(({ product: p, qty }) => ({ id: p.id, name: p.name, price: p.price, qty })),
      totals: t
    };
    const orders = Store.get('orders', []);
    orders.unshift(order);
    Store.set('orders', orders);
    Store.set('customer', $('#c-remember').checked ? data : {});
    Cart.clear();
    Store.remove('coupon');

    root.innerHTML = `<div class="success-box">
      <span class="ico">✅</span>
      <h1>سفارش شما ثبت شد</h1>
      <p class="muted">از خرید شما سپاسگزاریم. کارشناسان ما به‌زودی با شما تماس می‌گیرند.</p>
      <div class="code-pill">${code}</div>
      <p class="muted">مبلغ قابل پرداخت: <b>${fmtPrice(t.total)}</b></p>
      <div style="margin-top:20px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="account.html#orders">مشاهدهٔ سفارش‌های من</a>
        <a class="btn btn-ghost" href="products.html">ادامهٔ خرید</a>
      </div></div>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  render();
});
