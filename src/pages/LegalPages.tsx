import React from 'react';
import { useApp } from '../context/AppContext';

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' | 'safeguarding' | 'contact' }> = ({
  kind,
}) => {
  const { t, navigate } = useApp();

  if (kind === 'contact') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
        <header className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
            {t.supporting.contactTitle}
          </h1>
        </header>

        <p className="text-base text-[var(--ink-secondary)] leading-relaxed">
          {t.supporting.contactBody}
        </p>

        <div className="p-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
          <h2 className="font-editorial text-2xl font-medium">{t.supporting.removalHeading}</h2>
          <p className="text-sm text-[var(--ink-secondary)]">{t.supporting.removalDesc}</p>
          <p className="font-mono-archival text-xs text-[var(--ink-primary)]">
            adineh.mh3n.com · Confidential Intake via /assistance
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/assistance')}
          className="px-5 py-2.5 text-sm font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
        >
          {t.nav.assistance}
        </button>
      </div>
    );
  }

  const title =
    kind === 'privacy'
      ? t.supporting.privacyTitle
      : kind === 'terms'
        ? t.supporting.termsTitle
        : t.supporting.safeguardingTitle;

  const paragraphs =
    kind === 'privacy'
      ? t.supporting.privacyBody
      : kind === 'terms'
        ? t.supporting.termsBody
        : t.supporting.safeguardingBody;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
      <header className="pb-8 border-b border-[var(--border-hairline)]">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{title}</h1>
      </header>

      <div className="space-y-6">
        {paragraphs.map((p, idx) => (
          <p key={idx} className="text-base text-[var(--ink-secondary)] leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
};
