import '@hamur/ui-web/dialog';

interface DialogRootElement extends HTMLElement {
  open?: boolean;
  onOpenChange?: (open: boolean, details?: { isCanceled?: boolean }) => void;
}

interface PagefindResultData {
  url: string;
  meta?: {
    title?: string;
    product?: string;
  };
  excerpt?: string;
}

interface PagefindSearchHit {
  id: string;
  data: () => Promise<PagefindResultData>;
}

interface PagefindModule {
  init?: () => Promise<void>;
  search: (query: string) => Promise<{ results: PagefindSearchHit[] }>;
}

const DEBOUNCE_MS = 150;
const MAX_RESULTS = 12;

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  const tag = target.tagName;

  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function normalizeResultUrl(rawUrl: string) {
  const withoutIndex = rawUrl.replace(/\/index\.html(?=$|[?#])/, '');

  const trimmed = withoutIndex.replace(/\/+(?=$|[?#])/, '');

  return trimmed === '' || trimmed.startsWith('?') || trimmed.startsWith('#')
    ? `/${trimmed}`
    : trimmed;
}

function decodeHtmlEntities(parser: DOMParser, input: string) {
  const doc = parser.parseFromString(input, 'text/html');

  return doc.body.textContent ?? input;
}

function appendSanitizedExcerpt(container: HTMLElement, htmlExcerpt: string, parser: DOMParser) {
  const safeParts = htmlExcerpt.split(/(<\/?mark>)/gi);

  let insideMark = false;

  for (const part of safeParts) {
    const lower = part.toLowerCase();

    if (lower === '<mark>') {
      insideMark = true;

      continue;
    }

    if (lower === '</mark>') {
      insideMark = false;

      continue;
    }

    if (part === '') {
      continue;
    }

    const decoded = decodeHtmlEntities(parser, part);

    if (insideMark) {
      const mark = document.createElement('mark');

      mark.className = 'judex-search-mark';

      mark.textContent = decoded;

      container.append(mark);
    } else {
      container.append(document.createTextNode(decoded));
    }
  }
}

async function loadPagefind() {
  try {
    const pagefindPath = '/pagefind/pagefind.js';

    const mod = (await import(/* @vite-ignore */ pagefindPath)) as PagefindModule;

    if (typeof mod.search !== 'function') {
      return null;
    }

    if (typeof mod.init === 'function') {
      await mod.init();
    }

    return mod satisfies PagefindModule;
  } catch {
    return null;
  }
}

function initSearch() {
  const dialog = document.querySelector<DialogRootElement>('[data-search-dialog]');

  if (dialog === null) {
    return;
  }

  const input = dialog.querySelector<HTMLInputElement>('[data-search-input]');

  const resultsList = dialog.querySelector<HTMLUListElement>('[data-search-results]');

  const statusEl = dialog.querySelector<HTMLElement>('[data-search-status]');

  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-search-trigger]');

  if (input === null || resultsList === null || statusEl === null) {
    return;
  }

  const messages = {
    empty: dialog.dataset.msgEmpty ?? 'Type to search.',
    loading: dialog.dataset.msgLoading ?? 'Searching…',
    noResults: dialog.dataset.msgNoResults ?? 'No results found.',
    devUnavailable: dialog.dataset.msgDev ?? 'Search index unavailable.',
  };

  const entityParser = new DOMParser();

  let pagefindPromise: Promise<PagefindModule | null> | null = null;

  let debounceTimer: number | null = null;

  let searchSeq = 0;

  let activeIndex = -1;

  const clearDebounceTimer = () => {
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);

      debounceTimer = null;
    }
  };

  const ensurePagefind = () => {
    if (pagefindPromise === null) {
      pagefindPromise = loadPagefind();
    }

    return pagefindPromise;
  };

  const getResultLinks = () =>
    Array.from(resultsList.querySelectorAll<HTMLAnchorElement>('[data-search-result-link]'));

  const resetComboboxAria = () => {
    input.setAttribute('aria-expanded', 'false');

    input.removeAttribute('aria-activedescendant');
  };

  const closeSearch = () => {
    clearDebounceTimer();

    dialog.open = false;

    resetComboboxAria();
  };

  const setActiveIndex = (nextIndex: number) => {
    const links = getResultLinks();

    if (links.length === 0) {
      activeIndex = -1;

      input.removeAttribute('aria-activedescendant');

      return;
    }

    const bounded = ((nextIndex % links.length) + links.length) % links.length;

    activeIndex = bounded;

    for (const [index, link] of links.entries()) {
      const selected = index === bounded;

      link.dataset.selected = selected ? 'true' : 'false';

      link.setAttribute('aria-selected', selected ? 'true' : 'false');

      if (selected) {
        input.setAttribute('aria-activedescendant', link.id);

        link.scrollIntoView({ block: 'nearest' });
      }
    }
  };

  const showStatus = (text: string) => {
    resultsList.replaceChildren();

    resultsList.hidden = true;

    statusEl.textContent = text;

    statusEl.hidden = false;

    activeIndex = -1;

    resetComboboxAria();
  };

  const openSearch = () => {
    dialog.open = true;

    const links = getResultLinks();

    if (!resultsList.hidden && links.length > 0) {
      const activeLink = links[activeIndex] ?? links[0];

      input.setAttribute('aria-expanded', 'true');

      input.setAttribute('aria-activedescendant', activeLink.id);
    }

    void ensurePagefind();

    window.requestAnimationFrame(() => {
      input.focus();

      input.select();
    });
  };

  const runSearch = async (query: string) => {
    const trimmed = query.trim();

    const seq = (searchSeq += 1);

    if (trimmed === '') {
      showStatus(messages.empty);

      return;
    }

    showStatus(messages.loading);

    const pagefind = await ensurePagefind();

    if (seq !== searchSeq) {
      return;
    }

    if (pagefind === null) {
      showStatus(messages.devUnavailable);

      return;
    }

    let items: PagefindResultData[] = [];

    try {
      const response = await pagefind.search(trimmed);

      if (seq !== searchSeq) {
        return;
      }

      const slice = response.results.slice(0, MAX_RESULTS);

      items = await Promise.all(slice.map((hit) => hit.data()));
    } catch {
      if (seq === searchSeq) {
        showStatus(messages.devUnavailable);
      }

      return;
    }

    if (seq !== searchSeq) {
      return;
    }

    if (items.length === 0) {
      showStatus(messages.noResults);

      return;
    }

    const fragment = document.createDocumentFragment();

    for (const [index, item] of items.entries()) {
      const li = document.createElement('li');

      li.setAttribute('role', 'presentation');

      const link = document.createElement('a');

      link.id = `search-result-option-${index}`;

      link.href = normalizeResultUrl(item.url);

      link.setAttribute('role', 'option');

      link.dataset.searchResultLink = '';

      link.dataset.selected = index === 0 ? 'true' : 'false';

      link.setAttribute('aria-selected', index === 0 ? 'true' : 'false');

      link.className = 'judex-search-result';

      const header = Object.assign(document.createElement('span'), {
        className: 'judex-search-result-header',
      });

      const title = Object.assign(document.createElement('span'), {
        className: 'judex-search-result-title',
        textContent: item.meta?.title ?? normalizeResultUrl(item.url),
      });

      header.append(title);

      if (item.meta?.product) {
        header.append(
          Object.assign(document.createElement('span'), {
            className: 'judex-search-result-product',
            textContent: item.meta.product,
          }),
        );
      }

      link.append(header);

      if (typeof item.excerpt === 'string' && item.excerpt.trim() !== '') {
        const excerpt = document.createElement('span');

        excerpt.className = 'judex-search-result-excerpt';

        appendSanitizedExcerpt(excerpt, item.excerpt, entityParser);

        link.append(excerpt);
      }

      link.addEventListener('pointerenter', () => {
        setActiveIndex(index);
      });

      link.addEventListener('click', () => {
        closeSearch();
      });

      li.append(link);

      fragment.append(li);
    }

    resultsList.replaceChildren(fragment);

    statusEl.hidden = true;

    resultsList.hidden = false;

    activeIndex = 0;

    input.setAttribute('aria-expanded', 'true');

    input.setAttribute('aria-activedescendant', 'search-result-option-0');
  };

  for (const trigger of triggers) {
    trigger.addEventListener('click', () => {
      openSearch();
    });
  }

  input.addEventListener('input', () => {
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
    }

    debounceTimer = window.setTimeout(() => {
      void runSearch(input.value);
    }, DEBOUNCE_MS);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();

      setActiveIndex(activeIndex + 1);

      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();

      setActiveIndex(activeIndex - 1);

      return;
    }

    if (event.key === 'Enter') {
      const links = getResultLinks();

      const target = links[activeIndex] ?? links[0];

      if (target !== undefined) {
        event.preventDefault();

        closeSearch();

        window.location.assign(target.href);
      }
    }
  });

  dialog.onOpenChange = (isOpen, details) => {
    if (details?.isCanceled) {
      return;
    }

    if (dialog.open !== isOpen) {
      dialog.open = isOpen;
    }

    if (!isOpen) {
      clearDebounceTimer();

      resetComboboxAria();

      return;
    }

    void ensurePagefind();

    window.requestAnimationFrame(() => {
      input.focus();
    });
  };

  document.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
      return;
    }

    if (isEditableTarget(event.target) && event.target !== input) {
      return;
    }

    event.preventDefault();

    if (dialog.open) {
      closeSearch();
    } else {
      openSearch();
    }
  });
}

initSearch();
