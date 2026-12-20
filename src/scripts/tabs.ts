import '@hamur/ui-web/tabs';

interface TabsRootElement extends HTMLElement {
  value?: string;
}

interface TabsPartElement extends HTMLElement {
  value?: string;
}

interface TabValueChangeDetail {
  value?: string;
  details?: {
    isCanceled?: boolean;
    reason?: string;
  };
}

function isAutomaticReason(reason: string | undefined) {
  return reason === 'initial' || reason === 'disabled' || reason === 'missing';
}

function initTabs() {
  const roots = document.querySelectorAll<TabsRootElement>('[data-tabs-root]');

  for (const root of roots) {
    const tabs = Array.from(root.querySelectorAll<TabsPartElement>('[data-tab-value]')).filter(
      (tab) => tab.closest('[data-tabs-root]') === root,
    );

    const panels = Array.from(root.querySelectorAll<TabsPartElement>('[data-panel-value]')).filter(
      (panel) => panel.closest('[data-tabs-root]') === root,
    );

    for (const tab of tabs) {
      const tabValue = tab.dataset.tabValue;

      if (tabValue !== undefined) {
        tab.value = tabValue;
      }
    }

    for (const panel of panels) {
      const panelValue = panel.dataset.panelValue;

      if (panelValue !== undefined) {
        panel.value = panelValue;
      }
    }

    const rawDefault = root.dataset.defaultValue;

    const defaultValue =
      rawDefault !== undefined && rawDefault !== '' ? rawDefault : tabs[0]?.dataset.tabValue;

    if (defaultValue !== undefined && defaultValue !== '') {
      root.value = defaultValue;
    }

    root.addEventListener('valuechange', (event) => {
      const detail = (event as CustomEvent<TabValueChangeDetail>).detail;

      if (detail?.details?.isCanceled || isAutomaticReason(detail?.details?.reason)) {
        return;
      }

      if (typeof detail?.value === 'string' && root.value !== detail.value) {
        root.value = detail.value;
      }
    });
  }
}

initTabs();
