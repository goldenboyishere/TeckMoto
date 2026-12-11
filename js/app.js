/* ==========================================================
   موتوپارت - منطق مشترک همهٔ صفحات
   ذخیره‌سازی: سبد خرید، علاقه‌مندی‌ها، سفارش‌ها و پیام‌ها
   در localStorage مرورگر نگه‌داری می‌شود (سیو).
   ========================================================== */
(function () {
  'use strict';

  /* ---------- ذخیره‌سازی ---------- */
  const PREFIX = 'motopart_';
  const Store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    },
    remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) {} },
    keys: ['cart', 'wishlist', 'orders', 'messages', 'customer', 'coupon']
  };

  /* ---------- ابزارها ---------- */
  const faNum = n => Number(n).toLocaleString('fa-IR');
  const fmtPrice = n => faNum(n) + ' تومان';
  const esc = s => String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const getProduct = id => PRODUCTS.find(p => p.id === Number(id));
  const getCategory = id => CATEGORIES.find(c => c.id === id);
  const discountPct = p => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const stars = r => {
    const full = Math.round(r);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  };
  const param = name => new URLSearchParams(location.search).get(name);

  /* ---------- پیام کوتاه (Toast) ---------- */
  function toast(message, type) {
    let box = $('#toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toasts';
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  /* ---------- سبد خرید ---------- */
  const Cart = {
    items() { return Store.get('cart', []); },
    save(items) { Store.set('cart', items); updateBadges(); },
    count() { return this.items().reduce((s, i) => s + i.qty, 0); },
    add(id, qty) {
      const p = getProduct(id);
      if (!p || p.stock <= 0) { toast('این محصول فعلاً موجود نیست', 'error'); return false; }
      const items = this.items();
      const row = items.find(i => i.id === p.id);
      const current = row ? row.qty : 0;
      const next = Math.min(current + (qty || 1), p.stock);
      if (next === current) { toast('بیشتر از موجودی انبار نمی‌توانید سفارش دهید', 'error'); return false; }
      if (row) row.qty = next; else items.push({ id: p.id, qty: next });
      this.save(items);
      toast('«' + p.name + '» به سبد خرید اضافه شد', 'success');
      return true;
    },
    setQty(id, qty) {
      const p = getProduct(id);
      let items = this.items();
      qty = Math.max(0, Math.min(qty, p ? p.stock : qty));
      items = qty === 0 ? items.filter(i => i.id !== Number(id)) : items.map(i => i.id === Number(id) ? { id: i.id, qty } : i);
      this.save(items);
    },
    remove(id) { this.save(this.items().filter(i => i.id !== Number(id))); },
    clear() { this.save([]); },
    detailed() {
      return this.items().map(i => ({ product: getProduct(i.id), qty: i.qty })).filter(r => r.product);
    },
    totals() {
      const rows = this.detailed();
      const subtotal = rows.reduce((s, r) => s + r.product.price * r.qty, 0);
      const code = Store.get('coupon', null);
      const pct = code && COUPONS[code] ? COUPONS[code] : 0;
      const discount = Math.round(subtotal * pct / 100);
      const after = subtotal - discount;
      const shipping = rows.length === 0 ? 0 : (after >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST);
      return { subtotal, discount, pct, code: pct ? code : null, shipping, total: after + shipping };
    }
  };

  /* ---------- علاقه‌مندی‌ها ---------- */
  const Wish = {
    list() { return Store.get('wishlist', []); },
    has(id) { return this.list().includes(Number(id)); },
    toggle(id) {
      id = Number(id);
      let list = this.list();
      const on = !list.includes(id);
      list = on ? list.concat(id) : list.filter(x => x !== id);
      Store.set('wishlist', list);
      updateBadges();
      toast(on ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد');
      return on;
    }
  };

  /* ---------- کارت محصول ---------- */
  function productCard(p) {
    const cat = getCategory(p.cat);
    const off = discountPct(p);
    const out = p.stock <= 0;
    return `
    <article class="card${out ? ' is-out' : ''}">
      <a class="card-thumb cat-${p.cat}" href="product.html?id=${p.id}" aria-label="${esc(p.name)}">
        ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
        ${off ? `<span class="off">${faNum(off)}٪</span>` : ''}
        <span class="thumb-icon" aria-hidden="true">${cat.icon}</span>
        ${out ? '<span class="sold-out">ناموجود</span>' : ''}
      </a>
      <button class="wish${Wish.has(p.id) ? ' active' : ''}" data-wish="${p.id}" aria-label="علاقه‌مندی">♥</button>
      <div class="card-body">
        <div class="card-brand">${esc(p.brand)} · ${esc(cat.name)}</div>
        <h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3>
        <div class="rating"><span class="stars">${stars(p.rating)}</span><span>${faNum(p.rating.toFixed(1))} (${faNum(p.reviews)})</span></div>
        <div class="price-row">
          <div>
            ${p.oldPrice ? `<del>${faNum(p.oldPrice)}</del>` : ''}
            <strong class="price">${faNum(p.price)} <small>تومان</small></strong>
          </div>
        </div>
        <button class="btn btn-primary btn-block" data-add="${p.id}" ${out ? 'disabled' : ''}>${out ? 'ناموجود' : 'افزودن به سبد'}</button>
      </div>
    </article>`;
  }

  /* ---------- هدر و فوتر ---------- */
  const NAV = [
    ['index.html', 'خانه'],
    ['products.html', 'محصولات'],
    ['account.html', 'حساب من'],
    ['about.html', 'درباره ما'],
    ['contact.html', 'تماس با ما']
  ];

  function renderLayout() {
    const current = location.pathname.split('/').pop() || 'index.html';
    const header = $('#site-header');
    const footer = $('#site-footer');
    if (header) {
      header.innerHTML = `
      <div class="topbar"><div class="container">
        <span>🚚 ارسال رایگان برای خرید بالای ${faNum(FREE_SHIPPING_FROM)} تومان</span>
        <span>☎ پشتیبانی: ۰۲۱-۰۰۰۰۰۰۰۰</span>
      </div></div>
      <div class="header"><div class="container header-in">
        <button class="burger" id="burger" aria-label="منو" aria-expanded="false">☰</button>
        <a class="logo" href="index.html"><span class="logo-mark">M</span><span>موتو<b>پارت</b></span></a>
        <form class="search" action="products.html" method="get" role="search">
          <input type="search" name="q" placeholder="جستجوی قطعه، برند یا مدل موتور..." aria-label="جستجو">
          <button type="submit" aria-label="جستجو">🔍</button>
        </form>
        <div class="actions">
          <a class="icon-btn" href="account.html#wishlist" aria-label="علاقه‌مندی‌ها">♥<span class="count" data-badge="wish">0</span></a>
          <a class="icon-btn" href="cart.html" aria-label="سبد خرید">🛒<span class="count" data-badge="cart">0</span></a>
        </div>
      </div></div>
      <nav class="nav" id="nav"><div class="container">
        ${NAV.map(([href, label]) => `<a href="${href}"${current === href ? ' class="active"' : ''}>${label}</a>`).join('')}
      </div></nav>`;
      $('#burger').addEventListener('click', e => {
        const open = $('#nav').classList.toggle('open');
        e.currentTarget.setAttribute('aria-expanded', open);
      });
    }
    if (footer) {
      footer.innerHTML = `
      <div class="container footer-grid">
        <div>
          <a class="logo logo-light" href="index.html"><span class="logo-mark">M</span><span>موتو<b>پارت</b></span></a>
          <p class="muted-light">فروشگاه تخصصی لوازم یدکی موتورسیکلت؛ قطعهٔ اصل، قیمت منصفانه و ارسال سریع به سراسر کشور.</p>
        </div>
        <div>
          <h4>دسترسی سریع</h4>
          <ul>${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}<li><a href="cart.html">سبد خرید</a></li></ul>
        </div>
        <div>
          <h4>دسته‌بندی‌ها</h4>
          <ul>${CATEGORIES.slice(0, 6).map(c => `<li><a href="products.html?cat=${c.id}">${c.name}</a></li>`).join('')}</ul>
        </div>
        <div>
          <h4>تماس با ما</h4>
          <ul class="contact-list">
            <li>📍 تهران، خیابان انقلاب، پاساژ موتورسیکلت</li>
            <li>☎ ۰۲۱-۰۰۰۰۰۰۰۰</li>
            <li>✉ info@motopart.example</li>
            <li>🕘 شنبه تا پنجشنبه، ۹ تا ۲۰</li>
          </ul>
        </div>
      </div>
      <div class="copy"><div class="container">© ${new Date().toLocaleDateString('fa-IR', { year: 'numeric' })} موتوپارت — تمامی حقوق محفوظ است.</div></div>`;
    }
    updateBadges();
  }

  function updateBadges() {
    const values = { cart: Cart.count(), wish: Wish.list().length };
    $$('[data-badge]').forEach(el => {
      const n = values[el.dataset.badge] || 0;
      el.textContent = faNum(n);
      el.classList.toggle('on', n > 0);
    });
    $$('[data-wish]').forEach(btn => btn.classList.toggle('active', Wish.has(btn.dataset.wish)));
  }

  /* ---------- رویدادهای سراسری ---------- */
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); Cart.add(add.dataset.add, 1); return; }
    const wish = e.target.closest('[data-wish]');
    if (wish) { e.preventDefault(); Wish.toggle(wish.dataset.wish); }
  });

  window.addEventListener('storage', updateBadges);
  document.addEventListener('DOMContentLoaded', renderLayout);

  window.App = {
    Store, Cart, Wish, toast, productCard, updateBadges,
    faNum, fmtPrice, esc, $, $$, param, getProduct, getCategory, discountPct, stars
  };
})();
