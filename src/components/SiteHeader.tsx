import React, { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type { LocaleCode, RoutePath } from '../types/archive';

export const SiteHeader: React.FC = () => {
  const { locale, setLocale, theme, toggleTheme, route, navigate, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryLinks: Array<{ path: RoutePath; label: string }> = [
    { path: '/remembrance', label: t.nav.remembrance },
    { path: '/gallery', label: t.nav.gallery },
    { path: '/work', label: t.nav.work },
    { path: '/transparency', label: t.nav.transparency },
    { path: '/contributors', label: t.nav.contributors },
  ];

  const handleNav = (path: RoutePath) => {
    navigate(path);
    setMobileOpen(false);
  };

  const isSanctuary = route === '/';

  return (
    <header
      className={`${
        isSanctuary
          ? 'fixed top-0 inset-x-0 z-40 bg-[#0d0b0c]/92 text-[#f3f0e8] border-b border-[#f3f0e8]/14'
          : 'sticky top-0 z-40 bg-[var(--bg-canvas)]/94 text-[var(--ink-primary)] border-b border-[var(--border-hairline)]'
      } transition-colors`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line ADINEH Wordmark + Blue Lotus */}
        <a
          href={`/${locale}`}
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="inline-flex items-center gap-2.5 font-editorial text-2xl font-semibold tracking-[0.14em] whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
        >
          <img
            src="/assets/aistudio/image_0a267939.png"
            alt=""
            aria-hidden="true"
            className="w-6 h-6 object-contain"
          />
          <span>{t.brand}</span>
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {primaryLinks.map((link) => {
            const active = route === link.path;
            return (
              <a
                key={link.path}
                href={`/${locale}${link.path}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(link.path);
                }}
                className={`text-sm whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                  active
                    ? isSanctuary
                      ? 'text-[#f0c078] border-[#f0c078] font-medium'
                      : 'text-[var(--accent-crimson)] border-[var(--accent-crimson)] font-medium'
                    : isSanctuary
                      ? 'text-[#d5cec3] border-transparent hover:text-[#f3f0e8]'
                      : 'text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink-primary)]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language, Theme, and Primary Action */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <div className="relative flex items-center">
            <Globe
              className={`w-3.5 h-3.5 pointer-events-none absolute start-2.5 ${
                isSanctuary ? 'text-[#aaa398]' : 'text-[var(--ink-muted)]'
              }`}
            />
            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              className={`ps-8 pe-3 py-1.5 text-xs bg-transparent border rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-crimson)] ${
                isSanctuary
                  ? 'border-[#f3f0e8]/20 text-[#f3f0e8] hover:border-[#f3f0e8]/40'
                  : 'border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[#171918] text-[#f3f0e8]"
                >
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t.theme.toggleLabel}
            title={theme === 'light' ? t.theme.dark : t.theme.light}
            className={`p-2 rounded-md border transition-colors cursor-pointer shrink-0 ${
              isSanctuary
                ? 'border-[#f3f0e8]/20 text-[#d5cec3] hover:text-[#f3f0e8] hover:border-[#f3f0e8]/40'
                : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/contribute')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isSanctuary
                ? 'bg-[#f3f0e8] text-[#171918] hover:bg-[#762f32] hover:text-[#f3f0e8]'
                : 'bg-[var(--ink-primary)] text-[var(--bg-canvas)] hover:bg-[var(--accent-crimson)] hover:text-[#F3F0E8]'
            }`}
          >
            {t.nav.contribute}
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t.theme.toggleLabel}
            className={`p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border ${
              isSanctuary ? 'border-[#f3f0e8]/20 text-[#f3f0e8]' : 'border-[var(--border-hairline)] text-[var(--ink-primary)]'
            }`}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.close : t.nav.menu}
            className={`p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border ${
              isSanctuary ? 'border-[#f3f0e8]/20 text-[#f3f0e8]' : 'border-[var(--border-hairline)] text-[var(--ink-primary)]'
            }`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-4 py-5 space-y-4 ${
            isSanctuary
              ? 'border-[#f3f0e8]/14 bg-[#0d0b0c] text-[#f3f0e8]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
          }`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {[
              { path: '/' as RoutePath, label: t.nav.home },
              ...primaryLinks,
              { path: '/about' as RoutePath, label: t.nav.about },
              { path: '/assistance' as RoutePath, label: t.nav.assistance },
            ].map((item) => (
              <a
                key={item.path}
                href={`/${locale}${item.path === '/' ? '' : item.path}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`py-2.5 px-2 text-base rounded-md ${
                  route === item.path
                    ? isSanctuary
                      ? 'text-[#f0c078] font-medium bg-[#1a1819]'
                      : 'text-[var(--accent-crimson)] font-medium bg-[var(--bg-surface)]'
                    : isSanctuary
                      ? 'text-[#f3f0e8]'
                      : 'text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div
            className={`pt-3 border-t flex flex-col gap-3 ${
              isSanctuary ? 'border-[#f3f0e8]/14' : 'border-[var(--border-hairline)]'
            }`}
          >
            <label
              className={`flex items-center justify-between text-xs ${
                isSanctuary ? 'text-[#d5cec3]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              <span>Language</span>
              <select
                aria-label="Mobile language selector"
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                className={`px-3 py-2 text-sm border rounded-md ${
                  isSanctuary
                    ? 'bg-[#171918] border-[#f3f0e8]/20 text-[#f3f0e8]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-primary)]'
                }`}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => handleNav('/contribute')}
              className="w-full py-3 text-sm font-medium bg-[var(--accent-crimson)] text-[#F3F0E8] rounded-md"
            >
              {t.nav.contribute}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
