import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/locales';

export interface LocalizedDocEntry {
  entry: CollectionEntry<'docs'>;
  slug: string;
}

export function entryToLocaleAndSlug(id: string) {
  const normalized = id
    .replaceAll('\\', '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.(?:mdx|md)$/i, '');

  if (normalized === 'en') {
    return { locale: 'en', slug: '' } satisfies { locale: Locale; slug: string };
  }

  if (normalized === 'zh-cn') {
    return { locale: 'zh-cn', slug: '' } satisfies { locale: Locale; slug: string };
  }

  let locale: Locale;
  let rest: string;

  if (normalized.startsWith('zh-cn/')) {
    locale = 'zh-cn';

    rest = normalized.slice('zh-cn/'.length);
  } else if (normalized.startsWith('en/')) {
    locale = 'en';

    rest = normalized.slice('en/'.length);
  } else {
    throw new Error(`Unsupported docs entry ID "${id}": expected prefix "en/" or "zh-cn/".`);
  }

  const slug = rest === 'index' ? '' : rest.replace(/\/index$/, '');

  return { locale, slug } satisfies { locale: Locale; slug: string };
}

export async function getLocaleDocs(locale: Locale) {
  const entries = await getCollection('docs');

  return entries
    .map((entry) => {
      const parsed = entryToLocaleAndSlug(entry.id);

      return {
        entry,
        locale: parsed.locale,
        slug: parsed.slug,
      };
    })
    .filter((item) => item.locale === locale)
    .map(({ entry, slug }) => ({ entry, slug }))
    .toSorted((a, b) => a.slug.localeCompare(b.slug)) satisfies LocalizedDocEntry[];
}
