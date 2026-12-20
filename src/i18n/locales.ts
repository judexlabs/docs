import { DOCS_CONFIG } from '../config/docs';

export type Locale = 'en' | 'zh-cn';

const HTML_LANG_MAP = {
  en: 'en',
  'zh-cn': 'zh-CN',
} as const satisfies Record<Locale, 'en' | 'zh-CN'>;

function normalizeSlug(slug: string) {
  return slug.replace(/^\/+|\/+$/g, '');
}

function normalizePathname(pathname: string) {
  const trimmed = pathname.replace(/\/+$/, '');

  return trimmed === '' ? '/' : trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function getHtmlLang(locale: Locale) {
  return HTML_LANG_MAP[locale];
}

export function toLocalePath(slug: string, locale: Locale) {
  const cleanSlug = normalizeSlug(slug);

  if (locale === 'zh-cn') {
    return cleanSlug === '' ? '/zh-cn' : `/zh-cn/${cleanSlug}`;
  }

  return cleanSlug === '' ? '/' : `/${cleanSlug}`;
}

export function getCanonicalUrl(pathname: string) {
  const normalized = normalizePathname(pathname);

  return `${DOCS_CONFIG.siteUrl}${normalized}`;
}

export function getAlternateUrls(slug: string) {
  const enUrl = getCanonicalUrl(toLocalePath(slug, 'en'));
  const zhUrl = getCanonicalUrl(toLocalePath(slug, 'zh-cn'));

  return {
    en: enUrl,
    zhHans: zhUrl,
    xDefault: enUrl,
  } satisfies { en: string; zhHans: string; xDefault: string };
}
