const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.primary-nav');

function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
  navigation.classList.remove('is-open');
}

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
  navigation.classList.toggle('is-open', !isOpen);
});

navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});
window.matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);

const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = [...document.querySelectorAll('[role="tabpanel"]')];

function activateTab(tab, focus = false) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  });
  panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== tab.dataset.guide;
  });
  if (focus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex !== undefined) {
      event.preventDefault();
      activateTab(tabs[nextIndex], true);
    }
  });
});

const form = document.querySelector('#brief-form');
const result = document.querySelector('#brief-result');
const output = document.querySelector('#brief-output');
const status = document.querySelector('#result-status');
const storageKey = 'vacaycious-trip-brief-v1';

function getBriefData() {
  const data = new FormData(form);
  return {
    destination: String(data.get('destination') || '').trim(),
    when: String(data.get('when') || '').trim(),
    travellers: String(data.get('travellers') || '').trim(),
    styles: data.getAll('style').map(String),
    details: String(data.get('details') || '').trim()
  };
}

function saveDraft() {
  try { localStorage.setItem(storageKey, JSON.stringify(getBriefData())); } catch (_) { /* Storage may be unavailable. */ }
}

function restoreDraft() {
  let draft;
  try { draft = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (_) { return; }
  if (!draft || typeof draft !== 'object') return;
  for (const field of ['destination', 'when', 'travellers', 'details']) {
    if (typeof draft[field] === 'string') form.elements[field].value = draft[field];
  }
  if (Array.isArray(draft.styles)) {
    form.querySelectorAll('input[name="style"]').forEach((checkbox) => {
      checkbox.checked = draft.styles.includes(checkbox.value);
    });
  }
}

function formatBrief(data) {
  return [
    'VACAYCIOUS / TRIP BRIEF',
    '',
    `Where: ${data.destination}`,
    `When: ${data.when || 'Still deciding'}`,
    `Travellers: ${data.travellers || 'Still deciding'}`,
    `Travel style: ${data.styles.length ? data.styles.join(', ') : 'Open to ideas'}`,
    '',
    'What would make this trip yours?',
    data.details || 'To be explored.',
    '',
    'Know more. Go well.'
  ].join('\n');
}

form.addEventListener('input', saveDraft);
form.addEventListener('change', saveDraft);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  output.textContent = formatBrief(getBriefData());
  result.hidden = false;
  status.textContent = '';
  saveDraft();
  result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
});

document.querySelector('#copy-brief').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    status.textContent = 'Copied. Your brief is ready to share.';
  } catch (_) {
    status.textContent = 'Copy is unavailable here. You can select the brief above or download it.';
  }
});

document.querySelector('#download-brief').addEventListener('click', () => {
  const file = new Blob([output.textContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'vacaycious-trip-brief.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Downloaded your trip brief.';
});

restoreDraft();
document.querySelector('#year').textContent = new Date().getFullYear();
