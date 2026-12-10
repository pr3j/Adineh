import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { serializeLedgerToCsv, summarizeFinancialLedger } from '../utils/archiveLogic';
import { formatCurrency, formatShahanshahiDate } from '../utils/shahanshahi';

export const TransparencyPage: React.FC = () => {
  const { locale, t, ledger } = useApp();
  const [period, setPeriod] = useState<string>('all');

  const periods = useMemo(() => {
    const set = new Set<string>(ledger.map((l) => l.period));
    return ['all', ...Array.from(set).sort()];
  }, [ledger]);

  const summary = useMemo(() => summarizeFinancialLedger(ledger, period), [ledger, period]);
  const visibleRows = useMemo(
    () => (period === 'all' ? ledger : ledger.filter((l) => l.period === period)),
    [ledger, period],
  );

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <header className="pb-8 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3">
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.transparency.title}</h1>
          <p className="text-base text-[var(--ink-secondary)] max-w-2xl">
            {t.transparency.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Reporting period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)]"
          >
            <option value="all">{t.transparency.periodAll}</option>
            {periods
              .filter((p) => p !== 'all')
              .map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() =>
              downloadFile(serializeLedgerToCsv(visibleRows), `adineh-ledger-${period}.csv`, 'text/csv')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-strong)] rounded-md hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.transparency.downloadCsv}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                JSON.stringify({ period, summary, entries: visibleRows }, null, 2),
                `adineh-ledger-${period}.json`,
                'application/json',
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-strong)] rounded-md hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.transparency.downloadJson}</span>
          </button>
        </div>
      </header>

      {/* Honest 5-Metric Ledger Strip */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-6 pb-10 border-b border-[var(--border-hairline)]">
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t.transparency.grossLabel}</div>
          <div className="mt-1.5 font-editorial text-3xl font-semibold tabular-nums">
            {formatCurrency(summary.grossContributionsUsd, 'USD', locale)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t.transparency.feesLabel}</div>
          <div className="mt-1.5 font-editorial text-3xl font-semibold tabular-nums">
            {formatCurrency(summary.gatewayFeesUsd, 'USD', locale)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t.transparency.expensesLabel}</div>
          <div className="mt-1.5 font-editorial text-3xl font-semibold tabular-nums">
            {formatCurrency(summary.operationalExpensesUsd, 'USD', locale)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t.transparency.distributedLabel}</div>
          <div className="mt-1.5 font-editorial text-3xl font-semibold tabular-nums text-[var(--accent-botanical)]">
            {formatCurrency(summary.distributedAssistanceUsd, 'USD', locale)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t.transparency.balanceLabel}</div>
          <div className="mt-1.5 font-editorial text-3xl font-semibold tabular-nums">
            {formatCurrency(summary.availableBalanceUsd, 'USD', locale)}
          </div>
        </div>
      </section>

      {/* Accounting Methodology */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[var(--border-hairline)]">
        <div className="lg:col-span-4">
          <h2 className="font-editorial text-2xl font-medium">{t.transparency.methodologyTitle}</h2>
        </div>
        <div className="lg:col-span-8 space-y-3 text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
          <p>{t.transparency.methodologyBody}</p>
          <p className="text-xs font-mono-archival text-[var(--ink-muted)]">
            {t.transparency.honestyNote}
          </p>
        </div>
      </section>

      {/* Verified Transaction Table */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-medium">{t.transparency.ledgerTitle}</h2>
        {visibleRows.length === 0 ? (
          <div className="p-10 border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-center text-sm text-[var(--ink-secondary)]">
            {t.transparency.emptyLedger}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--border-hairline)]">
            <table className="w-full text-start text-sm">
              <thead className="bg-[var(--bg-surface)] text-xs text-[var(--ink-muted)] border-b border-[var(--border-hairline)]">
                <tr>
                  <th className="py-3 px-4 text-start font-medium">{t.transparency.colRef}</th>
                  <th className="py-3 px-4 text-start font-medium">{t.transparency.colDate}</th>
                  <th className="py-3 px-4 text-start font-medium">{t.transparency.colKind}</th>
                  <th className="py-3 px-4 text-start font-medium">{t.transparency.colChannel}</th>
                  <th className="py-3 px-4 text-end font-medium">{t.transparency.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--bg-surface)]/50">
                    <td className="py-3 px-4 font-mono-archival text-xs">{row.reference}</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-secondary)]">
                      {formatShahanshahiDate(row.dateIso, locale)}
                    </td>
                    <td className="py-3 px-4 text-xs">{row.kind.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-xs">{row.channel}</td>
                    <td className="py-3 px-4 text-end font-mono-archival tabular-nums">
                      {formatCurrency(row.amountUsd, 'USD', locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
