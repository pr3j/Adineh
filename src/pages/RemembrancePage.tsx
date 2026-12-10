import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ArchivalPlate } from '../components/ArchivalPlate';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import type { RemembranceEntry } from '../types/archive';

export const RemembrancePage: React.FC = () => {
  const { locale, dir, t, remembrance, addTributeToEntry } = useApp();
  const [dateFilter, setDateFilter] = useState<'all' | '2026-01-08' | '2026-01-09'>('all');
  const [query, setQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<RemembranceEntry | null>(null);
  const [tributeText, setTributeText] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return remembrance.filter((item) => {
      if (dateFilter !== 'all' && item.dateIso !== dateFilter) return false;
      if (!q) return true;
      return (
        item.accessionCode.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.fullNameFa.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.cityFa.toLowerCase().includes(q)
      );
    });
  }, [remembrance, dateFilter, query]);

  const handleSaveTribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !tributeText.trim()) return;
    addTributeToEntry(selectedEntry.id, tributeText);
    setSelectedEntry((prev) =>
      prev
        ? {
            ...prev,
            tributeNote: { ...prev.tributeNote, [locale]: tributeText.trim() },
          }
        : null,
    );
    setTributeText('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      {/* Header & Historical Context */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[var(--border-hairline)]">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-mono-archival text-[var(--accent-crimson)]">
            {t.remembrance.subtitle}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-balance">
            {t.remembrance.title}
          </h1>
        </div>
        <div className="lg:col-span-5 space-y-2">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            {t.remembrance.contextHeading}
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {t.remembrance.contextBody}
          </p>
        </div>
      </header>

      {/* Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--border-hairline)]">
          {(
            [
              ['all', t.remembrance.filterAll],
              ['2026-01-08', t.remembrance.filterJan8],
              ['2026-01-09', t.remembrance.filterJan9],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setDateFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dateFilter === key
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.remembrance.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-crimson)]"
          />
        </label>
      </div>

      {/* Archival Memorial Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center border border-[var(--border-hairline)] rounded-md bg-[var(--bg-surface)] text-sm text-[var(--ink-secondary)]">
          {t.remembrance.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((entry) => {
            const name = dir === 'rtl' ? entry.fullNameFa : entry.fullName;
            const city = dir === 'rtl' ? entry.cityFa : entry.city;
            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4"
              >
                <div className="space-y-4">
                  <ArchivalPlate
                    src={entry.photoUrl}
                    alt={name}
                    accessionCode={entry.accessionCode}
                    subtitle={
                      entry.photoConsent === 'authorized'
                        ? city
                        : t.remembrance.portraitPendingNote
                    }
                    motif="cypress"
                    monochrome
                    aspectClass="aspect-[3/4]"
                  />

                  <div className="space-y-1.5">
                    <div className="text-xs font-mono-archival text-[var(--ink-muted)]">
                      {entry.accessionCode} · {city} ·{' '}
                      {formatShahanshahiDate(entry.dateIso, locale)}
                    </div>
                    <h2 className="font-editorial text-2xl font-medium text-[var(--ink-primary)]">
                      {name}
                    </h2>
                    <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                      {entry.summary[locale]}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--ink-muted)] truncate">
                    {entry.photoConsent === 'authorized'
                      ? t.gallery.consentVerified
                      : t.remembrance.slotPendingLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className="text-xs font-medium text-[var(--accent-crimson)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.remembrance.tributeHeading}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail & Tribute Dialog */}
      {selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dir === 'rtl' ? selectedEntry.fullNameFa : selectedEntry.fullName}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-[var(--bg-elevated)] text-[var(--ink-primary)] border border-[var(--border-strong)] p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono-archival text-[var(--ink-muted)]">
                  {selectedEntry.accessionCode} · {formatShahanshahiDate(selectedEntry.dateIso, locale, true)}
                </div>
                <h3 className="font-editorial text-3xl font-medium mt-1">
                  {dir === 'rtl' ? selectedEntry.fullNameFa : selectedEntry.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                aria-label={t.remembrance.closeDetail}
                className="p-2 border border-[var(--border-hairline)] rounded-md hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {selectedEntry.summary[locale]}
            </p>

            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1">
              <div className="text-xs font-medium text-[var(--ink-muted)]">
                {t.remembrance.tributeHeading}
              </div>
              <p className="font-editorial text-xl italic text-[var(--ink-primary)]">
                {selectedEntry.tributeNote[locale]}
              </p>
            </div>

            <form onSubmit={handleSaveTribute} className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                {t.remembrance.addTributeTitle}
              </label>
              <textarea
                rows={3}
                value={tributeText}
                onChange={(e) => setTributeText(e.target.value)}
                placeholder={t.remembrance.tributeInputPlaceholder}
                className="w-full p-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md focus:outline-none focus:border-[var(--accent-crimson)]"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedEntry(null)}
                  className="px-4 py-2 text-xs border border-[var(--border-hairline)] rounded-md cursor-pointer"
                >
                  {t.remembrance.closeDetail}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[var(--accent-crimson)] text-[#F3F0E8] rounded-md cursor-pointer"
                >
                  {t.remembrance.submitTribute}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
