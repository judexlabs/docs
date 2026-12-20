declare namespace astroHTML.JSX {
  interface HamurElementAttributes extends HTMLAttributes {
    align?: 'start' | 'center' | 'end' | undefined | null;
    'align-offset'?: number | string | undefined | null;
    'activate-on-focus'?: boolean | string | undefined | null;
    'close-on-click'?: boolean | string | undefined | null;
    'default-open'?: boolean | string | undefined | null;
    'default-value'?: string | undefined | null;
    disabled?: boolean | string | undefined | null;
    href?: string | undefined | null;
    'keep-mounted'?: boolean | string | undefined | null;
    'loop-focus'?: boolean | string | undefined | null;
    modal?: boolean | string | undefined | null;
    open?: boolean | string | undefined | null;
    orientation?: 'horizontal' | 'vertical' | undefined | null;
    side?: 'top' | 'right' | 'bottom' | 'left' | 'inline-start' | 'inline-end' | undefined | null;
    'side-offset'?: number | string | undefined | null;
    'swipe-direction'?: 'up' | 'right' | 'down' | 'left' | undefined | null;
    value?: string | undefined | null;
  }

  interface IntrinsicElements {
    'hamur-menu': HamurElementAttributes;
    'hamur-menu-trigger': HamurElementAttributes;
    'hamur-menu-positioner': HamurElementAttributes;
    'hamur-menu-popup': HamurElementAttributes;
    'hamur-menu-radio-group': HamurElementAttributes;
    'hamur-menu-radio-item': HamurElementAttributes;
    'hamur-menu-radio-item-indicator': HamurElementAttributes;
    'hamur-menu-link-item': HamurElementAttributes;
    'hamur-menu-item': HamurElementAttributes;

    'hamur-dialog': HamurElementAttributes;
    'hamur-dialog-backdrop': HamurElementAttributes;
    'hamur-dialog-viewport': HamurElementAttributes;
    'hamur-dialog-popup': HamurElementAttributes;
    'hamur-dialog-title': HamurElementAttributes;
    'hamur-dialog-description': HamurElementAttributes;
    'hamur-dialog-close': HamurElementAttributes;
    'hamur-dialog-trigger': HamurElementAttributes;

    'hamur-drawer': HamurElementAttributes;
    'hamur-drawer-backdrop': HamurElementAttributes;
    'hamur-drawer-viewport': HamurElementAttributes;
    'hamur-drawer-popup': HamurElementAttributes;
    'hamur-drawer-content': HamurElementAttributes;
    'hamur-drawer-title': HamurElementAttributes;
    'hamur-drawer-description': HamurElementAttributes;
    'hamur-drawer-close': HamurElementAttributes;
    'hamur-drawer-trigger': HamurElementAttributes;

    'hamur-tabs': HamurElementAttributes;
    'hamur-tabs-list': HamurElementAttributes;
    'hamur-tabs-tab': HamurElementAttributes;
    'hamur-tabs-indicator': HamurElementAttributes;
    'hamur-tabs-panel': HamurElementAttributes;

    'hamur-collapsible': HamurElementAttributes;
    'hamur-collapsible-trigger': HamurElementAttributes;
    'hamur-collapsible-panel': HamurElementAttributes;
  }
}
