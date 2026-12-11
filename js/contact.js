/* فرم تماس: پیام‌ها در مرورگر ذخیره می‌شوند */
document.addEventListener('DOMContentLoaded', () => {
  const { $, Store, toast } = window.App;
  const form = $('#contact-form');
  const toLatin = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = {
      name: form.name.value.trim(),
      phone: toLatin(form.phone.value.trim()),
      bike: form.bike.value.trim(),
      message: form.message.value.trim()
    };
    const rules = {
      name: v => v.length >= 2 || 'نام را وارد کنید',
      phone: v => /^09\d{9}$/.test(v) || 'شمارهٔ موبایل معتبر نیست',
      message: v => v.length >= 5 || 'پیام خود را بنویسید'
    };
    let ok = true;
    Object.keys(rules).forEach(k => {
      const input = form[k];
      const res = rules[k](data[k]);
      input.classList.toggle('invalid', res !== true);
      input.parentElement.querySelector('.err').textContent = res === true ? '' : res;
      if (res !== true && ok) { input.focus(); ok = false; }
    });
    if (!ok) return;

    const messages = Store.get('messages', []);
    messages.unshift({ ...data, date: new Date().toISOString() });
    Store.set('messages', messages);
    form.reset();
    toast('پیام شما ثبت شد. به‌زودی تماس می‌گیریم.', 'success');
  });
});
