const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const tabList = document.querySelector('[role="tablist"]');
const copyStatus = document.querySelector('#copy-status');
const copyTimers = new WeakMap();

function panelFor(tab) {
  return document.getElementById(tab.getAttribute('aria-controls'));
}

function selectTab(selectedTab) {
  for (const tab of tabs) {
    const selected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panelFor(tab).hidden = !selected;
  }
}

if (tabList) tabList.hidden = false;
for (const tab of tabs) {
  tab.addEventListener('click', () => selectTab(tab));
}

tabList?.addEventListener('keydown', (event) => {
  const index = tabs.indexOf(event.target);
  if (index === -1) return;

  let next;
  switch (event.key) {
    case 'ArrowRight':
      next = (index + 1) % tabs.length;
      break;
    case 'ArrowLeft':
      next = (index + tabs.length - 1) % tabs.length;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = tabs.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  selectTab(tabs[next]);
  tabs[next].focus();
});

function currentSource() {
  const panel = panelFor(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true'));
  return Array.from(panel.querySelectorAll('.source code'), (line) => line.textContent).join('\n') + '\n';
}

async function writeClipboard(text) {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Some local previews block the Clipboard API.
    }
  }

  const previousFocus = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.className = 'sr-only';
  document.body.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const target = button.dataset.copy;
    const text = target === 'example' ? currentSource() : document.getElementById(target).textContent;
    const label = button.querySelector('.copy-label');
    let message;

    try {
      await writeClipboard(text);
      message = 'Copied';
    } catch {
      message = 'Copy failed';
    }

    clearTimeout(copyTimers.get(button));
    label.textContent = message;
    copyStatus.textContent = message;
    copyTimers.set(button, setTimeout(() => {
      label.textContent = 'Copy';
      if (copyStatus.textContent === message) copyStatus.textContent = '';
    }, 1800));
  });
}
