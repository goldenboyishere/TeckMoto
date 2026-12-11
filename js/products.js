/* صفحهٔ لیست محصولات: جستجو، فیلتر، مرتب‌سازی */
document.addEventListener('DOMContentLoaded', () => {
  const { $, faNum, esc, param, productCard, discountPct } = window.App;

  const state = {
    q: (param('q') || '').trim(),
    cat: param('cat') || '',
    brands: param('brand') ? [param('brand')] : [],
    min: '', max: '',
    stock: false, sale: false,
    sort: param('sort') || 'popular'
  };

  /* ---- ساخت فیلترها ---- */
  function renderFilters() {
    $('#f-cats').innerHTML =
      `<label class="check"><input type="radio" name="cat" value="" ${!state.cat ? 'checked' : ''}> همه <em>${faNum(PRODUCTS.length)}</em></label>` +
      CATEGORIES.map(c => {
        const n = PRODUCTS.filter(p => p.cat === c.id).length;
        return `<label class="check"><input type="radio" name="cat" value="${c.id}" ${state.cat === c.id ? 'checked' : ''}> ${c.name} <em>${faNum(n)}</em></label>`;
      }).join('');

    $('#f-brands').innerHTML = BRANDS.map(b => {
      const n = PRODUCTS.filter(p => p.brand === b).length;
      return `<label class="check"><input type="checkbox" name="brand" value="${esc(b)}" ${state.brands.includes(b) ? 'checked' : ''}> <span dir="ltr">${esc(b)}</span> <em>${faNum(n)}</em></label>`;
    }).join('');

    $('#sort').value = state.sort;
  }

  /* ---- اعمال فیلتر و مرتب‌سازی ---- */
  function filtered() {
    const q = state.q.toLowerCase();
    let list = PRODUCTS.filter(p => {
      if (state.cat && p.cat !== state.cat) return false;
      if (state.brands.length && !state.brands.includes(p.brand)) return false;
      if (state.min !== '' && p.price < Number(state.min)) return false;
      if (state.max !== '' && p.price > Number(state.max)) return false;
      if (state.stock && p.stock <= 0) return false;
      if (state.sale && !p.oldPrice) return false;
      if (q) {
        const hay = [p.name, p.brand, p.desc, ...p.fits, CATEGORIES.find(c => c.id === p.cat).name].join(' ').toLowerCase();
        if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
    const sorters = {
      popular: (a, b) => b.reviews - a.reviews,
      new: (a, b) => b.id - a.id,
      cheap: (a, b) => a.price - b.price,
      expensive: (a, b) => b.price - a.price,
      discount: (a, b) => discountPct(b) - discountPct(a),
      rating: (a, b) => b.rating - a.rating
    };
    return list.sort(sorters[state.sort] || sorters.popular);
  }

  function render() {
    const list = filtered();
    const cat = CATEGORIES.find(c => c.id === state.cat);
    $('#page-title').textContent = state.q ? `نتایج جستجو برای «${state.q}»` : (cat ? cat.name : 'همهٔ محصولات');
    document.title = $('#page-title').textContent + ' | موتوپارت';
    $('#result-count').textContent = `${faNum(list.length)} محصول`;
    $('#list').innerHTML = list.length ? list.map(productCard).join('') : '';
    if (!list.length) {
      $('#list').outerHTML = `<div class="empty" id="list"><span class="ico">🔍</span><h3>محصولی پیدا نشد</h3><p class="muted">فیلترها را تغییر دهید یا عبارت دیگری را جستجو کنید.</p></div>`;
    } else if ($('#list').classList.contains('empty')) {
      $('#list').className = 'grid';
    }
  }

  /* ---- رویدادها ---- */
  $('#filters').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'cat') state.cat = t.value;
    if (t.name === 'brand') {
      state.brands = Array.from(document.querySelectorAll('input[name="brand"]:checked')).map(i => i.value);
    }
    if (t.id === 'f-stock') state.stock = t.checked;
    if (t.id === 'f-sale') state.sale = t.checked;
    render();
  });
  ['f-min', 'f-max'].forEach(id => $('#' + id).addEventListener('input', e => {
    state[id === 'f-min' ? 'min' : 'max'] = e.target.value;
    render();
  }));
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
  $('#filter-toggle').addEventListener('click', () => $('#filters').classList.toggle('open'));
  $('#f-reset').addEventListener('click', () => {
    Object.assign(state, { q: '', cat: '', brands: [], min: '', max: '', stock: false, sale: false });
    $('#f-min').value = ''; $('#f-max').value = '';
    $('#f-stock').checked = false; $('#f-sale').checked = false;
    renderFilters(); render();
    history.replaceState(null, '', 'products.html');
  });

  renderFilters();
  render();
});
