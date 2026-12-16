// Shared on every page: callback dialog, "Any questions?" slide (types the number, then tilts one degree).

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- callback form ----------
const dialog = document.getElementById('callback');

function wireForm(root) {
  const form = root.querySelector('[data-cb-form]');
  const done = root.querySelector('.done');
  const status = root.querySelector('.status');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    data.page = location.pathname;
    status.className = 'status';
    if (!data.name?.trim()) { status.textContent = 'Please add your name.'; status.classList.add('err'); form.name.focus(); return; }
    if ((data.phone || '').replace(/\D/g, '').length < 7) { status.textContent = 'Please add a phone number we can call.'; status.classList.add('err'); form.phone.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || res.status);
      form.hidden = true;
      done.hidden = false;
    } catch (err) {
      status.innerHTML = 'That didn’t go through. Please call <a href="tel:+14242900157">(424) 290-0157</a> or email <a href="mailto:info@fullcharge.biz">info@fullcharge.biz</a>.';
      status.classList.add('err');
    } finally {
      btn.disabled = false;
    }
  });
}

if (dialog) {
  wireForm(dialog);
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-callback]');
    if (t) {
      e.preventDefault();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else location.href = '/contact/';
    }
    if (e.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // contact page: the same form, inline
  const inline = document.querySelector('[data-inline-callback]');
  if (inline) {
    const cb = dialog.querySelector('.cb').cloneNode(true);
    cb.querySelector('[data-close]')?.remove();
    cb.querySelector('#cb-title')?.removeAttribute('id');
    inline.appendChild(cb);
    wireForm(cb);
  }
}

// ---------- "Any questions?" slide ----------
export async function playSlide(slide) {
  const link = slide.querySelector('[data-type]');
  if (reduceMotion || !link) { slide.classList.add('tilt'); return; }
  const text = link.dataset.type;
  link.textContent = '';
  const caret = document.createElement('i');
  caret.className = 'caret';
  link.after(caret);
  await sleep(700);
  for (let i = 0; i < text.length; i++) {
    link.textContent = text.slice(0, i + 1);
    let d = 70 + Math.random() * 70;
    if (text[i] === ')' || text[i] === ' ' || text[i] === '-') d += 120;
    await sleep(d);
  }
  await sleep(1900);
  caret.remove();
  await sleep(400);
  slide.classList.add('tilt');
}

const slides = document.querySelectorAll('[data-slide]');
if (slides.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting) { io.unobserve(en.target); playSlide(en.target); }
    }
  }, { threshold: 0.55 });
  slides.forEach((s) => io.observe(s));
} else {
  slides.forEach((s) => s.classList.add('tilt'));
}
