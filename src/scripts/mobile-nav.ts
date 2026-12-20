import '@hamur/ui-web/collapsible';
import '@hamur/ui-web/drawer';

interface DrawerRootElement extends HTMLElement {
  open?: boolean;
  swipeDirection?: 'up' | 'right' | 'down' | 'left';
  onOpenChange?: (open: boolean, details?: { isCanceled?: boolean }) => void;
}

function initMobileNav() {
  const drawer = document.querySelector<DrawerRootElement>('[data-mobile-nav-drawer]');

  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-mobile-nav-trigger]');

  if (drawer === null) {
    return;
  }

  drawer.swipeDirection = 'left';

  const setExpanded = (isOpen: boolean) => {
    for (const trigger of triggers) {
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
  };

  drawer.onOpenChange = (isOpen, details) => {
    if (details?.isCanceled) {
      return;
    }

    if (drawer.open !== isOpen) {
      drawer.open = isOpen;
    }

    setExpanded(isOpen);
  };

  for (const trigger of triggers) {
    trigger.addEventListener('click', () => {
      drawer.open = true;

      setExpanded(true);
    });
  }

  const navLinks = drawer.querySelectorAll<HTMLAnchorElement>('a[href]');

  for (const link of navLinks) {
    link.addEventListener('click', () => {
      drawer.open = false;

      setExpanded(false);
    });
  }

  const desktopQuery = window.matchMedia('(min-width: 1024px)');

  desktopQuery.addEventListener('change', (event) => {
    if (event.matches) {
      drawer.open = false;

      setExpanded(false);
    }
  });
}

initMobileNav();
