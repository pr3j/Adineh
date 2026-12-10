import React, { useMemo, useState } from 'react';
import { ArrowDownAZ, ArrowUpZA, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { filterAndSortContributors } from '../utils/archiveLogic';
import { formatShahanshahiDate } from '../utils/shahanshahi';

export const ContributorsPage: React.FC = () => {
  const { locale, t, contributors } = useApp();
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState('all');
  const [source, setSource] = useState('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const periods = useMemo(() => {
    const set = new Set<string>(contributors.map((c) => c.period));
    return ['all', ...Array.from(set).sort()];
  }, [contributors]);

  const sorted = useMemo(
    () => filterAndSortContributors(contributors, { query, period, source, sortOrder }),
    [contributors, query, period, source, sortOrder],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <header className="pb-8 border-b border-[var(--border-hairline)] space-y-4">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.contributors.title}</h1>
        <p className="text-base text-[var(--ink-secondary)] max-w-2xl">
          {t.contributors.subtitle}
        </p>
        <p className="text-xs text-[var(--accent-botanical)] max-w-2xl">
          {t.contributors.equalityNote}
        </p>
      </header>

      {/* Search & Alphabetical Controls (No amount sorting, no rankings) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <label className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.contributors.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-crimson)]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          >
            <option value="all">{t.contributors.allPeriods}</option>
            {periods
              .filter((p) => p !== 'all')
              .map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
          </select>

          <select
            aria-label="Filter by payment channel"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="px-3 py-2 text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          >
            <option value="all">{t.contributors.allSources}</option>
            <option value="paymento">Paymento</option>
            <option value="zarinpal">ZarinPal</option>
            <option value="direct">Direct</option>
          </select>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-md hover:border-[var(--border-strong)] cursor-pointer"
          >
            {sortOrder === 'asc' ? (
              <ArrowDownAZ className="w-4 h-4" />
            ) : (
              <ArrowUpZA className="w-4 h-4" />
            )}
            <span>{sortOrder === 'asc' ? t.contributors.sortAsc : t.contributors.sortDesc}</span>
          </button>
        </div>
      </div>

      {/* Equal-Dignity Alphabetical Index */}
      {sorted.length === 0 ? (
        <div className="p-12 border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-center text-sm text-[var(--ink-secondary)]">
          {t.contributors.emptyState}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {sorted.map((rec) => (
            <div
              key={rec.id}
              className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="font-editorial text-2xl font-medium text-[var(--ink-primary)]">
                  {rec.isAnonymous ? t.contributors.anonymousLabel : rec.displayName}
                </div>
                {rec.message && (
                  <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">{rec.message}</p>
                )}
              </div>
              <div className="text-xs font-mono-archival text-[var(--ink-muted)] shrink-0">
                {rec.period} · {rec.source} · {formatShahanshahiDate(rec.dateIso, locale)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
