/* صفحهٔ حساب من: علاقه‌مندی‌ها، سفارش‌ها، پشتیبان‌گیری */
document.addEventListener('DOMContentLoaded', () => {
  const { $, $$, faNum, fmtPrice, esc, Store, Wish, toast, productCard, getProduct } = window.App;

  function renderWishlist() {
    const items = Wish.list().map(getProduct).filter(Boolean);
    $('#wishlist').innerHTML = items.length
      ? `<div class="grid">${items.map(productCard).join('')}</div>`
      : `<div class="empty"><span class="ico">♡</span><h3>لیست علاقه‌مندی‌ها خالی است</h3>
         <p class="muted" style="margin-bottom:14px">روی ♥ کنار هر محصول بزنید تا اینجا ذخیره شود.</p>
         <a class="btn btn-primary" href="products.html">مشاهدهٔ محصولات</a></div>`;
  }

  function renderOrders() {
    const orders = Store.get('orders', []);
    $('#orders').innerHTML = orders.length ? orders.map(o => `
      <div class="order">
        <div class="order-head">
          <span>کد سفارش: <b dir="ltr">${esc(o.code)}</b></span>
          <span>${new Date(o.date).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          <span class="status">${esc(o.status)}</span>
          <span>مبلغ: <b>${fmtPrice(o.totals.total)}</b></span>
        </div>
        <div class="order-body">
          <ul>${o.items.map(i => `<li><span>${esc(i.name)} × ${faNum(i.qty)}</span><span>${fmtPrice(i.price * i.qty)}</span></li>`).join('')}</ul>
          <p class="muted" style="margin-top:10px;font-size:13px">تحویل به: ${esc(o.customer.name)} — ${esc(o.customer.city)}، ${esc(o.customer.address)}</p>
        </div>
      </div>`).join('')
      : `<div class="empty"><span class="ico">📦</span><h3>هنوز سفارشی ثبت نکرده‌اید</h3>
         <a class="btn btn-primary" href="products.html" style="margin-top:12px">شروع خرید</a></div>`;
  }

  /* تب‌ها (با پشتیبانی از #hash) */
  function showTab(name) {
    $$('.tab-nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-pane').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
  }
  $$('.tab-nav button').forEach(b => b.addEventListener('click', () => { showTab(b.dataset.tab); history.replaceState(null, '', '#' + b.dataset.tab); }));
  const hash = location.hash.replace('#', '');
  if (['wishlist', 'orders', 'backup'].includes(hash)) showTab(hash);

  /* کلیک روی قلب در این صفحه، لیست را به‌روز کند */
  document.addEventListener('click', e => { if (e.target.closest('[data-wish]')) setTimeout(renderWishlist, 0); });

  /* پشتیبان‌گیری */
  $('#export').addEventListener('click', () => {
    const dump = { app: 'motopart', version: 1, exportedAt: new Date().toISOString(), data: {} };
    Store.keys.forEach(k => { dump.data[k] = Store.get(k, null); });
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'motopart-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('فایل پشتیبان دانلود شد', 'success');
  });

  $('#import-btn').addEventListener('click', () => $('#import').click());
  $('#import').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const dump = JSON.parse(reader.result);
        if (dump.app !== 'motopart' || typeof dump.data !== 'object') throw new Error('bad');
        Store.keys.forEach(k => { if (dump.data[k] !== null && dump.data[k] !== undefined) Store.set(k, dump.data[k]); });
        toast('اطلاعات با موفقیت بازیابی شد', 'success');
        window.App.updateBadges(); renderWishlist(); renderOrders();
      } catch (err) { toast('فایل پشتیبان معتبر نیست', 'error'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  $('#reset').addEventListener('click', () => {
    if (!confirm('همهٔ اطلاعات (سبد، علاقه‌مندی‌ها و سفارش‌ها) حذف شود؟ این کار قابل بازگشت نیست.')) return;
    Store.keys.forEach(k => Store.remove(k));
    window.App.updateBadges(); renderWishlist(); renderOrders();
    toast('اطلاعات پاک شد');
  });

  renderWishlist();
  renderOrders();
});
