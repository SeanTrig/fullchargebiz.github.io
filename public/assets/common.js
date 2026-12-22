// Shared on every page: the "Any questions?" slide (types the number, then tilts one degree).

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
