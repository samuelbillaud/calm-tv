/**
 * The site's languages and the address of a page in each of them (pure).
 * English is at the root (/calm-tv/…), French under /calm-tv/fr/…, as configured for Starlight.
 */

export type Locale = 'en' | 'fr';

export const LOCALES: readonly { code: Locale; label: string; name: string; prefix: string }[] = [
  { code: 'en', label: 'EN', name: 'English', prefix: '' },
  { code: 'fr', label: 'FR', name: 'Français', prefix: 'fr/' },
];

/** The locale of a path, e.g. "/calm-tv/fr/docs/tv-setup/" → "fr". */
export function localeOf(pathname: string, base: string): Locale {
  const rest = withoutBase(pathname, base);

  return rest === 'fr' || rest.startsWith('fr/') ? 'fr' : 'en';
}

/** The same page in `locale`, e.g. ("/calm-tv/docs/tv-setup/", "fr") → "/calm-tv/fr/docs/tv-setup/". */
export function localizedPath(pathname: string, base: string, locale: Locale): string {
  const rest = withoutBase(pathname, base).replace(/^fr(\/|$)/, '');
  const prefix = LOCALES.find((entry) => entry.code === locale)?.prefix ?? '';

  return `${normalizedBase(base)}${prefix}${rest}`;
}

/** Every language of the page, for a language switcher. */
export function languageLinks(pathname: string, base: string) {
  const current = localeOf(pathname, base);

  return LOCALES.map(({ code, label, name }) => ({
    code,
    label,
    name,
    href: localizedPath(pathname, base, code),
    current: code === current,
  }));
}

const normalizedBase = (base: string): string => `${base.replace(/\/+$/, '')}/`;

function withoutBase(pathname: string, base: string): string {
  const prefix = normalizedBase(base);

  return pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname.replace(/^\//, '');
}
