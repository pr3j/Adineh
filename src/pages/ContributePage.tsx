import React, { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateReferenceCode } from '../utils/archiveLogic';
import type { ContributionReceipt } from '../types/archive';

export const ContributePage: React.FC = () => {
  const { t, addReceipt } = useApp();
  const [provider, setProvider] = useState<'paymento' | 'zarinpal'>('paymento');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'IRR'>('USD');
  const [amountInput, setAmountInput] = useState<string>('25');
  const [purpose, setPurpose] = useState<string>('general');
  const [displayName, setDisplayName] = useState<string>('');
  const [anonymous, setAnonymous] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [receipt, setReceipt] = useState<ContributionReceipt | null>(null);

  const suggested = currency === 'IRR' ? ['500000', '1000000', '2500000'] : ['15', '25', '50', '100'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError(t.contribute.validationAmount);
      return;
    }
    setError('');
    const created: ContributionReceipt = {
      referenceCode: generateReferenceCode('ADN'),
      createdAtIso: new Date().toISOString().split('T')[0],
      provider,
      currency,
      amount: numeric,
      purpose,
      anonymous,
      displayName: anonymous ? 'Anonymous Contributor' : displayName.trim() || 'Anonymous Contributor',
      message: message.trim() || undefined,
      status: 'awaiting_server_confirmation',
    };
    addReceipt(created);
    setReceipt(created);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <header className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.contribute.title}</h1>
        <p className="text-base text-[var(--ink-secondary)] max-w-2xl">
          {t.contribute.subtitle}
        </p>
      </header>

      {receipt ? (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[var(--accent-botanical)]">
            {receipt.status === 'cancelled' ? (
              <Clock className="w-6 h-6 text-[var(--accent-crimson)]" />
            ) : (
              <CheckCircle2 className="w-6 h-6" />
            )}
            <h2 className="font-editorial text-3xl font-medium text-[var(--ink-primary)]">
              {t.contribute.receiptTitle}
            </h2>
          </div>

          <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2">
            <div className="text-xs text-[var(--ink-muted)]">{t.contribute.referenceLabel}</div>
            <div className="font-mono-archival text-xl font-semibold text-[var(--ink-primary)]">
              {receipt.referenceCode}
            </div>
            <div className="text-xs text-[var(--ink-secondary)]">
              {receipt.provider.toUpperCase()} · {receipt.amount} {receipt.currency} · {receipt.status.replace(/_/g, ' ')}
            </div>
          </div>

          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {t.contribute.receiptNote}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {receipt.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() => setReceipt({ ...receipt, status: 'cancelled' })}
                className="px-4 py-2 text-xs border border-[var(--border-strong)] rounded-md cursor-pointer"
              >
                {t.contribute.simulateCancel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-4 py-2 text-xs font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
            >
              {t.contribute.newContribution}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Gateway Selector */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              {t.contribute.providerTitle}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setProvider('paymento');
                  if (currency === 'IRR') setCurrency('USD');
                }}
                className={`p-5 text-start border rounded-md transition-colors cursor-pointer ${
                  provider === 'paymento'
                    ? 'border-[var(--accent-crimson)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/50'
                }`}
              >
                <div className="text-sm font-semibold">{t.contribute.paymentoName}</div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  {t.contribute.paymentoDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProvider('zarinpal');
                  setCurrency('IRR');
                  setAmountInput('1000000');
                }}
                className={`p-5 text-start border rounded-md transition-colors cursor-pointer ${
                  provider === 'zarinpal'
                    ? 'border-[var(--accent-crimson)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{t.contribute.zarinpalName}</span>
                  <span className="text-[11px] font-mono-archival text-[var(--accent-crimson)]">
                    {t.contribute.zarinpalPendingTag}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  {t.contribute.zarinpalDesc}
                </p>
              </button>
            </div>
          </div>

          {/* Currency & Suggested Amounts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-2">
                {t.contribute.currencyLabel}
              </label>
              <select
                value={currency}
                onChange={(e) => {
                  const next = e.target.value as 'USD' | 'EUR' | 'IRR';
                  setCurrency(next);
                  setAmountInput(next === 'IRR' ? '1000000' : '25');
                }}
                className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="IRR">IRR / Toman</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                {t.contribute.amountLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                {suggested.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountInput(val)}
                    className={`px-3.5 py-2 text-xs font-mono-archival border rounded-md cursor-pointer ${
                      amountInput === val
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)] border-[var(--ink-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)]'
                    }`}
                  >
                    {val} {currency}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={t.contribute.customAmountPlaceholder}
                className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
              />
              {error && <p className="text-xs text-[var(--accent-crimson)]">{error}</p>}
            </div>
          </div>

          {/* Designation */}
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-2">
              {t.contribute.purposeLabel}
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
            >
              <option value="general">{t.contribute.purposeGeneral}</option>
              <option value="children">{t.contribute.purposeChildren}</option>
              <option value="medical">{t.contribute.purposeMedical}</option>
              <option value="archive">{t.contribute.purposeArchive}</option>
            </select>
          </div>

          {/* Optional Identity & Message */}
          <div className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
            <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="accent-[var(--accent-crimson)] w-4 h-4"
              />
              <span>{t.contribute.anonymousToggle}</span>
            </label>

            {!anonymous && (
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  {t.contribute.displayNameLabel}
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.contribute.displayNamePlaceholder}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                {t.contribute.messageLabel}
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.contribute.messagePlaceholder}
                className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 text-sm font-medium bg-[var(--accent-crimson)] text-[#F3F0E8] rounded-md hover:bg-[var(--accent-crimson-hover)] transition-colors cursor-pointer"
          >
            {t.contribute.submitBtn}
          </button>
        </form>
      )}
    </div>
  );
};
