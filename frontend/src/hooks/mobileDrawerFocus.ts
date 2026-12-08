const focusSelector = 'a[href], area[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"], summary';
const isVisible = (element: HTMLElement) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';

function focusableElements(drawer: HTMLElement): HTMLElement[] {
  return Array.from(drawer.querySelectorAll<HTMLElement>(focusSelector))
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert], [aria-hidden="true"]') && isVisible(el))
    .sort((a, b) => (a.tabIndex || Number.MAX_SAFE_INTEGER) - (b.tabIndex || Number.MAX_SAFE_INTEGER));
}

// Activate only while the mobile drawer is open. No changes to desktop navigation.
export function activateMobileDrawer(drawer: HTMLElement, _opener: HTMLButtonElement, close: () => void): () => void {
  const background: HTMLElement[] = [];
  // Inert every branch outside the drawer, including the global theme and notification controls.
  // The pointer-dismiss backdrop is deliberately exempt; it is removed from the tab order in JSX.
  for (let branch: HTMLElement | null = drawer; branch && branch !== document.body; branch = branch.parentElement) {
    const parent: HTMLElement | null = branch.parentElement;
    if (!parent) break;
    for (const sibling of Array.from(parent.children)) {
      if (!(sibling instanceof HTMLElement) || sibling === branch || sibling.inert) continue;
      if (branch === drawer && sibling.matches('.nav-overlay, .cq-mobile-overlay')) continue;
      sibling.inert = true;
      background.push(sibling);
    }
  }
  const focusFirst = () => (focusableElements(drawer)[0] ?? drawer).focus();
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusableElements(drawer);
    const first = items[0], last = items[items.length - 1];
    const active = document.activeElement;
    if (!first || !last) {
      event.preventDefault();
      drawer.focus();
    } else if (!items.some(item => item === active) || (event.shiftKey ? active === first : active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  };
  const onFocusIn = (event: FocusEvent) => {
    if (event.target instanceof Node && !drawer.contains(event.target)) focusFirst();
  };
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('focusin', onFocusIn, true);
  focusFirst();

  return () => {
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('focusin', onFocusIn, true);
    for (const element of background) element.inert = false;
    // Focus restoration belongs to the hook after the closed DOM commit.
  };
}

// Do not steal focus after navigation, resizing or intentional interaction.
export function restoreMobileDrawerFocus(drawer: HTMLElement, opener: HTMLButtonElement): void {
  if (!opener.isConnected || !isVisible(opener) || opener.disabled || opener.closest('[inert], [aria-hidden="true"]')) return;
  const active = document.activeElement;
  if (active === opener) return;
  if (active && active !== document.body && active !== document.documentElement && !drawer.contains(active)) return;
  opener.focus({ preventScroll: true });
}
