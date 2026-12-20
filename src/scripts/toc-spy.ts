function initTocSpy() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));

  if (links.length === 0) {
    return;
  }

  const linkById = new Map<string, HTMLAnchorElement>();

  const headings: HTMLElement[] = [];

  for (const link of links) {
    const hash = link.getAttribute('href');

    if (hash === null || !hash.startsWith('#')) {
      continue;
    }

    let id: string;

    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      continue;
    }

    const heading = document.getElementById(id);

    if (heading === null) {
      continue;
    }

    linkById.set(id, link);

    headings.push(heading);
  }

  if (headings.length === 0) {
    return;
  }

  let activeId = headings[0]?.id ?? '';

  const setActive = (id: string) => {
    activeId = id;

    for (const [headingId, link] of linkById.entries()) {
      if (headingId === id) {
        link.dataset.active = 'true';

        link.setAttribute('aria-current', 'location');
      } else {
        delete link.dataset.active;

        link.removeAttribute('aria-current');
      }
    }
  };

  setActive(activeId);

  const visibleIds = new Set<string>();

  const pickActiveHeading = () => {
    for (const heading of headings) {
      if (visibleIds.has(heading.id)) {
        return heading.id;
      }
    }

    let lastAbove = headings[0]?.id ?? '';

    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 120) {
        lastAbove = heading.id;
      } else {
        break;
      }
    }

    return lastAbove;
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id;

        if (entry.isIntersecting) {
          visibleIds.add(id);
        } else {
          visibleIds.delete(id);
        }
      }

      const nextId = pickActiveHeading();

      if (nextId !== '' && nextId !== activeId) {
        setActive(nextId);
      }
    },
    {
      rootMargin: '-88px 0px -65% 0px',
      threshold: 0,
    },
  );

  for (const heading of headings) {
    observer.observe(heading);
  }
}

initTocSpy();
