import React from 'react';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { t, navigate } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-14">
      <header className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.about.title}</h1>
        <p className="text-lg text-[var(--ink-secondary)]">{t.about.subtitle}</p>
      </header>

      <section className="space-y-4">
        <h2 className="font-editorial text-3xl font-medium">{t.about.originTitle}</h2>
        <p className="text-base text-[var(--ink-secondary)] leading-relaxed">{t.about.originBody}</p>
      </section>

      <section className="space-y-4 pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="font-editorial text-3xl font-medium">{t.about.anonymityTitle}</h2>
        <p className="text-base text-[var(--ink-secondary)] leading-relaxed">
          {t.about.anonymityBody}
        </p>
      </section>

      <section className="space-y-5 pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="font-editorial text-3xl font-medium">{t.about.principlesTitle}</h2>
        <ol className="space-y-4 divide-y divide-[var(--border-hairline)]">
          {t.about.principles.map((item, idx) => (
            <li key={idx} className="pt-4 first:pt-0 flex items-baseline gap-4">
              <span className="font-mono-archival text-xs text-[var(--accent-crimson)]">
                0{idx + 1}.
              </span>
              <span className="text-base text-[var(--ink-primary)] leading-relaxed">{item}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="pt-8 border-t border-[var(--border-hairline)] flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => navigate('/remembrance')}
          className="px-5 py-2.5 text-sm font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
        >
          {t.nav.remembrance}
        </button>
        <button
          type="button"
          onClick={() => navigate('/assistance')}
          className="px-5 py-2.5 text-sm font-medium border border-[var(--border-strong)] rounded-md cursor-pointer"
        >
          {t.nav.assistance}
        </button>
      </div>
    </div>
  );
};
