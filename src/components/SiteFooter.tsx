import React from 'react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type { LocaleCode, RoutePath } from '../types/archive';

export const SiteFooter: React.FC = () => {
  const { locale, setLocale, route, navigate, t } = useApp();
  const isSanctuary = route === '/';

  const navLink = (path: RoutePath, label: string) => (
    <a
      href={`/${locale}${path === '/' ? '' : path}`}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className={`text-sm transition-colors ${
        isSanctuary
          ? 'text-[#cfc7bc] hover:text-[#f3f0e8]'
          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
      }`}
    >
      {label}
    </a>
  );

  return (
    <footer
      className={`relative z-20 border-t transition-colors ${
        isSanctuary
          ? 'border-[#f3f0e8]/14 bg-[#0c0a0b]/94 text-[#f3f0e8] pb-28'
          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/88 text-[var(--ink-primary)]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-16">
        <div
          className={`grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b ${
            isSanctuary ? 'border-[#f3f0e8]/14' : 'border-[var(--border-hairline)]'
          }`}
        >
          {/* Institutional Identity */}
          <div className="md:col-span-5 space-y-4">
            <div className="font-editorial text-3xl font-semibold tracking-[0.14em]">
              {t.brand}
            </div>
            <p
              className={`text-sm max-w-md leading-relaxed ${
                isSanctuary ? 'text-[#cfc7bc]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              {t.footer.statement}
            </p>
            <p
              className={`text-xs font-mono-archival ${
                isSanctuary ? 'text-[#9e968b]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {t.footer.calendarNote}
            </p>
          </div>

          {/* Curated Archive Pathways */}
          <div className="md:col-span-3 flex flex-col gap-2.5">
            {navLink('/remembrance', t.nav.remembrance)}
            {navLink('/gallery', t.nav.gallery)}
            {navLink('/work', t.nav.work)}
            {navLink('/transparency', t.nav.transparency)}
            {navLink('/contributors', t.nav.contributors)}
          </div>

          {/* Humanitarian & Governance Pathways */}
          <div className="md:col-span-4 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-2 gap-2.5">
              {navLink('/about', t.footer.about)}
              {navLink('/assistance', t.footer.assistance)}
              {navLink('/contribute', t.nav.contribute)}
              {navLink('/safeguarding', t.footer.safeguarding)}
              {navLink('/privacy', t.footer.privacy)}
              {navLink('/terms', t.footer.terms)}
              {navLink('/contact', t.footer.contact)}
              {navLink('/admin', t.footer.admin)}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLocale(lang.code as LocaleCode)}
                  className={`px-2 py-1 text-xs rounded transition-colors cursor-pointer ${
                    locale === lang.code
                      ? isSanctuary
                        ? 'bg-[#f3f0e8] text-[#171918]'
                        : 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                      : isSanctuary
                        ? 'text-[#cfc7bc] hover:text-[#f3f0e8]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {lang.nativeName}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className={`pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs ${
            isSanctuary ? 'text-[#9e968b]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <span>adineh.mh3n.com</span>
          <span>18 & 19 Dey 2584 · Remembered in dignity and hope</span>
        </div>
      </div>
    </footer>
  );
};
