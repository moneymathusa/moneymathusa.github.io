import { CALCS, readValues, parseNum, showNum, usd } from './calcs.js';

const form = document.querySelector('form[data-calc]');
if (form) {
  const C = CALCS[form.dataset.calc], fields = C.fields(form.dataset.state ? { state: form.dataset.state } : {});
  const out = document.getElementById('result'), say = document.getElementById('say');
  let timer;
  const update = () => {
    const v = readValues(fields, (id) => form.elements[id]?.value);
    out.innerHTML = C.render(v, C.compute(v));
    clearTimeout(timer);
    timer = setTimeout(() => { const b = out.querySelector('.big'); say.textContent = `${b.dataset.say}: ${b.textContent}`; }, 900);
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update();
    // On a phone the result is below the form, so bring it into view.
    if (out.getBoundingClientRect().top > innerHeight * .6) out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  form.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.inputMode === 'decimal' && t.value.trim()) { t.value = showNum(parseNum(t.value)); }
  });
  update();

  // Chart: show the values under the pointer.
  const move = (e) => {
    const fig = e.target.closest?.('.chart');
    if (!fig) return;
    const d = JSON.parse(fig.dataset.chart), svg = fig.querySelector('svg'), box = svg.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width * d.W, n = d.x.length;
    const i = Math.max(0, Math.min(n - 1, Math.round((x - d.L) / (d.W - d.L - d.R) * (n - 1)))), px = d.L + (d.W - d.L - d.R) * (n > 1 ? i / (n - 1) : 0);
    fig.querySelector('.hover').innerHTML = `<line x1="${px}" x2="${px}" y1="14" y2="224"/>` + d.y.map((y, k) => `<circle class="p${k + 1}" cx="${px}" cy="${y[i]}" r="5"/>`).join('');
    const tip = fig.querySelector('.tip');
    tip.innerHTML = `<b>${d.n} ${d.x[i]}</b>` + d.s.map(([name, v], k) => `<span><i class="k${k + 1}"></i>${name} ${usd(v[i])}</span>`).join('');
    tip.hidden = false;
    tip.style.left = Math.min(Math.max(px / d.W * box.width - tip.offsetWidth / 2, 0), box.width - tip.offsetWidth) + 'px';
  };
  const hide = () => out.querySelectorAll('.chart').forEach((f) => { f.querySelector('.hover').innerHTML = ''; f.querySelector('.tip').hidden = true; });
  out.addEventListener('pointermove', move);
  out.addEventListener('pointerdown', move);
  out.addEventListener('pointerleave', hide);
}

// "Choose your state" menus
document.querySelectorAll('select[data-go]').forEach((s) => s.addEventListener('change', () => { if (s.value) location.href = s.value; }));
document.querySelectorAll('form[data-goform]').forEach((f) => f.addEventListener('submit', (e) => { const v = f.querySelector('select').value; if (v) { e.preventDefault(); location.href = v; } }));
