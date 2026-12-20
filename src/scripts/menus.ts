import '@hamur/ui-web/menu';

type MenuAlign = 'start' | 'center' | 'end';

interface MenuPositionerElement extends HTMLElement {
  align?: MenuAlign;
  side?: 'top' | 'right' | 'bottom' | 'left' | 'inline-start' | 'inline-end';
  sideOffset?: number;
  collisionPadding?: number;
}

function parseMenuAlign(raw: string | undefined) {
  if (raw === 'start' || raw === 'center' || raw === 'end') {
    return raw satisfies MenuAlign;
  }

  return 'end' satisfies MenuAlign;
}

function initMenus() {
  const positioners = document.querySelectorAll<MenuPositionerElement>(
    'hamur-menu-positioner[data-menu-align]',
  );

  for (const positioner of positioners) {
    positioner.align = parseMenuAlign(positioner.dataset.menuAlign);

    positioner.side = 'bottom';

    positioner.sideOffset = 8;

    positioner.collisionPadding = 12;
  }
}

initMenus();
