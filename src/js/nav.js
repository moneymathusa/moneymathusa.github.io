// Top menu: the phone "Menu" button, one dropdown open at a time, and "choose your state" menus.
const menu = document.getElementById('menu'), burger = document.querySelector('.burger');
const drops = [...document.querySelectorAll('.dd')];

burger?.addEventListener('click', () => {
  const open = burger.getAttribute('aria-expanded') !== 'true';
  burger.setAttribute('aria-expanded', open);
  menu.classList.toggle('open', open);
});

drops.forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) drops.forEach((o) => { if (o !== d) o.open = false; });
}));

// Close dropdowns on a click outside or with the Escape key.
document.addEventListener('click', (e) => {
  drops.forEach((d) => { if (d.open && !d.contains(e.target)) d.open = false; });
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const d = drops.find((x) => x.open);
  if (d) { d.open = false; d.querySelector('summary').focus(); }
});

document.querySelectorAll('select[data-go]').forEach((s) => s.addEventListener('change', () => { if (s.value) location.href = s.value; }));
document.querySelectorAll('form[data-goform]').forEach((f) => f.addEventListener('submit', (e) => {
  const v = f.querySelector('select').value;
  if (v) { e.preventDefault(); location.href = v; }
}));
