/* صفحهٔ اصلی */
document.addEventListener('DOMContentLoaded', () => {
  const { $, productCard, discountPct } = window.App;

  $('#categories').innerHTML = CATEGORIES.map(c => `
    <a class="cat-tile" href="products.html?cat=${c.id}">
      <span class="cat-ico">${c.icon}</span>
      <div><h3>${c.name}</h3><p>${c.desc}</p></div>
    </a>`).join('');

  const offers = PRODUCTS.filter(p => p.oldPrice && p.stock > 0)
    .sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4);
  $('#offers').innerHTML = offers.map(productCard).join('');

  const popular = PRODUCTS.filter(p => p.stock > 0)
    .sort((a, b) => b.reviews - a.reviews).slice(0, 8);
  $('#popular').innerHTML = popular.map(productCard).join('');

  $('#brands').innerHTML = BRANDS.map(b =>
    `<a class="brand-chip" href="products.html?brand=${encodeURIComponent(b)}">${b}</a>`).join('');
});
